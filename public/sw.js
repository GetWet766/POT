self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (
    e.request.method === "GET" &&
    new URL(e.request.url).origin === location.origin
  )
    e.respondWith(
      fetch(e.request).catch(
        () =>
          new Response("Нет сети. Проверьте подключение и обновите страницу.", {
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          }),
      ),
    );
});
