const CACHE = 'repstandard-shell-v2'
const CORE = ['/RepStandard/', '/RepStandard/index.html', '/RepStandard/favicon.svg', '/RepStandard/manifest.webmanifest']

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('repstandard-shell-') && key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  const url = new URL(request.url)
  const isPage = request.mode === 'navigate' || url.pathname === '/RepStandard/' || url.pathname === '/RepStandard/index.html'

  if (isPage) {
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone()
          caches.open(CACHE).then(cache => cache.put('/RepStandard/index.html', copy))
        }
        return response
      }).catch(async () => (await caches.match('/RepStandard/index.html')) || (await caches.match('/RepStandard/')))
    )
    return
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone()
        caches.open(CACHE).then(cache => cache.put(request, copy))
      }
      return response
    }))
  )
})
