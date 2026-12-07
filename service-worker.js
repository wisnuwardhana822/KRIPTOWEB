
/* ============================================
   KRIPTO-WEB
   PROFESSIONAL OFFLINE ENGINE v7.0
============================================ */

"use strict";

const CACHE_NAME = "kripto-web-v7";

const APP_FILES = [

    // MAIN DASHBOARD
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./manifest.json",

    // CLASSIC CIPHERS
    "./rot13.html",
    "./rot13.css",
    "./rot13.js",

    "./caesar.html",
    "./caesar.css",
    "./caesar.js",

    "./atbash.html",
    "./atbash.css",
    "./atbash.js",

    "./transposisi.html",
    "./transposisi.css",
    "./transposisi.js",

    "./vertikal.html",
    "./vertikal.css",
    "./vertikal.js",

    "./vigenere.html",
    "./vigenere.css",
    "./vigenere.js",

    // INVISIBLE WATERMARK
    "./watermark.html",
    "./watermark.css",
    "./watermark.js",

    // VISIBLE WATERMARK
    "./visible-watermark.html",
    "./visible-watermark.css",
    "./visible-watermark.js",

    // STEGOTEXT
    "./stegotext.html",
    "./stegotext.css",
    "./stegotext.js"

];


/* ============================================
   INSTALL
============================================ */

self.addEventListener("install", event => {

    event.waitUntil(

        caches.open(CACHE_NAME)

            .then(async cache => {

                const results = await Promise.allSettled(

                    APP_FILES.map(async file => {

                        const response = await fetch(
                            file,
                            { cache: "reload" }
                        );

                        if (!response.ok) {
                            throw new Error(
                                "HTTP " + response.status
                            );
                        }

                        await cache.put(
                            file,
                            response
                        );

                    })

                );

                results.forEach((result, index) => {

                    if (result.status === "rejected") {

                        console.warn(
                            "Cache skipped:",
                            APP_FILES[index],
                            result.reason
                        );

                    }

                });

                console.log(
                    "KRIPTO-WEB: Cache installation completed."
                );

            })

            .then(() => self.skipWaiting())

    );

});


/* ============================================
   ACTIVATE
============================================ */

self.addEventListener("activate", event => {

    event.waitUntil(

        caches.keys()

            .then(keys => Promise.all(

                keys
                    .filter(key =>
                        key.startsWith("kripto-web-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))

            ))

            .then(() => self.clients.claim())

            .then(() => {

                console.log(
                    "KRIPTO-WEB OFFLINE ENGINE v7.0 ACTIVE"
                );

            })

    );

});


/* ============================================
   FETCH
   NETWORK FIRST + CACHE FALLBACK
============================================ */

self.addEventListener("fetch", event => {

    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    if (url.origin !== self.location.origin) return;

    event.respondWith(

        fetch(request)

            .then(response => {

                if (response && response.ok) {

                    const copy = response.clone();

                    event.waitUntil(

                        caches.open(CACHE_NAME)
                            .then(cache =>
                                cache.put(request, copy)
                            )

                    );

                }

                return response;

            })

            .catch(async () => {

                const cached = await caches.match(request);

                if (cached) return cached;

                if (request.mode === "navigate") {

                    const fallback =
                        await caches.match("./index.html");

                    if (fallback) return fallback;

                }

                return new Response(

                    "KRIPTO-WEB: Halaman tidak tersedia secara offline.",

                    {
                        status: 503,
                        headers: {
                            "Content-Type":
                                "text/plain; charset=utf-8"
                        }
                    }

                );

            })

    );

});


/* ============================================
   ENGINE STATUS
============================================ */

console.log(
    "KRIPTO-WEB PROFESSIONAL OFFLINE ENGINE v7.0 READY"
);

console.log(
    "Registered application files:",
    APP_FILES.length
);
