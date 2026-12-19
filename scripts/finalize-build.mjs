import { readdir, readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import path from 'node:path';

const root = path.resolve('dist');
const files = (await readdir(root, { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile())
  .map(entry => path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));
const html = await readFile(path.join(root, 'index.html'), 'utf8');
const initial = [...new Set(['index.html', 'art/circular-city.webp', ...Array.from(html.matchAll(/(?:href|src)="\.\/([^"]+\.(?:js|css))"/g), match => match[1])])];
const total = (await Promise.all(initial.map(async name => gzipSync(await readFile(path.join(root, name))).length))).reduce((a, b) => a + b, 0);
if (total >= 200_000) throw new Error('First screen gzip budget exceeded: ' + total + ' bytes');
const core = initial.find(name => name.endsWith('.js'));
const resources = files.filter(name => name !== 'sw.js' && !name.endsWith('.woff'));
const worker = `
const files = ${JSON.stringify(resources)};
const prefix = 'wastesim:' + self.registration.scope;
const cacheName = prefix + ${JSON.stringify(core)};
const scoped = name => new URL(name, self.registration.scope).href;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const batch = 10;
    for (let i = 0; i < files.length; i += batch) {
      await Promise.all(files.slice(i, i + batch).map(async name => {
        const url = scoped(name);
        const response = await fetch(url, { cache: 'reload' });
        if (!response.ok) throw new Error('Offline cache failed: ' + name);
        await cache.put(url, response);
      }));
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(name => name.startsWith(prefix) && name !== cacheName).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
const assets = new Set(files.map(scoped));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => (await caches.open(cacheName)).match(scoped('index.html'))));
  } else if (assets.has(request.url)) {
    event.respondWith((async () => (await (await caches.open(cacheName)).match(request.url, { ignoreVary: true })) || fetch(request))());
  }
});
`;
await writeFile(path.join(root, 'sw.js'), worker);
console.log('First screen: ' + (total / 1000).toFixed(2) + ' kB gzip including game art, excluding fonts. Offline cache: ' + resources.length + ' files.');

