const CACHE_NAME = "runly-v5";

const FILES_TO_CACHE = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./manifest.json",
    "./icon.png"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(FILES_TO_CACHE))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys.filter(key =>
                    key.startsWith("runly-") &&
                    key !== CACHE_NAME
                )
                .map(key => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", event => {

    if (event.request.method !== "GET") return;

    const url = new URL(event.request.url);

    // Dejar que el navegador gestione los recursos externos
    if (url.origin !== self.location.origin) return;

    if (!url.href.startsWith(self.registration.scope)) return;

    event.respondWith(
        fetch(event.request)
            .then(async response => {

                if (response.ok) {
                    const cache = await caches.open(CACHE_NAME);
                    await cache.put(event.request, response.clone());
                }

                return response;
            })
            .catch(async () => {
                const cached = await caches.match(event.request);

                return cached || Response.error();
            })
    );
});