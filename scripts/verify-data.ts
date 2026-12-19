import { readFile } from 'node:fs/promises';
import { ageDefaults, gwp } from '../src/data/constants';
import { components } from '../src/data/components';
import { observations } from '../src/data/observations';
import { challenges, challengeStartLandfill, scoring } from '../src/data/game';
import { growth } from '../src/data/forecast';
import { posterReferences } from '../src/data/posterEquivalents';
import { techDefaults } from '../src/data/techDefaults';
import { dataPoint, regionSchema } from '../src/data/schema';
import { z } from 'zod';

const datasets = ['regions', 'countries', 'cities', 'china', 'world'];
const regions = (await Promise.all(datasets.map(async name => {
  const text = await readFile(new URL('../src/data/generated/' + name + '.json', import.meta.url), 'utf8');
  return regionSchema.array().nonempty().parse(JSON.parse(text));
}))).flat();
const index = new Map(regions.map(region => [region.id, region]));
if (index.size !== regions.length) throw new Error('Duplicate region ID');
for (const region of regions) {
  for (const id of [region.incomeId, region.countryId, ...(region.segments ?? [])]) {
    if (id && !index.has(id)) throw new Error('Missing region ' + id + ' referenced by ' + region.id);
  }
  if (region.segments?.some(id => index.get(id)?.level !== 'segment')) {
    throw new Error('Only leaf segments may be aggregated: ' + region.id);
  }
}

let points = 0;
let unverified = 0;
const pointValidator = dataPoint(z.union([z.number().finite(), z.record(z.number().finite())]));
function assess(entry: unknown) {
  if (!entry || typeof entry !== 'object') return;
  if ('value' in entry) {
    const point = pointValidator.parse(entry);
    points++;
    unverified += point.verifiedAt === null ? 1 : 0;
    return;
  }
  Object.values(entry).forEach(assess);
}
[regions, observations, ageDefaults, gwp, components, techDefaults, challenges, challengeStartLandfill, scoring, growth, posterReferences].forEach(assess);
console.log(regions.length + ' profiles; ' + unverified + '/' + points + ' unverified points (' + (unverified / points).toLocaleString('en', { style: 'percent', maximumFractionDigits: 2 }) + ')');

