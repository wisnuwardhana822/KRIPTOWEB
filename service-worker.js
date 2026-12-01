
/* ============================================
   KRIPTO-WEB SERVICE WORKER
   PROFESSIONAL OFFLINE ENGINE v3.0
   ============================================ */

const CACHE_NAME = "kripto-web-v3";

const APP_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./manifest.json",

    // ROT13 MODULE
    "./rot13.html",
    "./rot13.css",
    "./rot13.js",

    // CAESAR MODULE
    "./caesar.html",
    "./caesar.css",
    "./caesar.js",

    // ATBASH MODULE
    "./atbash.html",
    "./atbash.css",
    "./atbash.js",

    // TRANSPOSITION MODULE
    "./transposisi.html",
    "./transposisi.css",
    "./transposisi.js",

    // VERTICAL PERMUTATION MODULE
    "./vertikal.html",
    "./vertikal.css",
    "./vertikal.js",

    // VIGENERE MODULE
    "./vigenere.html",
    "./vigenere.css",
    "./vigenere.js",

    // WATERMARK MODULE
    "./watermark.html"
];


/* ============================================
   INSTALL
   ============================================ */

self.addEventListener("install", event => {

    event.waitUntil(

        caches.open(CACHE_NAME)

            .then(async cache => {

                await Promise.all(

                    APP_FILES.map(async file => {

                        try {

                            await cache.add(file);

                        } catch (error) {

                            console.warn(
                                "Cache skipped:",
                                file
                            );

                        }

                    })

                );

            })

            .then(() => self.skipWaiting())

    );

});


/* ============================================
   ACTIVATE - CLEAR OLD CACHE
   ============================================ */

self.addEventListener("activate", event => {

    event.waitUntil(

        caches.keys()

            .then(keys => {

                return Promise.all(

                    keys

                        .filter(key =>
                            key.startsWith("kripto-web-") &&
                            key !== CACHE_NAME
                        )

                        .map(key => caches.delete(key))

                );

            })

            .then(() => self.clients.claim())

    );

});


/* ============================================
   FETCH - ONLINE & OFFLINE SYSTEM
   ============================================ */

self.addEventListener("fetch", event => {

    const request = event.request;

    // Only GET requests
    if (request.method !== "GET") return;

    const url = new URL(request.url);

    // Ignore external requests
    if (url.origin !== self.location.origin) return;


    event.respondWith(

        fetch(request)

            .then(response => {

                if (response && response.ok) {

                    const responseCopy = response.clone();

                    caches.open(CACHE_NAME)

                        .then(cache => {

                            cache.put(
                                request,
                                responseCopy
                            );

                        });

                }

                return response;

            })

            .catch(async () => {

                const cachedResponse = await caches.match(request);

                if (cachedResponse) {

                    return cachedResponse;

                }

                // Offline navigation fallback
                if (request.mode === "navigate") {

                    const fallback = await caches.match(
                        "./index.html"
                    );

                    if (fallback) return fallback;

                }

                return new Response(
                    "KRIPTO-WEB: Halaman tidak tersedia secara offline.",
                    {
                        status: 503,
                        headers: {
                            "Content-Type": "text/plain; charset=utf-8"
                        }
                    }
                );

            })

    );

});


/* ============================================
   SERVICE WORKER READY
   ============================================ */

console.log(
    "KRIPTO-WEB OFFLINE ENGINE v3.0 ACTIVE"
);
