/*
 * Wink & Wear — Minimal Safe Service Worker
 *
 * Security & Cache Policy:
 * - Only caches the offline fallback page and app manifest/icon.
 * - NEVER caches API responses, authenticated routes, checkout, or payment data.
 * - Always uses network-first for page navigations so CloudFront/app updates
 *   take effect immediately.
 */

const CACHE_NAME = "winkwear-offline-v1";
const OFFLINE_URL = "/offline.html";
const PRECACHE_URLS = [OFFLINE_URL, "/new_logo2.png", "/manifest.json"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Never intercept non-GET, cross-origin, API, or sensitive transactional routes
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/uploads/") ||
    url.pathname.startsWith("/cart") ||
    url.pathname.startsWith("/place-order") ||
    url.pathname.startsWith("/payment-success") ||
    url.pathname.startsWith("/orders") ||
    url.pathname.startsWith("/profile") ||
    url.pathname.startsWith("/login")
  ) {
    return;
  }

  // Network-first fallback to offline.html only for document navigations
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match(OFFLINE_URL))
    );
  }
});
