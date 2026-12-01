/* Service Worker — يحفظ كل ملفات اللعبة (ومنها كل ملفات الصوت المذكورة في data/surahs.json)
   حتى تعمل بدون إنترنت بعد أول تحميل.
   ⚠️ بعد أي تعديل أو إضافة سورة: غيّر CACHE_VERSION حتى يحدّث الآيباد نسخته. */
const CACHE_VERSION = "v11";
const CACHE = `car-workshop-${CACHE_VERSION}`;

const CORE = [
  "./",
  "index.html",
  "css/style.css",
  "js/app.js",
  "data/surahs.json",
  "manifest.webmanifest",
  "assets/fonts/AmiriQuran-Regular.ttf",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-512.png",
  "assets/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE.map((u) => new Request(u, { cache: "reload" })));
    const res = await cache.match("data/surahs.json");
    const cfg = await res.json();
    const audio = [];
    for (const r of cfg.reciters) for (const s of cfg.surahs) for (const a of s.ayat) audio.push(r.path + a.audio);
    // الصور والأصوات الإضافية (القائمة يولّدها scripts/build_single.py)
    await cache.addAll(["data/learn.json", "data/assets.json"].map((u) => new Request(u, { cache: "reload" })));
    const extra = await (await cache.match("data/assets.json")).json();
    audio.push(...extra);
    // كل ملف لحاله (لو فشل ملف ما يوقف التثبيت)، ٦ ملفات بالتوازي، ومحاولتين لكل ملف.
    // تلاوات السور ما تتغير، فنأخذها من النسخة القديمة إن وُجدت (تحديث أسرع).
    const one = async (u) => {
      if (u.startsWith("assets/audio/")) {
        const old = await caches.match(u, { ignoreSearch: true });
        if (old) return cache.put(u, old);
      }
      for (let t = 0; t < 2; t++) {
        try {
          const r = await fetch(new Request(u, { cache: "reload" }));
          if (r.ok) return cache.put(u, r);
        } catch (_) {}
      }
    };
    let i = 0;
    await Promise.all(Array.from({ length: 6 }, async () => { while (i < audio.length) await one(audio[i++]); }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("car-workshop-") && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === "navigate") {
      return (await cache.match("index.html")) || fetch(req);
    }
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && res.status === 200) cache.put(req, res.clone());
    return res;
  })());
});
