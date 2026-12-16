// Generado por herramientas/generar-sw.mjs. No editar a mano.
const VERSION = "e0dc4aafab38";
const CACHE = "transportista-" + VERSION;
const ARCHIVOS = [
  "./",
  "css/app.css",
  "datos/preguntas.json",
  "datos/supuestos.json",
  "fuentes/OFL.txt",
  "fuentes/geist-latin.woff2",
  "fuentes/geist-mono-latin.woff2",
  "iconos/apple-touch-icon.png",
  "iconos/icon-192.png",
  "iconos/icon-512.png",
  "iconos/icono.svg",
  "iconos/maskable-512.png",
  "index.html",
  "js/acciones.js",
  "js/componentes.js",
  "js/datos.js",
  "js/estado.js",
  "js/examen.js",
  "js/main.js",
  "js/nucleo.js",
  "js/partes.js",
  "js/seleccion.js",
  "js/srs.js",
  "js/temario.js",
  "js/ui.js",
  "js/vistas/estudio.js",
  "js/vistas/inicio.js",
  "js/vistas/materia.js",
  "js/vistas/otras.js",
  "js/vistas/progreso.js",
  "js/vistas/resultado.js",
  "js/vistas/simulacro.js",
  "js/vistas/supuestos.js",
  "js/vistas/tarjeta.js",
  "js/vistas/tarjetas.js",
  "js/vistas/test.js",
  "manifest.webmanifest"
];

// Instalar: se guarda todo de una vez. Si falla un solo fichero, no se instala a medias.
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: "reload" })))));
});

// Activar: se borran las versiones anteriores.
self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith("transportista-") && k !== CACHE) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});

// La página pide activar la versión nueva cuando el usuario pulsa «Actualizar».
self.addEventListener("message", (e) => {
  if (e.data === "activar") self.skipWaiting();
});

// Todo sale de lo guardado; la red solo se usa para lo que no esté.
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const guardado = (await cache.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? await cache.match("index.html") : null);
      if (guardado) return guardado;
      try {
        return await fetch(req);
      } catch {
        return new Response("Sin conexión", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
    })(),
  );
});
