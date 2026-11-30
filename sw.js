"use strict";

const root = new URL(self.registration.scope);
const shell = new URL("index.html", root);
const cacheName = "library-preview-shell:" + root.pathname;
const appFiles = ["manifest.webmanifest", "icon-192.png", "icon-512.png"]
  .map(name => new URL(name, root).href);

self.addEventListener("install", event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  await cache.addAll(appFiles.map(url => new Request(url, { cache: "reload", credentials: "omit" })));
  await self.skipWaiting();
})()));

self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== root.origin) return;

  const opensLibrary = event.request.mode === "navigate" &&
    (url.pathname === root.pathname || url.pathname === shell.pathname);
  const resource = opensLibrary ? shell.href : appFiles.find(path => path === url.href);
  if (!resource) return;

  event.respondWith((async () => {
    const cached = await caches.open(cacheName).then(cache => cache.match(resource)).catch(() => undefined);
    return cached ?? fetch(event.request);
  })());
});
