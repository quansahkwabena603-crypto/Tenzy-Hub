const CACHE_NAME = "tenzy-hub-shell-v6";
const APP_SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./manifest.webmanifest",
  "./app-icon.svg",
  "./product-recommendations.json",
  "./site-updates.json",
];
const INDEX_URL = new URL("./index.html", self.registration.scope).href;
const PRODUCTS_URL = new URL("./product-recommendations.json", self.registration.scope).href;
const SITE_UPDATES_URL = new URL("./site-updates.json", self.registration.scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((cacheName) => cacheName.startsWith("tenzy-hub-shell-") && cacheName !== CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            await caches.open(CACHE_NAME).then((cache) => cache.put(INDEX_URL, response.clone()));
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) || caches.match(INDEX_URL))
    );
    return;
  }

  if (url.pathname.endsWith("/product-recommendations.json")) {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            await caches.open(CACHE_NAME).then((cache) => cache.put(PRODUCTS_URL, response.clone()));
          }
          return response;
        })
        .catch(async () => (await caches.match(PRODUCTS_URL)) || Response.error())
    );
    return;
  }

  if (url.pathname.endsWith("/site-updates.json")) {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            await caches.open(CACHE_NAME).then((cache) => cache.put(SITE_UPDATES_URL, response.clone()));
          }
          return response;
        })
        .catch(async () => (await caches.match(SITE_UPDATES_URL)) || Response.error())
    );
    return;
  }

  event.respondWith(
    caches.match(request)
      .then((cachedResponse) => cachedResponse || fetch(request))
  );
});
