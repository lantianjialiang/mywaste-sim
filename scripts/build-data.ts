import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { buildProfiles, feeds } from '../src/data/buildProfiles';
import { regionSchema } from '../src/data/schema';

const { values } = parseArgs({ options: { cached: { type: 'boolean', default: false } } });
const dir = new URL('../src/data/generated/', import.meta.url);
const cache = new URL('../.data-cache/', import.meta.url);
await mkdir(cache, { recursive: true });

function parseCsv(text: string) {
  const rows = text.trim().split(/\r?\n/).map(line =>
    [...line.matchAll(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g)].map(item => {
      const value = item[1];
      return value.startsWith('"') ? value.slice(1, -1).replaceAll('""', '"') : value;
    }),
  );
  const header = rows.shift();
  if (!header || header.length < 4) throw new Error('Unrecognised upstream CSV');
  return rows.filter(row => row.length === header.length).map(row =>
    Object.fromEntries(header.map((key, index) => [key.replace(/^\uFEFF/, ''), row[index]])),
  );
}

async function load(name: string, url: string) {
  const path = new URL(name, cache);
  if (values.cached) return parseCsv(await readFile(path, 'utf8'));
  const response = await fetch(url, { signal: AbortSignal.timeout(65_000) });
  if (!response.ok) throw new Error(url + ' returned ' + response.status);
  const csv = await response.text();
  const parsed = parseCsv(csv);
  await writeFile(path, csv);
  return parsed;
}

const [countries, cities, demographic] = await Promise.all([
  load('wb-country.csv', feeds.countries),
  load('wb-city.csv', feeds.cities),
  load('wpp-world-age.csv', feeds.demographic),
]);
const profiles = buildProfiles(countries, cities, demographic);
const datasets = Object.entries(profiles).map(([name, rows]) =>
  [name, regionSchema.array().nonempty().parse(rows)] as const,
);
await mkdir(dir, { recursive: true });
await Promise.all(datasets.map(([name, rows]) => writeFile(new URL(name + '.json', dir), JSON.stringify(rows) + '\n')));
console.log(datasets.map(([name, rows]) => name + '=' + rows.length).join(', '));

