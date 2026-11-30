/* Service Worker — يحفظ كل ملفات اللعبة (ومنها كل ملفات الصوت المذكورة في data/surahs.json)
   حتى تعمل بدون إنترنت بعد أول تحميل.
   ⚠️ بعد أي تعديل أو إضافة سورة: غيّر CACHE_VERSION حتى يحدّث الآيباد نسخته. */
const CACHE_VERSION = "v6";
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
    // أصوات شاشات التعلّم
    const learn = await (await fetch("data/learn.json", { cache: "reload" })).json();
    await cache.put("data/learn.json", new Response(JSON.stringify(learn), { headers: { "Content-Type": "application/json" } }));
    for (const [kind, d] of Object.entries(learn)) d.items.forEach((it, i) => {
      audio.push(`assets/voice/${kind}-${i}.mp3`);
      if (it.sound) audio.push(`assets/voice/${kind}-${i}-sound.mp3`);
    });
    // على دفعات صغيرة حتى لا يثقل على الجهاز
    for (let i = 0; i < audio.length; i += 8) {
      await cache.addAll(audio.slice(i, i + 8).map((u) => new Request(u, { cache: "reload" })));
    }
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
