// Cache only this game, even when multiple projects share a github.io origin.
const root = self.registration.scope
const prefix = 'lifeline:' + root + ':'
const cacheName = prefix + '__BUILD__'
const files = ['manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png']
  .map(file => new URL(file, root).href)

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    await cache.addAll([root, ...files].map(url => new Request(url, {cache:'reload'})))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

async function onlineOrCached(request, key) {
  let response
  try {
    response = await fetch(request, {cache:'no-cache', signal:AbortSignal.timeout(6000)})
    if (response.ok) return response
  } catch {
    // Offline or a stalled connection. The whole game lives in one HTML file.
  }
  return await caches.match(key, {cacheName}) || response || Response.error()
}

self.addEventListener('fetch', event => {
  const {request} = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.search = ''
  url.hash = ''
  if (request.mode === 'navigate' && (url.href === root || url.href === root + 'index.html')) {
    event.respondWith(onlineOrCached(request, root))
  } else if (files.includes(url.href)) {
    event.respondWith(onlineOrCached(request, url.href))
  }
})
