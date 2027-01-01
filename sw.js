// Visar alltid den sparade versionen direkt (funkar utan täckning). När appen
// öppnas jämförs alla filer med nätet i bakgrunden. Har något ändrats byts
// alla filer ut på en gång och appen får veta att den ska ladda om.
const CACHE = 'gym-bro';
const FILES = [
  './', 'style.css', 'app.js', 'exercises.js', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];

const fetchAll = (cache) => Promise.all(FILES.map(async (file) => {
  const response = await fetch(file, { cache });
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  return [file, response];
}));

// "no-store" hindrar webbläsaren från att blanda in gamla filer ur sitt eget minne.
const putAll = (cache, files) => Promise.all(files.map(async ([file, response]) => {
  const headers = { 'content-type': response.headers.get('content-type'), 'cache-control': 'no-store' };
  await cache.put(file, new Response(await response.blob(), { headers }));
}));

async function differs(cache, file, response) {
  const saved = await cache.match(file);
  if (!saved) return true;
  const [a, b] = await Promise.all([saved.arrayBuffer(), response.clone().arrayBuffer()]);
  if (a.byteLength !== b.byteLength) return true;
  const other = new Uint8Array(b);
  return new Uint8Array(a).some((byte, i) => byte !== other[i]);
}

let checking = null;
function check() {
  checking ??= (async () => {
    const cache = await caches.open(CACHE);
    const files = await fetchAll('no-cache');
    const changes = await Promise.all(files.map(([file, response]) => differs(cache, file, response)));
    if (!changes.includes(true)) return;
    await putAll(cache, files);
    for (const client of await self.clients.matchAll()) client.postMessage('updated');
  })().catch(() => {}).finally(() => { checking = null; });
  return checking;
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    await putAll(await caches.open(CACHE), await fetchAll('reload'));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('message', (event) => {
  if (event.data === 'check') event.waitUntil(check());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(request, { ignoreSearch: true })) || fetch(request);
  })());
});
