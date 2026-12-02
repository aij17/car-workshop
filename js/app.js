/* ورشة السيارات — تلوين حر بالإصبع + تلاوة تشتغل أثناء اللمس فقط.
   كل آية تتكرر (٣ مرات افتراضياً) ثم التي بعدها، وبعد آخر آية تعود السورة من أولها.
   بدون مكتبات وبدون أي طلبات شبكة أثناء اللعب. */
(() => {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const toArabicDigits = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
  const EMBED = window.CAR_WORKSHOP_EMBED || null; // موجود فقط في نسخة الملف الواحد

  /* ---------------- السيارات (رسم واقعي مبسّط، المقدمة على اليسار) ---------------- */
  // عجلة: إطار + جنط بخمس أذرع
  const WHEEL = `<circle r="37" fill="#22252C"/><circle r="33" fill="none" stroke="#3A3E48" stroke-width="3"/>
    <circle r="23" fill="url(#rimG)"/>
    ${[0, 72, 144, 216, 288].map((a) => `<rect x="-3.5" y="-21" width="7" height="17" rx="3" fill="#8D96A3" transform="rotate(${a})"/>`).join("")}
    <circle r="7" fill="#6B7380"/><circle r="2.5" fill="#C9CED6"/>`;
  // تدرجات اللمعة والظل فوق اللون + الجنط
  const CAR_DEFS = `<defs>
    <linearGradient id="shadeG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".32" stop-color="#fff" stop-opacity=".08"/>
      <stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
    <linearGradient id="glassG" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#E8F4FC"/><stop offset=".55" stop-color="#A9CBE3"/><stop offset="1" stop-color="#7EA6C4"/></linearGradient>
    <radialGradient id="rimG"><stop offset="0" stop-color="#F1F3F6"/><stop offset="1" stop-color="#A8B0BB"/></radialGradient>
  </defs>`;
  const GL = `fill="url(#glassG)" stroke="#2D3142" stroke-width="4" stroke-linejoin="round"`;
  const archs = (ws) => ws.map(([x, y]) => `<path d="M${x - 46} ${y + 2} A46 46 0 0 1 ${x + 46} ${y + 2} Z" fill="#2A2D35"/>`).join("");
  const lights = (front, rear) => `
    <path d="${front}" fill="#FFF3B0" stroke="#2D3142" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="${rear}" fill="#E5484D" stroke="#2D3142" stroke-width="3.5" stroke-linejoin="round"/>`;
  const bumpers = `<rect x="24" y="164" width="44" height="18" rx="8" fill="#A7AFBA" stroke="#2D3142" stroke-width="3.5"/>
    <rect x="340" y="164" width="40" height="18" rx="8" fill="#A7AFBA" stroke="#2D3142" stroke-width="3.5"/>`;
  const handle = (x, y) => `<rect x="${x}" y="${y}" width="22" height="6" rx="3" fill="#2D3142" opacity=".55"/>`;

  const VEHICLES = [
    { id: "sedan", wheels: [[100, 190], [300, 190]],
      body: "M30 168 Q28 142 52 134 L122 120 Q150 80 186 70 Q214 62 258 63 Q298 65 332 114 L362 120 Q380 126 380 150 V170 Q380 188 362 188 H46 Q30 188 30 168 Z",
      art: `<path d="M142 118 Q160 86 190 78 L224 76 V118 Z" ${GL}/>
        <path d="M236 76 L260 76 Q290 80 314 116 L236 118 Z" ${GL}/>
        <path d="M128 124 L120 112 L136 110 Z" fill="#2D3142"/>
        <path d="M230 122 V178 M140 124 Q136 150 138 178" fill="none" stroke="#2D3142" stroke-width="3" opacity=".45"/>
        ${handle(196, 132)} ${handle(254, 132)}` ,
      lights: ["M34 140 Q38 132 56 130 L72 130 L66 146 L36 148 Z", "M370 128 L380 132 V148 L366 146 Z"] },
    { id: "suv", wheels: [[100, 190], [302, 190]],
      body: "M30 170 V132 Q30 120 46 118 L98 112 L130 58 Q136 48 152 48 H342 Q366 48 370 72 L374 120 Q380 126 380 142 V170 Q380 188 362 188 H48 Q30 188 30 170 Z",
      art: `<path d="M110 110 L138 64 H204 V110 Z" ${GL}/>
        <rect x="216" y="64" width="66" height="46" rx="4" ${GL}/>
        <path d="M294 64 H340 Q354 64 356 80 L358 110 H294 Z" ${GL}/>
        <path d="M150 42 H340" stroke="#2D3142" stroke-width="5" stroke-linecap="round"/>
        <path d="M210 116 V178 M110 116 Q106 150 108 178" fill="none" stroke="#2D3142" stroke-width="3" opacity=".45"/>
        ${handle(176, 128)} ${handle(254, 128)}`,
      lights: ["M34 132 Q36 126 50 126 L76 124 L72 142 L34 144 Z", "M368 124 L378 126 V150 L366 148 Z"] },
    { id: "hatch", wheels: [[104, 190], [296, 190]],
      body: "M30 168 Q28 144 54 136 L120 124 Q152 76 192 68 H300 Q334 68 350 102 L366 128 Q380 136 380 156 V170 Q380 188 362 188 H46 Q30 188 30 168 Z",
      art: `<path d="M142 122 Q164 86 196 82 H238 V122 Z" ${GL}/>
        <path d="M250 82 H298 Q326 82 338 112 L340 122 H250 Z" ${GL}/>
        <path d="M244 126 V178" fill="none" stroke="#2D3142" stroke-width="3" opacity=".45"/>
        ${handle(204, 136)}`,
      lights: ["M34 144 Q38 136 56 134 L72 134 L66 150 L36 152 Z", "M368 132 L380 140 V156 L366 154 Z"] },
  ];
  // كل ما فوق طبقة اللون (بدون العجلات)
  VEHICLES.forEach((v) => {
    v.top = `${archs(v.wheels)}
      <path d="${v.body}" fill="url(#shadeG)" stroke="none"/>
      ${v.art} ${lights(...v.lights)} ${bumpers}
      <path d="${v.body}" fill="none" stroke="#2D3142" stroke-width="6" stroke-linejoin="round"/>`;
    v.wheelsSvg = v.wheels.map(([x, y]) => `<g transform="translate(${x} ${y})"><g class="spin">${WHEEL}</g></g>`).join("");
    v.details = v.top + v.wheelsSvg;
  });
  const SHADOW = `<ellipse cx="205" cy="228" rx="178" ry="11" fill="rgba(45,49,66,.14)"/>`;

  // سيارة كاملة بلون واحد (للبداية والنوم)
  const carSVG = (v = VEHICLES[0]) => `<svg class="car" viewBox="0 0 400 250" aria-hidden="true">${CAR_DEFS}${SHADOW}<path class="paint" d="${v.body}"/>${v.details}</svg>`;
  function makeCar(color, extraClass = "", v) {
    const d = document.createElement("div");
    if (extraClass) d.className = extraClass;
    d.style.setProperty("--car", color);
    d.innerHTML = carSVG(v);
    return d;
  }
  document.querySelectorAll("[data-car]").forEach((el) => {
    el.style.setProperty("--car", el.dataset.car);
    el.innerHTML = carSVG();
  });

  /* ---------------- الإعدادات ---------------- */
  const SKEY = "carWorkshop.settings";
  const SLEEP_KEY = "carWorkshop.sleeping";
  let settings = { minutes: 10, recite: true, reps: 3, reciter: null, surah: null };
  try { Object.assign(settings, JSON.parse(localStorage.getItem(SKEY) || "{}")); } catch (_) {}
  if (!(settings.reps >= 2 && settings.reps <= 5)) settings.reps = 3;
  const saveSettings = () => { try { localStorage.setItem(SKEY, JSON.stringify(settings)); } catch (_) {} };
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (_) {} },
  };

  /* ---------------- الصوت (Web Audio مع إيقاف واستئناف) ---------------- */
  const audio = {
    ctx: null,
    buffers: new Map(),
    loading: new Map(),
    src: null,

    async unlock() {
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (_) {}
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const s = this.ctx.createBufferSource();
      s.buffer = this.ctx.createBuffer(1, 1, 22050);
      s.connect(this.ctx.destination); s.start(0);
      if (this.ctx.state !== "running") await this.ctx.resume().catch(() => {});
    },
    wake() { if (this.ctx && this.ctx.state !== "running") this.ctx.resume().catch(() => {}); },

    async bytes(url) {
      if (EMBED && EMBED.audio[url]) {
        const bin = atob(EMBED.audio[url]);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        return u8.buffer;
      }
      const r = await fetch(url);
      if (!r.ok) throw new Error(url);
      return r.arrayBuffer();
    },
    load(url) {
      if (this.buffers.has(url)) return Promise.resolve(this.buffers.get(url));
      if (this.loading.has(url)) return this.loading.get(url);
      const p = this.bytes(url)
        .then((ab) => new Promise((res, rej) => this.ctx.decodeAudioData(ab, res, rej)))
        .then((b) => { this.buffers.set(url, b); this.loading.delete(url); return b; })
        .catch((e) => { this.loading.delete(url); throw e; });
      this.loading.set(url, p);
      return p;
    },

    // يشغّل من موضع معيّن؛ onEnd يُستدعى فقط عند انتهاء المقطع طبيعياً
    start(buf, offset, onEnd, maxSec) {
      this.halt();
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const g = this.ctx.createGain();
      src.connect(g).connect(this.ctx.destination);
      if (maxSec && buf.duration - offset > maxSec) {
        const t = this.ctx.currentTime;
        g.gain.setValueAtTime(1, t + maxSec - 0.8);
        g.gain.linearRampToValueAtTime(0.0001, t + maxSec);
        src.stop(t + maxSec);
      }
      src.onended = () => { if (this.src === src) { this.src = null; onEnd(); } };
      this.src = src;
      src.startedAt = this.ctx.currentTime - offset;
      src.start(0, offset);
    },
    // يوقف ويرجع الموضع الحالي بالثواني
    halt() {
      const src = this.src;
      if (!src) return 0;
      this.src = null;
      const pos = this.ctx.currentTime - src.startedAt;
      try { src.stop(); } catch (_) {}
      return pos;
    },
  };

  /* ---------------- البيانات ---------------- */
  let config = null;
  const surah = () => config.surahs.find((s) => s.number === settings.surah) || config.surahs[0];
  const reciter = () => config.reciters.find((r) => r.id === settings.reciter) || config.reciters[0];
  const audioUrl = (ay, rec = reciter()) => rec.path + ay.audio;
  const preloadSurah = () => surah().ayat.forEach((ay) => audio.load(audioUrl(ay)).catch(() => {}));

  /* ---------------- حالة اللعبة ---------------- */
  const state = {
    phase: "start", // start | play | sleep
    mode: "menu", // menu | cars | puzzle | shapes | paint
    parentOpen: false,
    activeMs: 0,
    touches: new Map(), // pointerId -> آخر نقطة
    // موضع التلاوة
    idx: 0, rep: 0, offset: 0,
    playing: false,
    gapTimer: null,
  };

  const screens = { start: $("#start"), menu: $("#menu"), learn: $("#learn"), quiz: $("#quiz"), memory: $("#memory"), trace: $("#trace"), game: $("#game"), sleep: $("#sleep") };
  const show = (name) => Object.entries(screens).forEach(([k, el]) => el.classList.toggle("active", k === name));

  const ayahEl = $("#ayah");
  const dotsEl = $("#dots");
  const repsEl = $("#reps");
  const currentAyah = () => surah().ayat[state.idx];
  const brushColor = () => currentAyah().color;

  function renderProgress() {
    const s = surah();
    $("#surahName").textContent = "سورة " + s.name;
    dotsEl.innerHTML = "";
    s.ayat.forEach((ay, i) => {
      const d = document.createElement("i");
      if (i < state.idx) { d.style.background = ay.color; d.style.borderColor = ay.color; d.classList.add("on"); }
      else if (i === state.idx) d.style.borderColor = ay.color;
      dotsEl.appendChild(d);
    });

  }

  function showAyah() {
    const ay = currentAyah();
    $("#surahName").textContent = "سورة " + surah().name;
    const txt = `${ay.text} ۝${toArabicDigits(ay.n)}`;
    if (ayahEl.textContent !== txt) {
      ayahEl.classList.remove("show");
      ayahEl.textContent = txt;
      void ayahEl.offsetWidth;
    }
    ayahEl.style.borderBottomColor = ay.color;
    ayahEl.classList.add("show");
    ayahEl.classList.toggle("paused", !state.playing);
  }

  /* ---------------- التلاوة: تشتغل أثناء اللمس فقط ---------------- */
  async function resumeRecitation() {
    if (state.playing || state.phase !== "play" || state.parentOpen || moving) return;
    state.playing = true;
    showAyah(); renderProgress();
    if (!settings.recite) return;
    clearTimeout(state.gapTimer);
    const ay = currentAyah();
    let buf;
    try { buf = await audio.load(audioUrl(ay)); } catch (_) { return; }
    if (!state.playing || currentAyah() !== ay) return; // رُفع الإصبع أثناء التحميل
    audio.start(buf, Math.min(state.offset, buf.duration - 0.05), onRecitationEnd);
  }

  function pauseRecitation() {
    if (!state.playing) return;
    state.playing = false;
    clearTimeout(state.gapTimer);
    if (audio.src) state.offset = audio.halt();
    showAyah(); renderProgress();
  }

  function onRecitationEnd() {
    // انتهت قراءة كاملة للآية → التكرار التالي أو الآية التالية
    state.offset = 0;
    state.rep += 1; // نفس الآية تتكرر لين تتلوّن سيارتها
    state.playing = false;
    const waiters = state.waiters || []; state.waiters = [];
    waiters.forEach((r) => r());
    if (state.mode === "cars") { checkComplete(); if (moving) return; }
    if (state.phase === "sleep-pending") { goSleep(); return; }
    showAyah(); renderProgress();
    // استراحة قصيرة بين القراءات ثم المتابعة إذا الإصبع ما زال على الشاشة
    state.gapTimer = setTimeout(() => { if (state.touches.size || carReady()) resumeRecitation(); }, 500);
  }


  function resetSurah() {
    pauseRecitation();
    audio.halt();
    state.idx = 0; state.rep = 0; state.offset = 0;
    ayahEl.classList.remove("show");
    renderProgress();
    if (typeof resetCars === "function") resetCars();
  }

  /* ---------------- المشهد: سيارات وبيوت وشجرة وشمس — كلها قابلة للتلوين ---------------- */
  const W = 1200, H = 900;
  VEHICLES.forEach((v) => (v.tx = 380));
  const CAR_Y = 540, CAR_S = 1.1;

  // بيوت سعودية: سطح مستوي وشُرفات نجدية مثلّثة، ونخلة بدل الشجرة
  const najdiTop = (x1, x2, y, h = 20, w = 26) => {
    let d = `M${x1} ${y + 22} L${x1} ${y}`;
    for (let x = x1; x + w <= x2 + 0.1; x += w) d += ` L${x + w / 2} ${y - h} L${x + w} ${y}`;
    return d + ` L${x2} ${y} L${x2} ${y + 22} Z`;
  };
  const HOUSE1 = { walls: "M110 420 H330 V610 H110 Z", roof: najdiTop(104, 338, 398) };
  const HOUSE2 = { walls: "M860 380 H1080 V610 H860 Z", roof: najdiTop(854, 1088, 358) };
  const CROWN = [[-1, 0.2, -100, 45], [-1, -0.6, -88, -45], [0.15, -1, 8, -100], [1, -0.6, 90, -45], [1, 0.2, 100, 45], [-0.3, 0.6, -62, 72], [0.3, 0.6, 62, 72]]
    .map(([, , ex, ey]) => { const cx = 605, cy = 400, mx = cx + ex * 0.5, my = cy + ey * 0.5 - 30;
      return `M${cx} ${cy} Q${mx - 16} ${my - 16} ${cx + ex} ${cy + ey} Q${mx + 12} ${my + 22} ${cx} ${cy + 8} Z`; }).join(" ");
  const SUN = "M1080 60 A50 50 0 1 1 1079.9 60 Z";

  // الأجزاء القابلة للتلوين، وكل جزء يتبع "شيء" يتفاعل عند لمسه
  const PARTS = [
    { obj: "sun", d: SUN },
    { obj: "house1", d: HOUSE1.walls }, { obj: "house1", d: HOUSE1.roof },
    { obj: "house2", d: HOUSE2.walls }, { obj: "house2", d: HOUSE2.roof },
    { obj: "tree", d: CROWN },
    ...VEHICLES.map((v) => ({ obj: v.id, car: true, d: v.body, m: [CAR_S, 0, 0, CAR_S, v.tx, CAR_Y] })),
  ];

  const tri = (h) => { const m = h.walls.match(/M(\d+) (\d+) H(\d+)/); const x1 = +m[1], y = +m[2], x2 = +m[3];
    return Array.from({ length: Math.floor((x2 - x1 - 20) / 30) }, (_, i) => `<path d="M${x1 + 22 + i * 30} ${y + 22} l12 0 l-6 -11 Z" fill="#2D3142" opacity=".55"/>`).join(""); };
  const houseDetails = (h, win, door) => `
    <path d="${h.walls}" fill="none" class="line"/><path d="${h.roof}" fill="none" class="line"/>
    ${win.map(([x, y]) => `<rect class="win" x="${x}" y="${y}" width="52" height="46" rx="6" stroke="#2D3142" stroke-width="5"/>
      <path d="M${x + 26} ${y} V${y + 46} M${x} ${y + 23} H${x + 52}" stroke="#2D3142" stroke-width="3"/>`).join("")}
    <path class="door" d="M${door[0]} 610 V${door[1] + 25} Q${door[0]} ${door[1]} ${door[0] + 25} ${door[1]} Q${door[0] + 50} ${door[1]} ${door[0] + 50} ${door[1] + 25} V610 Z" fill="#A0632E" stroke="#2D3142" stroke-width="5"/>
    <path d="M${door[0] + 25} ${door[1] + 2} V610" stroke="#2D3142" stroke-width="3"/>
    ${tri(h)}
    <circle cx="${door[0] + 38}" cy="${door[1] + 45}" r="4" fill="#2D3142"/>`;

  const SCENERY = `
    <defs><linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDF0FF"/><stop offset="1" stop-color="#F3F9FF"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#skyG)"/>
    <ellipse cx="300" cy="640" rx="520" ry="140" fill="#D7EFD0"/><ellipse cx="950" cy="650" rx="560" ry="150" fill="#CFEBC6"/>
    <rect y="600" width="${W}" height="${H - 600}" fill="#DDF2D6"/>
    <path d="M590 620 Q596 510 598 400 H612 Q614 510 620 620 Z" fill="#A9743F" stroke="#2D3142" stroke-width="5"/>
    ${Array.from({ length: 10 }, (_, i) => `<path d="M594 ${425 + i * 20} L616 ${419 + i * 20}" stroke="#7A4E25" stroke-width="3"/>`).join("")}
    <rect y="700" width="${W}" height="105" fill="#DDE3EA"/>
    <path d="M30 752 H${W}" stroke="#fff" stroke-width="8" stroke-dasharray="50 40" stroke-linecap="round"/>`;

  const CLOUDS = `
    <g class="cloud-drift" style="animation-duration:90s"><g transform="translate(140 190)">${cloud()}</g></g>
    <g class="cloud-drift" style="animation-duration:120s;animation-delay:-50s"><g transform="translate(520 240) scale(.7)">${cloud()}</g></g>
    <g class="bird"><path d="M0 0 Q12 -12 24 0 Q36 -12 48 0" fill="none" stroke="#5B6275" stroke-width="4" stroke-linecap="round"/></g>`;
  function cloud() {
    return `<g fill="#fff" opacity=".95"><rect x="-80" y="0" width="160" height="50" rx="25"/><circle cx="-20" cy="0" r="40"/><circle cx="35" cy="5" r="30"/></g>`;
  }

  const OVERLAY = `
    <g id="o-sun" class="obj sun"><g class="rays" style="transform-origin:1080px 110px">
      ${Array.from({ length: 8 }, (_, i) => `<path d="M1080 38 V16" transform="rotate(${i * 45} 1080 110)" stroke="#F5B83D" stroke-width="8" stroke-linecap="round"/>`).join("")}</g>
      <path d="${SUN}" fill="none" stroke="#F5B83D" stroke-width="6"/>
      <circle cx="1064" cy="102" r="5" fill="#2D3142"/><circle cx="1096" cy="102" r="5" fill="#2D3142"/>
      <path d="M1066 122 Q1080 135 1094 122" fill="none" stroke="#2D3142" stroke-width="5" stroke-linecap="round"/></g>
    <g id="o-house1" class="obj house">${houseDetails(HOUSE1, [[132, 470], [256, 470]], [195, 520])}</g>
    <g id="o-house2" class="obj house">${houseDetails(HOUSE2, [[880, 420], [1008, 420], [880, 520], [1008, 520]], [945, 530])}</g>
    <g id="o-tree" class="obj tree"><path d="${CROWN}" fill="none" class="line"/>
      <circle cx="592" cy="414" r="9" fill="#C9772B" stroke="#2D3142" stroke-width="3"/><circle cx="614" cy="418" r="9" fill="#C9772B" stroke="#2D3142" stroke-width="3"/><circle cx="603" cy="428" r="9" fill="#C9772B" stroke="#2D3142" stroke-width="3"/></g>
    ${VEHICLES.map((v) => `<g id="o-${v.id}" class="obj vehicle" transform="translate(${v.tx} ${CAR_Y}) scale(${CAR_S})">${v.details}</g>`).join("")}`;

  const painter = (() => {
    const host = $("#scene");
    const base = PARTS.map((p) => `<path data-obj="${p.obj}" d="${p.d}" fill="#FFFFFF"${p.m ? ` transform="matrix(${p.m.join(" ")})"` : ""}/>`).join("");
    host.innerHTML = `
      <svg class="layer" viewBox="0 0 ${W} ${H}" aria-hidden="true">${SCENERY}${CLOUDS}
        ${VEHICLES.map((v) => `<ellipse data-obj="${v.id}" cx="${v.tx + 200 * CAR_S}" cy="${CAR_Y + 230 * CAR_S}" rx="${170 * CAR_S}" ry="10" fill="rgba(45,49,66,.12)"/>`).join("")}
        ${base}</svg>
      <canvas class="layer"></canvas>
      <svg class="layer overlay car" viewBox="0 0 ${W} ${H}" aria-hidden="true">${CAR_DEFS}${OVERLAY}</svg>`;
    const canvas = host.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const hit = document.createElement("canvas").getContext("2d");

    // مسار واحد يجمع كل الأجزاء: الألوان لا تخرج عنها
    PARTS.forEach((p) => {
      p.path = new Path2D();
      p.path.addPath(new Path2D(p.d), p.m ? new DOMMatrix(p.m) : new DOMMatrix());
    });
    // السيارة الظاهرة فقط تدخل في منطقة التلوين
    let activeCar = null;
    function makeClip() {
      const clip = new Path2D();
      PARTS.forEach((p) => { if (!p.car || p.obj === activeCar) clip.addPath(p.path); });
      return clip;
    }
    // تنفيذ بدون حدود التلوين (للمسح)
    function unclipped(fn) { ctx.restore(); fn(ctx); ctx.save(); ctx.clip(makeClip()); }
    function setActive(id) {
      activeCar = id;
      ctx.restore(); ctx.save(); ctx.clip(makeClip());
    }

    let scale = 1;
    function resize() {
      const r = host.getBoundingClientRect();
      if (!r.width) return;
      let snap = null;
      if (canvas.width) { snap = document.createElement("canvas"); snap.width = canvas.width; snap.height = canvas.height; snap.getContext("2d").drawImage(canvas, 0, 0); }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      scale = (r.width / W) * dpr;
      canvas.width = Math.round(W * scale);
      canvas.height = Math.round(H * scale);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (snap) ctx.drawImage(snap, 0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.save();
      ctx.clip(makeClip());
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    }
    const toScene = (ev) => {
      const r = host.getBoundingClientRect();
      return { x: ((ev.clientX - r.left) / r.width) * W, y: ((ev.clientY - r.top) / r.height) * H };
    };
    function stroke(from, to, color) {
      ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 24; // فرشاة أنحف: التلوين ياخذ وقت
      ctx.beginPath();
      if (from) { ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke(); }
      else { ctx.arc(to.x, to.y, 12, 0, Math.PI * 2); ctx.fill(); }
    }
    const objectAt = (p) => { const part = PARTS.find((q) => (!q.car || q.obj === activeCar) && hit.isPointInPath(q.path, p.x, p.y)); return part && part.obj; };
    function clear() { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.restore(); }
    function fadeClear() {
      canvas.classList.add("fading");
      setTimeout(() => { clear(); canvas.classList.remove("fading"); }, 1500);
    }
    window.addEventListener("resize", resize);
    requestAnimationFrame(resize);
    return { resize, toScene, stroke, clear, fadeClear, objectAt, setActive, unclipped, canvas, ctx, hit, scale: () => scale };
  })();

  /* ---------------- تفاعلات لطيفة عند لمس الأشياء ---------------- */
  const reactTimers = {};
  function react(obj) {
    if (!obj || reactTimers[obj]) return;
    const el = document.getElementById("o-" + obj);
    if (!el) return;
    if (el.classList.contains("house")) el.classList.toggle("lit"); // تنوّر الشبابيك أو تطفي
    el.classList.add("touched"); // السيارة: العجلات تدور والعين ترمش — الشمس: تلف أشعتها
    reactTimers[obj] = setTimeout(() => { el.classList.remove("touched"); delete reactTimers[obj]; }, 1400);
  }

  // بالونات هادئة بألوان الآيات عند ختم السورة
  function balloons() {
    const box = $("#game");
    surah().ayat.forEach((ay, i) => {
      const b = document.createElement("span");
      b.className = "balloon";
      b.style.setProperty("--c", ay.color);
      b.style.left = `${8 + ((i * 83) % 84)}%`;
      b.style.animationDelay = `${i * 0.35}s`;
      box.appendChild(b);
      setTimeout(() => b.remove(), 8000 + i * 350);
    });
  }

  /* ---------------- سيارة لكل آية: تتلوّن ثم تدخل البيت وتجي اللي بعدها ---------------- */
  const DONE = 0.6; // نسبة التلوين المطلوبة (الشبابيك والعجلات تغطي جزءاً من الجسم)
  const DOORS = { house1: 220, house2: 970 };
  let moving = false;
  const samples = {};
  PARTS.forEach((p) => {
    const list = samples[p.obj] || (samples[p.obj] = []);
    for (let x = 0; x < W; x += 10) for (let y = 0; y < H; y += 10)
      if (painter.hit.isPointInPath(p.path, x, y)) list.push([x, y]);
  });
  function coverage(obj) {
    const c = painter.canvas, sc = painter.scale();
    if (!c.width) return 0;
    const data = painter.ctx.getImageData(0, 0, c.width, c.height).data;
    let on = 0;
    for (const [x, y] of samples[obj]) if (data[(Math.floor(y * sc) * c.width + Math.floor(x * sc)) * 4 + 3] > 0) on++;
    return on / samples[obj].length;
  }
  function erasePart(id) {
    const part = PARTS.find((p) => p.obj === id);
    painter.unclipped((ctx) => {
      ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fill(part.path); ctx.lineWidth = 16; ctx.stroke(part.path); ctx.restore();
    });
  }
  const sceneEls = (id) => [...document.querySelectorAll(`#scene [data-obj="${id}"]`), document.getElementById("o-" + id)];
  const carFor = (i) => VEHICLES[i % VEHICLES.length];
  function showCar(i) {
    const cur = carFor(i);
    VEHICLES.forEach((v) => sceneEls(v.id).forEach((el) => (el.style.visibility = v === cur ? "" : "hidden")));
    painter.setActive(cur.id);
  }

  // نسخة متحركة من السيارة: جسم أبيض + ألوانها + تفاصيلها
  function carSprite(v, withPaint) {
    const wrap = document.createElement("div");
    wrap.className = "sprite";
    const m = `matrix(${CAR_S} 0 0 ${CAR_S} ${v.tx} ${CAR_Y})`;
    wrap.innerHTML = `<svg class="layer" viewBox="0 0 ${W} ${H}"><path d="${v.body}" fill="#fff" transform="${m}"/></svg>`;
    if (withPaint) {
      const src = painter.canvas, sc = painter.scale();
      const cv = document.createElement("canvas");
      cv.className = "layer"; cv.width = src.width; cv.height = src.height;
      const g = cv.getContext("2d");
      const part = PARTS.find((p) => p.obj === v.id);
      g.setTransform(sc, 0, 0, sc, 0, 0); g.clip(part.path); g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(src, 0, 0);
      wrap.appendChild(cv);
      // نشيل ألوانها من اللوحة الأساسية
      erasePart(v.id);
    }
    wrap.insertAdjacentHTML("beforeend", `<svg class="layer car" viewBox="0 0 ${W} ${H}"><g class="vehicle driving" transform="${m}">${v.details}</g></svg>`);
    wrap.style.transformOrigin = `${((v.tx + 200 * CAR_S) / W) * 100}% ${(700 / H) * 100}%`;
    $("#scene").appendChild(wrap);
    return wrap;
  }

  const carReady = () => state.mode === "cars" && !moving && state.phase === "play" && settings.recite && coverage(carFor(state.idx).id) >= DONE;
  function checkComplete() {
    if (state.phase !== "play" || moving || state.mode !== "cars") return;
    const v = carFor(state.idx);
    // ما نقطع الآية: السيارة تمشي بس بعد ما تخلص القراءة، وبعد التكرار المطلوب
    if (settings.recite && (audio.src || state.offset > 0 || state.rep < settings.reps)) return;
    if (coverage(v.id) >= DONE) parkCar(v);
  }

  async function parkCar(v) {
    shatoor();
    moving = true;
    pauseRecitation(); audio.halt();
    state.offset = 0; state.rep = 0;
    painter.setActive(null);
    const house = state.idx % 2 === 0 ? "house1" : "house2";
    const sprite = carSprite(v, true);
    sceneEls(v.id).forEach((el) => (el.style.visibility = "hidden"));
    const cx = v.tx + 200 * CAR_S;
    const dx = ((DOORS[house] - cx) / W) * 100;
    const dy = ((700 - 585) / H) * 100;
    const houseEl = document.getElementById("o-" + house);
    await sprite.animate([{ transform: "translate(0,0)" }, { transform: `translate(${dx}%,0)` }],
      { duration: 2200, easing: "ease-in-out", fill: "forwards" }).finished.catch(() => {});
    houseEl.classList.add("lit", "welcome"); // الباب ينفتح
    await sprite.animate([
      { transform: `translate(${dx}%,0) scale(1)`, opacity: 1 },
      { transform: `translate(${dx}%,-${dy}%) scale(.14)`, opacity: 1, offset: 0.9 },
      { transform: `translate(${dx}%,-${dy}%) scale(.1)`, opacity: 0 },
    ], { duration: 1500, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
    sprite.remove();
    setTimeout(() => houseEl.classList.remove("welcome"), 700);

    // الآية التالية وسيارتها
    state.idx += 1;
    if (state.idx >= surah().ayat.length) { state.idx = 0; await roundFinished(); }
    renderProgress(); showAyah(); ayahEl.classList.add("paused");
    const nv = carFor(state.idx);
    erasePart(nv.id);
    await wait(500);
    const fresh = carSprite(nv, false);
    await fresh.animate([{ transform: "translate(80%,0)" }, { transform: "translate(0,0)" }],
      { duration: 2400, easing: "ease-out", fill: "forwards" }).finished.catch(() => {});
    erasePart(nv.id);
    showCar(state.idx);
    fresh.remove();
    moving = false;
    if (state.touches.size) resumeRecitation();
  }

  // صوت الفوز: "شطّور!" (مصدر مستقل ما يقطع التلاوة)
  async function shatoor() {
    try {
      const buf = await audio.load("assets/voice/shatoor.mp3");
      const src = audio.ctx.createBufferSource();
      src.buffer = buf; src.connect(audio.ctx.destination);
      await new Promise((r) => { src.onended = r; src.start(); });
    } catch (_) {}
  }

  async function roundFinished() {
    // كل آيات السورة خلصت وكل السيارات دخلت البيوت: احتفال هادئ ثم نبدأ من جديد
    balloons();
    shatoor();
    await wait(3500);
    painter.fadeClear();
    await wait(1600);
    document.querySelectorAll("#scene .house").forEach((h) => h.classList.remove("lit"));
  }

  function resetCars() {
    moving = false;
    document.querySelectorAll("#scene .sprite").forEach((el) => el.remove());
    VEHICLES.forEach((v) => erasePart(v.id));
    showCar(state.idx);
  }
  setInterval(() => { if (state.touches.size) afterLift(); }, 1200);

  /* ---------------- اللمس ---------------- */
  const game = $("#game");
  game.addEventListener("pointerdown", (ev) => {
    if (state.phase !== "play" || state.parentOpen) return;
    audio.wake();
    if (state.mode !== "cars") { state.touches.set(ev.pointerId, {}); resumeRecitation(); return; }
    try { game.setPointerCapture(ev.pointerId); } catch (_) {}
    const p = painter.toScene(ev);
    state.touches.set(ev.pointerId, p);
    painter.stroke(null, p, brushColor());
    react(painter.objectAt(p));
    resumeRecitation();
  });
  game.addEventListener("pointermove", (ev) => {
    const last = state.touches.get(ev.pointerId);
    if (!last || state.phase !== "play" || state.mode !== "cars") return;
    const events = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [];
    let prev = last;
    for (const e of events.length ? events : [ev]) {
      const p = painter.toScene(e);
      painter.stroke(prev, p, brushColor());
      prev = p;
    }
    const o = painter.objectAt(prev);
    if (o && o !== last.obj) react(o);
    prev.obj = o;
    state.touches.set(ev.pointerId, prev);
  });
  const lift = (ev) => {
    if (!state.touches.delete(ev.pointerId)) return;
    if (state.touches.size === 0) {
      // إذا السيارة تلوّنت: القراءة تكمل لحالها لين يخلص التكرار ثم تمشي السيارة
      if (carReady()) { checkComplete(); if (!moving) resumeRecitation(); }
      else { pauseRecitation(); afterLift(); } // رفع آخر إصبع يوقف الصوت
    }
  };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((t) => game.addEventListener(t, lift));

  function afterLift() {
    if (state.mode === "cars") checkComplete();
    else if (state.mode === "paint") paintGame.check();
  }

  /* ================= الألعاب الإضافية ================= */
  const NS = "http://www.w3.org/2000/svg";
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const svgPt = (svg, ev) => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const boards = { puzzle: $("#board-puzzle"), shapes: $("#board-shapes"), paint: $("#board-paint"), houses: $("#board-houses") };
  const ROOM = `<defs><linearGradient id="roomG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6F3FF"/><stop offset="1" stop-color="#F7FBFF"/></linearGradient></defs>
    <rect width="1200" height="900" fill="url(#roomG)"/><rect y="640" width="1200" height="260" fill="#EADCC8"/>
    <path d="M0 640 H1200" stroke="#D5C3AA" stroke-width="6"/>`;

  // أشكال هندسية (مركزها 0,0)
  const starPath = (R, r) => {
    let d = "";
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r : R; d += `${i ? "L" : "M"}${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)} `; }
    return d + "Z";
  };
  const SHAPE = {
    circle: "M0 -82 A82 82 0 1 1 -0.1 -82 Z",
    square: "M-74 -74 H74 V74 H-74 Z",
    triangle: "M0 -86 L94 74 H-94 Z",
    star: starPath(96, 42),
    heart: "M0 78 C-60 36 -96 4 -96 -32 C-96 -64 -70 -84 -46 -84 C-24 -84 -8 -70 0 -54 C8 -70 24 -84 46 -84 C70 -84 96 -64 96 -32 C96 4 60 36 0 78 Z",
  };

  /* --- اللمس المشترك: التلاوة تشتغل ما دام الإصبع على الشاشة --- */
  // ينتظر لين تخلص القراءة الحالية (ما نقطع الآية)
  const untilAyahEnds = () => (audio.src ? new Promise((r) => (state.waiters = [...(state.waiters || []), r])) : Promise.resolve());
  async function nextAyah() {
    await untilAyahEnds();
    pauseRecitation(); audio.halt();
    state.offset = 0; state.rep = 0;
    state.idx += 1;
    if (state.idx >= surah().ayat.length) { state.idx = 0; balloons(); }
    renderProgress(); showAyah(); ayahEl.classList.add("paused");
  }

  /* --- سحب وإفلات --- */
  function draggable(svg, el, { onDrop, raise = true }) {
    let pos = { x: 0, y: 0 }, grab = null, locked = false;
    const place = (p, smooth) => {
      el.style.transition = smooth ? "transform .45s cubic-bezier(.3,.7,.3,1)" : "none";
      el.style.transform = `translate(${p.x}px, ${p.y}px)`;
      pos = p;
    };
    place(pos);
    el.addEventListener("pointerdown", (ev) => {
      if (locked) return;
      try { el.setPointerCapture(ev.pointerId); } catch (_) {}
      const q = svgPt(svg, ev);
      grab = { id: ev.pointerId, dx: q.x - pos.x, dy: q.y - pos.y };
      el.classList.add("grabbed");
      if (raise) el.parentNode.appendChild(el);
    });
    el.addEventListener("pointermove", (ev) => {
      if (!grab || ev.pointerId !== grab.id) return;
      const q = svgPt(svg, ev);
      place({ x: q.x - grab.dx, y: q.y - grab.dy });
    });
    const up = (ev) => {
      if (!grab || ev.pointerId !== grab.id) return;
      grab = null; el.classList.remove("grabbed");
      const r = onDrop(pos);
      if (r) { locked = true; place(r, true); } else place({ x: 0, y: 0 }, true); // يرجع مكانه بهدوء
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  }

  /* --- تركيب عام: قطع تنسحب لأماكنها (السيارة والبيت) --- */
  // parts: [{ svg: رسمة القطعة بإحداثيات المشهد في مكانها النهائي, c: [x,y] مركزها, s: [x,y] مكان البداية }]
  // مرتّبة من الأكبر للأصغر حتى الصغيرة تبقى فوق
  function assemble(svg, ghost, parts, done) {
    svg.innerHTML = `${ROOM}${CAR_DEFS}<g class="ghost">${ghost}</g><g class="pz-all"></g>`;
    const all = svg.querySelector(".pz-all");
    let placed = 0;
    parts.forEach((pt) => {
      const off = [pt.s[0] - pt.c[0], pt.s[1] - pt.c[1]];
      const outer = document.createElementNS(NS, "g");
      outer.classList.add("piece");
      outer.innerHTML = `<g transform="translate(${off[0]} ${off[1]})"><g class="pz-in small" style="transform-origin:${pt.c[0]}px ${pt.c[1]}px;--s:${pt.k || 0.75}">
        <circle cx="${pt.c[0]}" cy="${pt.c[1]}" r="${pt.hit || 75}" fill="transparent"/>${pt.svg}</g></g>`;
      all.appendChild(outer);
      const inner = outer.querySelector(".pz-in");
      draggable(svg, outer, {
        raise: false,
        onDrop: (p) => {
          if (Math.hypot(p.x + off[0], p.y + off[1]) > 150) return null;
          inner.classList.remove("small");
          placed += 1;
          if (placed === parts.length) setTimeout(done, 600);
          return { x: -off[0], y: -off[1] };
        },
      });
    });
    return all;
  }

  /* --- ١) ركّب السيارة: الجسم ثابت، والقطع (باب، دريشات، كفرات، لمبات، مراية، كبوت، صدامات، شبك) تنركّب --- */
  function buildPuzzle() {
    const svg = boards.puzzle.querySelector("svg");
    const color = currentAyah().color;
    const S = 1.3, TX = 105, TY = 85;
    const P = (x, y) => [TX + x * S, TY + y * S];
    const g = (inner) => `<g transform="translate(${TX} ${TY}) scale(${S})">${inner}</g>`;
    const L = 'stroke="#2D3142" stroke-width="5" stroke-linejoin="round"';
    const BODY = "M60 180 Q62 160 95 155 L245 145 L305 88 Q318 74 345 74 L560 74 Q598 74 625 108 L690 148 Q745 155 748 192 L748 250 L60 250 Z";
    const D = {
      hood: { d: `<path d="M62 176 Q66 158 96 154 L246 144 L262 160 L66 182 Z" fill="${color}" ${L}/><path d="M90 162 L240 152" stroke="#fff" stroke-width="4" opacity=".5"/>`, c: [160, 163] },
      doorF: { d: `<path d="M268 142 L312 94 Q322 84 342 84 L432 84 L432 240 H300 Q292 240 292 232 V150 Z" fill="${color}" ${L}/>
        <path d="M282 140 L316 100 Q324 94 340 94 L420 94 L420 140 Z" fill="#CFE8F7" stroke="#2D3142" stroke-width="4"/><path d="M310 130 L344 98" stroke="#fff" stroke-width="7" opacity=".7"/>
        <rect x="392" y="168" width="30" height="8" rx="4" fill="#9AA3AF"/>`, c: [360, 162] },
      doorR: { d: `<path d="M432 84 L552 84 Q582 84 600 108 L622 142 L570 150 V232 Q570 240 562 240 H432 Z" fill="${color}" ${L}/>
        <path d="M444 94 L550 94 Q574 94 590 114 L606 140 L444 140 Z" fill="#CFE8F7" stroke="#2D3142" stroke-width="4"/><path d="M468 130 L502 98" stroke="#fff" stroke-width="7" opacity=".7"/>
        <rect x="530" y="168" width="30" height="8" rx="4" fill="#9AA3AF"/>`, c: [520, 162] },
      mirror: { d: `<path d="M268 138 L238 130 Q228 130 228 140 L228 150 Q228 158 238 158 L268 156 Z" fill="${color}" ${L}/><path d="M236 136 L236 152" stroke="#CFE8F7" stroke-width="6"/>`, c: [248, 144] },
      head: { d: `<ellipse cx="92" cy="182" rx="22" ry="12" fill="#FFE27A" ${L}/><ellipse cx="86" cy="179" rx="8" ry="4" fill="#fff"/>`, c: [92, 182] },
      tail: { d: `<rect x="728" y="162" width="24" height="34" rx="6" fill="#E5484D" ${L}/><rect x="733" y="167" width="8" height="12" rx="3" fill="#FFB3B6"/>`, c: [740, 179] },
      grille: { d: `<rect x="52" y="192" width="42" height="34" rx="8" fill="#3A3E48" ${L}/>${[200, 208, 216].map((y) => `<path d="M58 ${y} H88" stroke="#9AA3AF" stroke-width="3"/>`).join("")}`, c: [73, 209] },
      fbump: { d: `<rect x="34" y="226" width="120" height="30" rx="14" fill="#B8BEC8" ${L}/>`, c: [94, 241] },
      rbump: { d: `<rect x="668" y="226" width="96" height="30" rx="14" fill="#B8BEC8" ${L}/>`, c: [716, 241] },
      wf: { d: `<g transform="translate(200 252) scale(1.45)">${WHEEL}</g>`, c: [200, 252] },
      wr: { d: `<g transform="translate(610 252) scale(1.45)">${WHEEL}</g>`, c: [610, 252] },
    };
    // أماكن البداية تحت، بعيد عن السيارة
    const START = { doorF: [180, 680], doorR: [440, 680], hood: [730, 660], wf: [1000, 680],
      fbump: [130, 830], rbump: [330, 835], grille: [500, 825], head: [630, 825], tail: [760, 825], mirror: [890, 825], wr: [1080, 830] };
    const order = ["doorF", "doorR", "hood", "fbump", "rbump", "grille", "mirror", "head", "tail", "wf", "wr"];
    const ghost = g(`<path d="${BODY}"/>${order.map((k) => D[k].d.replace(/fill="[^"]*"/g, "").replace(/stroke="[^"]*"/g, "")).join("")}`);
    const TINY = ["grille", "mirror", "head", "tail"];
    const parts = order.map((k) => ({ svg: g(D[k].d), c: P(...D[k].c), s: START[k], hit: k.startsWith("w") ? 90 : 70, k: TINY.includes(k) ? 1.5 : k.startsWith("w") ? 0.9 : 0.85 }));
    // الجسم الأساسي بلون الآية ثابت في مكانه
    const all = assemble(svg, ghost, parts, finish);
    all.insertAdjacentHTML("beforebegin", `<g class="pz-body">${g(`<path d="${BODY}" fill="${color}" ${L}/><path d="M70 205 H740" stroke="#2D3142" stroke-width="3" opacity=".35"/>`)}</g>`);
    async function finish() {
      const body = svg.querySelector(".pz-body");
      [body, all].forEach((el) => el.animate([{ transform: "translateX(0)" }, { transform: "translateX(-1300px)" }],
        { duration: 2600, easing: "ease-in", fill: "forwards" }));
      await wait(2700);
      await shatoor();
      await nextAyah();
      if (state.mode === "puzzle") buildPuzzle();
    }
  }

  /* --- ركّب البيت: بيت سعودي (طابقين، شُرفات نجدية، باب خشب، دريشات، ونخلة) --- */
  const najdi = (x1, x2, y, h = 22, w = 28) => {
    let d = `M${x1} ${y + 26} L${x1} ${y}`;
    for (let x = x1; x + w <= x2 + 0.1; x += w) d += ` L${x + w / 2} ${y - h} L${x + w} ${y}`;
    return d + ` L${x2} ${y} L${x2} ${y + 26} Z`;
  };
  const PALM_LEAVES = (cx, cy, k = 1) => [
    [-1, 0.2, -95, 50], [-1, -0.6, -85, -40], [0.15, -1, 10, -100], [1, -0.6, 90, -40], [1, 0.2, 95, 50], [-0.3, 0.6, -60, 70], [0.3, 0.6, 60, 70],
  ].map(([, , ex, ey]) => {
    const x2 = cx + ex * k, y2 = cy + ey * k, mx = cx + ex * k * 0.5, my = cy + ey * k * 0.5 - 30 * k;
    return `M${cx} ${cy} Q${mx - 14 * k} ${my - 14 * k} ${x2} ${y2} Q${mx + 10 * k} ${my + 18 * k} ${cx} ${cy + 6 * k} Z`;
  }).join(" ");
  const palm = (cx, top, bottom, k = 1) => `
    <path d="M${cx - 12 * k} ${bottom} Q${cx - 6 * k} ${(top + bottom) / 2} ${cx - 5 * k} ${top} H${cx + 5 * k} Q${cx + 6 * k} ${(top + bottom) / 2} ${cx + 12 * k} ${bottom} Z" fill="#A9743F" stroke="#2D3142" stroke-width="5" stroke-linejoin="round"/>
    ${Array.from({ length: Math.floor((bottom - top) / (20 * k)) }, (_, i) => `<path d="M${cx - 10 * k} ${top + 14 * k + i * 20 * k} L${cx + 10 * k} ${top + 8 * k + i * 20 * k}" stroke="#7A4E25" stroke-width="3"/>`).join("")}
    <path d="${PALM_LEAVES(cx, top, k)}" fill="#3FB68B" stroke="#2D3142" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="${cx - 12 * k}" cy="${top + 14 * k}" r="${8 * k}" fill="#C9772B" stroke="#2D3142" stroke-width="3"/><circle cx="${cx + 8 * k}" cy="${top + 18 * k}" r="${8 * k}" fill="#C9772B" stroke="#2D3142" stroke-width="3"/>`;

  function buildHouse() {
    const svg = boards.houses.querySelector("svg");
    const wall = shuffle(["#EBD3AA", "#F2E3C6", "#E9C99B", "#F4EDE1"])[0];
    const L = 'stroke="#2D3142" stroke-width="6" stroke-linejoin="round"';
    const win = (x, y) => `<rect x="${x}" y="${y}" width="84" height="88" rx="8" fill="#CFE8F7" ${L}/><path d="M${x + 42} ${y} V${y + 88} M${x} ${y + 44} H${x + 84}" stroke="#2D3142" stroke-width="5"/>
      <path d="M${x + 12} ${y + 34} L${x + 30} ${y + 12}" stroke="#fff" stroke-width="6" opacity=".8"/><path d="M${x - 8} ${y - 8} H${x + 92}" stroke="#8A6A45" stroke-width="10" stroke-linecap="round"/>`;
    const D = {
      ground: { d: `<rect x="350" y="300" width="500" height="200" fill="${wall}" ${L}/>${[...Array(7)].map((_, i) => `<path d="M${380 + i * 70} 320 l10 -0 l-5 -10 Z" fill="#8A6A45"/>`).join("")}`, c: [600, 400] },
      upper: { d: `<rect x="420" y="170" width="360" height="130" fill="${wall}" ${L}/>`, c: [600, 235] },
      par: { d: `<path d="${najdi(410, 790, 170)}" fill="${wall}" ${L}/><path d="${najdi(340, 420, 300)}" fill="${wall}" ${L}/><path d="${najdi(780, 860, 300)}" fill="${wall}" ${L}/>`, c: [600, 220], hit: 110 },
      door: { d: `<path d="M550 500 V410 Q550 370 600 370 Q650 370 650 410 V500 Z" fill="#A0632E" ${L}/><path d="M600 372 V500" stroke="#2D3142" stroke-width="5"/>${[405, 440, 475].map((y) => `<path d="M558 ${y} H642" stroke="#7A4A22" stroke-width="4"/>`).join("")}<circle cx="588" cy="450" r="5" fill="#F5C518"/><circle cx="612" cy="450" r="5" fill="#F5C518"/>`, c: [600, 435], hit: 90 },
      w1: { d: win(385, 350), c: [427, 394] },
      w2: { d: win(731, 350), c: [773, 394] },
      w3: { d: win(448, 190), c: [490, 234] },
      w4: { d: win(668, 190), c: [710, 234] },
      palm: { d: palm(960, 250, 500, 1), c: [960, 330], hit: 100 },
    };
    const START = { ground: [200, 735], upper: [560, 730], par: [940, 715], door: [1125, 800], w1: [360, 845], w2: [770, 850], w3: [890, 850], w4: [1010, 850], palm: [95, 380] };
    const order = ["ground", "upper", "par", "palm", "door", "w1", "w2", "w3", "w4"];
    const K = 1.15, sh = (x) => `<g transform="translate(600 625) scale(${K}) translate(-600 -500)">${x}</g>`;
    const ghost = sh(order.filter((k) => k !== "palm").map((k) => D[k].d.replace(/fill="[^"]*"/g, "").replace(/stroke="[^"]*"/g, "")).join(""));
    const parts = order.map((k) => ({ svg: sh(D[k].d), c: [600 + (D[k].c[0] - 600) * K, 625 + (D[k].c[1] - 500) * K], s: START[k], hit: D[k].hit || 80, k: ["ground", "upper", "par"].includes(k) ? 0.6 : k === "palm" ? 0.8 : 1 }));
    const all = assemble(svg, ghost, parts, async () => {
      all.animate([{ transform: "scale(1)" }, { transform: "scale(1.03)" }, { transform: "scale(1)" }], { duration: 700, transformOrigin: "600px 400px" });
      balloonsIn(boards.houses);
      await wait(800);
      await shatoor();
      await nextAyah();
      if (state.mode === "houses") buildHouse();
    });
  }

  /* --- ٢) صندوق الأشكال: كل شكل في فتحته --- */
  function buildShapes() {
    const svg = boards.shapes.querySelector("svg");
    const kinds = shuffle(["circle", "square", "triangle", "star"]).slice(0, 3);
    const holes = shuffle(kinds);
    const colors = shuffle(config.palette).slice(0, 3);
    const HX = [320, 600, 880], HY = 705, PY = 330;
    const PX = shuffle([300, 600, 900]);
    svg.innerHTML = `${ROOM}
      <rect x="130" y="550" width="940" height="300" rx="40" fill="#C98B5B" stroke="#2D3142" stroke-width="6"/>
      <rect x="130" y="550" width="940" height="60" rx="30" fill="#DDA273" stroke="#2D3142" stroke-width="6"/>
      ${holes.map((k, i) => `<path d="${SHAPE[k]}" transform="translate(${HX[i]} ${HY}) scale(1.15)" fill="#4A3426" stroke="#2D3142" stroke-width="5"/>`).join("")}
      <g id="sh-pieces"></g>`;
    const box = svg.querySelector("#sh-pieces");
    let done = 0;
    kinds.forEach((k, i) => {
      const g = document.createElementNS(NS, "g");
      g.classList.add("piece");
      g.innerHTML = `<circle cx="${PX[i]}" cy="${PY}" r="150" fill="transparent"/><path d="${SHAPE[k]}" transform="translate(${PX[i]} ${PY}) scale(1.08)" fill="${colors[i]}" stroke="#2D3142" stroke-width="7" stroke-linejoin="round"/>
        <path d="${SHAPE[k]}" transform="translate(${PX[i] - 12} ${PY - 14}) scale(.66)" fill="#fff" opacity=".22"/>`;
      box.appendChild(g);
      draggable(svg, g, {
        onDrop: (p) => {
          const x = PX[i] + p.x, y = PY + p.y;
          // سهلة للصغار: تكفي تقرّبها من فتحتها الصحيحة
          const h = holes.indexOf(k);
          if (Math.hypot(HX[h] - x, HY - y) > 230) return null; // فتحة غلط: يرجع مكانه
          done += 1;
          if (done === kinds.length) setTimeout(finish, 700);
          return { x: HX[h] - PX[i], y: HY - PY };
        },
      });
    });
    async function finish() {
      box.animate([{ transform: "scale(1)" }, { transform: "scale(1.04)" }, { transform: "scale(1)" }], { duration: 600 });
      await wait(900);
      await shatoor();
      await nextAyah();
      if (state.mode === "shapes") buildShapes();
    }
  }

  /* --- ٣) لوّن الأشكال --- */
  const paintGame = (() => {
    const host = boards.paint;
    let canvas, ctx, parts = [], scale = 1, samples = [], last = new Map(), busy = false;
    function build() {
      const kinds = shuffle(["triangle", "square", "circle", "star", "heart"]).slice(0, 4);
      const XS = [170, 450, 750, 1030], Y = 500, K = 1.35;
      parts = kinds.map((k, i) => {
        const path = new Path2D();
        path.addPath(new Path2D(SHAPE[k]), new DOMMatrix([K, 0, 0, K, XS[i], Y]));
        return { k, x: XS[i], path };
      });
      const shapeSvg = (fill, extra = "") => kinds.map((k, i) => `<path d="${SHAPE[k]}" transform="matrix(${K} 0 0 ${K} ${XS[i]} ${Y})" fill="${fill}" ${extra}/>`).join("");
      host.innerHTML = `
        <svg class="layer" viewBox="0 0 1200 900">${ROOM}${shapeSvg("#fff")}</svg>
        <canvas class="layer"></canvas>
        <svg class="layer" viewBox="0 0 1200 900" style="pointer-events:none">${shapeSvg("none", 'stroke="#2D3142" stroke-width="7" stroke-linejoin="round"')}</svg>`;
      canvas = host.querySelector("canvas");
      ctx = canvas.getContext("2d");
      const hit = document.createElement("canvas").getContext("2d");
      samples = parts.map((p) => { const l = []; for (let x = 0; x < 1200; x += 10) for (let y = 0; y < 900; y += 10) if (hit.isPointInPath(p.path, x, y)) l.push([x, y]); return l; });
      busy = false;
      resize();
    }
    function resize() {
      const r = host.getBoundingClientRect();
      if (!r.width || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      scale = (r.width / 1200) * dpr;
      canvas.width = Math.round(1200 * scale); canvas.height = Math.round(900 * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const clip = new Path2D(); parts.forEach((p) => clip.addPath(p.path));
      ctx.clip(clip);
      ctx.lineCap = "round"; ctx.lineJoin = "round";
    }
    const toPt = (ev) => { const r = host.getBoundingClientRect(); return { x: ((ev.clientX - r.left) / r.width) * 1200, y: ((ev.clientY - r.top) / r.height) * 900 }; };
    function stroke(a, b) {
      const c = brushColor();
      ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 46;
      ctx.beginPath();
      if (a) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); } else { ctx.arc(b.x, b.y, 23, 0, Math.PI * 2); ctx.fill(); }
    }
    host.addEventListener("pointerdown", (ev) => { if (busy) return; const p = toPt(ev); last.set(ev.pointerId, p); stroke(null, p); });
    host.addEventListener("pointermove", (ev) => {
      const a = last.get(ev.pointerId); if (!a || busy) return;
      const evs = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [];
      let prev = a;
      for (const e of evs.length ? evs : [ev]) { const p = toPt(e); stroke(prev, p); prev = p; }
      last.set(ev.pointerId, prev);
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((t) => host.addEventListener(t, (ev) => last.delete(ev.pointerId)));
    async function check() {
      if (busy || !canvas) return;
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const cov = samples.map((l) => l.filter(([x, y]) => data[(Math.floor(y * scale) * canvas.width + Math.floor(x * scale)) * 4 + 3] > 0).length / l.length);
      if (cov.every((c) => c >= 0.75)) {
        busy = true;
        await wait(700);
        canvas.classList.add("fading");
        await wait(1300);
        await shatoor();
      await nextAyah();
        if (state.mode === "paint") build();
      }
    }
    window.addEventListener("resize", () => { if (state.mode === "paint") build(); });
    return { build, check };
  })();

  /* --- التبديل بين الألعاب --- */
  function setMode(m) {
    state.mode = m;
    $("#scene").style.display = m === "cars" ? "" : "none";
    Object.entries(boards).forEach(([k, el]) => (el.hidden = k !== m));
    show("game");
    requestAnimationFrame(() => {
      if (m === "cars") { painter.resize(); resetCars(); }
      if (m === "puzzle") buildPuzzle();
      if (m === "houses") buildHouse();
      if (m === "shapes") buildShapes();
      if (m === "paint") paintGame.build();
      renderProgress(); showAyah(); ayahEl.classList.add("paused");
    });
  }
  function showMenu() {
    state.touches.clear(); pauseRecitation(); audio.halt();
    state.mode = "menu";
    show("menu");
  }
  document.querySelectorAll("#menu .card[data-mode]").forEach((b) => b.addEventListener("click", () => { audio.wake(); setMode(b.dataset.mode); }));
  $("#homeBtn").addEventListener("pointerdown", (e) => e.stopPropagation());
  $("#homeBtn").addEventListener("click", showMenu);

  // أيقونات قائمة الألعاب
  $("#ic-cars").innerHTML = `${CAR_DEFS}<g transform="translate(8 10) scale(.46)"><path d="${VEHICLES[0].body}" fill="#E5484D"/>${VEHICLES[0].details}</g>`;
  $("#ic-shapes").innerHTML = `<rect x="20" y="76" width="160" height="56" rx="14" fill="#C98B5B" stroke="#2D3142" stroke-width="4"/>
    <path d="${SHAPE.circle}" transform="translate(55 104) scale(.2)" fill="#4A3426"/><path d="${SHAPE.square}" transform="translate(100 104) scale(.2)" fill="#4A3426"/><path d="${SHAPE.triangle}" transform="translate(145 106) scale(.2)" fill="#4A3426"/>
    <path d="${SHAPE.circle}" transform="translate(55 40) scale(.3)" fill="#E5484D" stroke="#2D3142" stroke-width="10"/>
    <path d="${SHAPE.square}" transform="translate(100 36) scale(.3)" fill="#3E8EF7" stroke="#2D3142" stroke-width="10"/>
    <path d="${SHAPE.triangle}" transform="translate(147 42) scale(.3)" fill="#F5C518" stroke="#2D3142" stroke-width="10"/>`;

  /* ================= التعلّم: ألوان، حيوانات، حروف، أرقام =================
     الاسم يُنطق بصوت الآيباد العربي المدمج (يعمل بدون إنترنت). */
  /* ---------------- رسومات كرتونية (SVG مرسومة يدوياً، 200×200) ---------------- */
  const O = 'stroke="#2D3142" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
  const eyes = (x1, x2, y, r = 7) => `<circle cx="${x1}" cy="${y}" r="${r}" fill="#2D3142"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#2D3142"/>
    <circle cx="${x1 + 2}" cy="${y - 3}" r="${r / 3}" fill="#fff"/><circle cx="${x2 + 2}" cy="${y - 3}" r="${r / 3}" fill="#fff"/>`;
  const eye1 = (x, y, r = 6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2D3142"/><circle cx="${x + 2}" cy="${y - 2}" r="${r / 3}" fill="#fff"/>`;
  const smileP = (x, y, w = 14) => `<path d="M${x - w} ${y} Q${x} ${y + w * .9} ${x + w} ${y}" fill="none" ${O}/>`;
  const cheeks = (x1, x2, y) => `<ellipse cx="${x1}" cy="${y}" rx="8" ry="5" fill="#FF9FB2" opacity=".7"/><ellipse cx="${x2}" cy="${y}" rx="8" ry="5" fill="#FF9FB2" opacity=".7"/>`;
  const legs = (xs, y1, y2, c, w = 14) => xs.map((x) => `<rect x="${x - w / 2}" y="${y1}" width="${w}" height="${y2 - y1}" rx="${w / 2}" fill="${c}" ${O}/>`).join("");

  const wheelS = (x, y, r = 18) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2D3142"/><circle cx="${x}" cy="${y}" r="${r * .45}" fill="#C9CED6"/>`;
  const ART = {
    /* ===== الحيوانات ===== */
    "جمل": `${legs([62, 82, 128, 148], 128, 188, "#C98F52", 13)}
      <path d="M40 140 Q42 112 70 110 Q80 66 104 98 Q122 62 142 100 Q170 104 168 140 Z" fill="#D9A462" ${O}/>
      <path d="M56 118 Q44 90 46 62 L66 60 Q66 92 74 112 Z" fill="#D9A462" ${O}/>
      <ellipse cx="44" cy="56" rx="26" ry="16" fill="#D9A462" ${O}/>
      <path d="M58 44 L62 34 L68 46" fill="#D9A462" ${O}/>${eye1(40, 52)}
      <path d="M20 62 Q26 66 32 62" fill="none" ${O}/>`,
    "صقر": `<rect x="30" y="168" width="140" height="12" rx="6" fill="#8B5A2B" ${O}/>
      <path d="M70 168 Q56 118 82 82 Q100 60 124 80 Q146 112 134 168 Z" fill="#9C6B3E" ${O}/>
      <path d="M102 104 Q140 112 144 160 Q118 150 106 128 Z" fill="#6E4524" ${O}/>
      <path d="M84 120 Q96 150 104 160 Q90 160 80 140 Z" fill="#E9D3B4" ${O}/>
      <circle cx="104" cy="70" r="30" fill="#9C6B3E" ${O}/>
      <path d="M86 74 Q76 80 80 92 Q86 84 96 84 Z" fill="#F5C518" ${O}/>
      ${eye1(98, 64, 7)}<path d="M94 52 L112 58" ${O}/>
      ${legs([94, 114], 160, 172, "#F5C518", 9)}`,
    "حصان": `${legs([70, 90, 132, 152], 122, 186, "#8E5426", 14)}
      <ellipse cx="112" cy="118" rx="56" ry="32" fill="#A8652F" ${O}/>
      <path d="M164 106 Q190 116 182 150 Q174 128 160 124 Z" fill="#4A2A14" ${O}/>
      <path d="M74 104 Q58 70 60 46 L86 50 Q84 80 98 100 Z" fill="#A8652F" ${O}/>
      <path d="M38 46 Q40 28 62 26 Q80 26 82 44 Q84 60 66 64 L40 64 Q30 60 38 46 Z" fill="#A8652F" ${O}/>
      <path d="M64 24 L70 10 L76 26" fill="#A8652F" ${O}/>
      <path d="M78 26 Q96 40 92 74 Q100 60 98 40 Z" fill="#4A2A14" ${O}/>
      ${eye1(58, 40)}<circle cx="40" cy="56" r="3" fill="#2D3142"/>`,
    "خروف": `${legs([72, 92, 118, 138], 136, 186, "#3B3B42", 12)}
      <path d="M50 120 a22 22 0 0 1 30 -32 a24 24 0 0 1 42 -6 a22 22 0 0 1 36 24 a22 22 0 0 1 -10 40 a22 22 0 0 1 -36 8 a22 22 0 0 1 -40 -4 a22 22 0 0 1 -22 -30 Z" fill="#FFFFFF" ${O}/>
      <ellipse cx="52" cy="96" rx="24" ry="28" fill="#3B3B42" ${O}/>
      <ellipse cx="28" cy="84" rx="12" ry="7" fill="#3B3B42" ${O} transform="rotate(-20 28 84)"/>
      <ellipse cx="76" cy="84" rx="12" ry="7" fill="#3B3B42" ${O} transform="rotate(20 76 84)"/>
      <circle cx="44" cy="92" r="5" fill="#fff"/><circle cx="60" cy="92" r="5" fill="#fff"/>
      <circle cx="44" cy="93" r="2.5" fill="#2D3142"/><circle cx="60" cy="93" r="2.5" fill="#2D3142"/>
      <path d="M40 72 a8 8 0 0 1 12 -6 a8 8 0 0 1 12 6" fill="#fff" ${O}/>`,
    "ماعز": `${legs([72, 92, 126, 146], 128, 186, "#8C7358", 12)}
      <ellipse cx="112" cy="122" rx="52" ry="30" fill="#CDB594" ${O}/>
      <path d="M160 108 L176 96 L170 116 Z" fill="#CDB594" ${O}/>
      <path d="M58 52 Q40 20 66 18 Q52 32 66 50 Z" fill="#8C7358" ${O}/>
      <path d="M84 52 Q90 20 112 30 Q94 34 92 54 Z" fill="#8C7358" ${O}/>
      <ellipse cx="70" cy="78" rx="28" ry="32" fill="#CDB594" ${O}/>
      <ellipse cx="38" cy="64" rx="14" ry="7" fill="#CDB594" ${O} transform="rotate(20 38 64)"/>
      <ellipse cx="102" cy="64" rx="14" ry="7" fill="#CDB594" ${O} transform="rotate(-20 102 64)"/>
      ${eyes(60, 80, 72, 5)}<ellipse cx="70" cy="96" rx="9" ry="6" fill="#F2A9B8" ${O}/>
      <path d="M62 106 Q70 134 78 106 Z" fill="#8C7358" ${O}/>`,
    "غزال": `${legs([78, 94, 132, 148], 118, 186, "#B97A3E", 10)}
      <ellipse cx="114" cy="112" rx="46" ry="26" fill="#D49553" ${O}/>
      <ellipse cx="118" cy="120" rx="30" ry="12" fill="#F3E2C7"/>
      <path d="M78 100 Q66 74 70 54 L90 56 Q88 80 96 96 Z" fill="#D49553" ${O}/>
      <ellipse cx="74" cy="48" rx="22" ry="17" fill="#D49553" ${O}/>
      <path d="M70 32 Q62 8 74 4 M84 32 Q88 10 100 8" fill="none" stroke="#5A3A1C" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="96" cy="36" rx="10" ry="6" fill="#D49553" ${O}/>${eye1(70, 44)}<circle cx="56" cy="54" r="3" fill="#2D3142"/>`,
    "ضب": `<path d="M150 120 Q196 126 190 166 Q176 140 148 140 Z" fill="#B8A06A" ${O}/>
      <ellipse cx="106" cy="126" rx="56" ry="26" fill="#C9B07A" ${O}/>
      ${[80, 100, 120, 140].map((x) => `<circle cx="${x}" cy="118" r="4" fill="#9A824C"/>`).join("")}
      <path d="M70 140 L54 166 M142 142 L156 166 M76 108 L58 88 M138 106 L152 86" stroke="#2D3142" stroke-width="12" stroke-linecap="round"/>
      <path d="M70 140 L54 166 M142 142 L156 166 M76 108 L58 88 M138 106 L152 86" stroke="#C9B07A" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="48" cy="120" rx="30" ry="20" fill="#C9B07A" ${O}/>${eye1(42, 112)}${smileP(34, 126, 8)}`,
    "ذيب": `<ellipse cx="100" cy="150" rx="44" ry="36" fill="#8A8F9A" ${O}/>
      <ellipse cx="100" cy="158" rx="24" ry="22" fill="#E6E8EC"/>
      <path d="M58 60 L62 14 L92 46 Z" fill="#8A8F9A" ${O}/><path d="M142 60 L138 14 L108 46 Z" fill="#8A8F9A" ${O}/>
      <path d="M66 46 L66 26 L82 44 Z M134 46 L134 26 L118 44 Z" fill="#F2B8C2"/>
      <path d="M52 84 Q50 40 100 38 Q150 40 148 84 Q144 112 100 124 Q56 112 52 84 Z" fill="#8A8F9A" ${O}/>
      <path d="M76 98 Q100 86 124 98 Q118 122 100 124 Q82 122 76 98 Z" fill="#E6E8EC"/>
      ${eyes(82, 118, 78, 6)}<ellipse cx="100" cy="100" rx="10" ry="7" fill="#2D3142"/>${smileP(100, 110, 8)}`,
    "ثعلب": `<path d="M128 150 Q192 150 186 96 Q176 124 140 128 Z" fill="#F08C3A" ${O}/><path d="M176 112 Q186 100 186 96 Q178 104 170 114 Z" fill="#fff"/>
      <ellipse cx="100" cy="150" rx="40" ry="34" fill="#F08C3A" ${O}/><ellipse cx="100" cy="158" rx="20" ry="20" fill="#FFF3E6"/>
      <path d="M54 66 L56 14 L92 46 Z" fill="#F08C3A" ${O}/><path d="M146 66 L144 14 L108 46 Z" fill="#F08C3A" ${O}/>
      <path d="M62 50 L62 28 L80 46 Z M138 50 L138 28 L120 46 Z" fill="#2D3142"/>
      <path d="M46 76 Q52 38 100 38 Q148 38 154 76 Q140 110 100 124 Q60 110 46 76 Z" fill="#F08C3A" ${O}/>
      <path d="M46 76 Q72 84 100 124 Q60 110 46 76 Z M154 76 Q128 84 100 124 Q140 110 154 76 Z" fill="#FFF3E6"/>
      ${eyes(80, 120, 76, 6)}<circle cx="100" cy="112" r="7" fill="#2D3142"/>`,
    "أسد": `<path d="M100 18 L116 34 L138 26 L142 50 L166 56 L156 78 L174 96 L154 110 L160 134 L136 134 L128 156 L108 144 L92 158 L80 138 L56 140 L60 116 L36 104 L52 86 L38 64 L62 58 L66 34 L88 38 Z" fill="#C8742E" ${O}/>
      <circle cx="100" cy="90" r="44" fill="#F4C25A" ${O}/>
      <circle cx="66" cy="56" r="11" fill="#F4C25A" ${O}/><circle cx="134" cy="56" r="11" fill="#F4C25A" ${O}/>
      <ellipse cx="100" cy="108" rx="22" ry="16" fill="#FFF0C9"/>
      ${eyes(84, 116, 84, 6)}<path d="M92 98 H108 L100 108 Z" fill="#7A4A2A" ${O}/>${smileP(100, 114, 9)}${cheeks(70, 130, 102)}
      <ellipse cx="100" cy="172" rx="40" ry="18" fill="#F4C25A" ${O}/>`,
    "زرافة": `${legs([92, 110, 140, 158], 140, 192, "#F4C542", 11)}
      <ellipse cx="128" cy="134" rx="46" ry="24" fill="#F4C542" ${O}/>
      <path d="M90 128 L66 46 L90 40 L112 120 Z" fill="#F4C542" ${O}/>
      <ellipse cx="68" cy="40" rx="28" ry="18" fill="#F4C542" ${O}/>
      <path d="M64 24 V8 M80 24 V8" stroke="#2D3142" stroke-width="5" stroke-linecap="round"/><circle cx="64" cy="8" r="5" fill="#A0632E" ${O}/><circle cx="80" cy="8" r="5" fill="#A0632E" ${O}/>
      <ellipse cx="96" cy="28" rx="10" ry="5" fill="#F4C542" ${O}/>
      ${[[78, 70], [86, 96], [96, 114], [114, 126], [140, 124], [156, 140], [124, 146]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#B7742F"/>`).join("")}
      ${eye1(64, 36)}<circle cx="44" cy="44" r="2.5" fill="#2D3142"/>${smileP(50, 48, 6)}`,
    "قطة": `<path d="M136 164 Q190 160 176 112" fill="none" stroke="#2D3142" stroke-width="18" stroke-linecap="round"/><path d="M136 164 Q190 160 176 112" fill="none" stroke="#F5A65B" stroke-width="9" stroke-linecap="round"/>
      <ellipse cx="100" cy="148" rx="44" ry="38" fill="#F5A65B" ${O}/><ellipse cx="100" cy="156" rx="22" ry="20" fill="#FFE7CC"/>
      <path d="M60 66 L64 20 L94 48 Z" fill="#F5A65B" ${O}/><path d="M140 66 L136 20 L106 48 Z" fill="#F5A65B" ${O}/>
      <path d="M68 52 L69 32 L84 47 Z M132 52 L131 32 L116 47 Z" fill="#FFB3C1"/>
      <circle cx="100" cy="84" r="44" fill="#F5A65B" ${O}/>
      <path d="M86 46 L90 60 M100 42 V58 M114 46 L110 60" stroke="#D97F2E" stroke-width="5" stroke-linecap="round"/>
      ${eyes(84, 116, 82, 7)}<path d="M94 98 H106 L100 105 Z" fill="#FF8FA3" ${O}/>${smileP(100, 108, 8)}${cheeks(70, 130, 100)}
      <path d="M58 96 H38 M58 104 L40 110 M142 96 H162 M142 104 L160 110" stroke="#2D3142" stroke-width="3" stroke-linecap="round"/>`,
    "كلب": `<ellipse cx="100" cy="150" rx="44" ry="36" fill="#D9A46A" ${O}/><ellipse cx="116" cy="144" rx="14" ry="12" fill="#8B5A2B"/>
      <circle cx="100" cy="84" r="46" fill="#D9A46A" ${O}/>
      <ellipse cx="54" cy="84" rx="16" ry="32" fill="#8B5A2B" ${O} transform="rotate(16 54 84)"/>
      <ellipse cx="146" cy="84" rx="16" ry="32" fill="#8B5A2B" ${O} transform="rotate(-16 146 84)"/>
      <ellipse cx="100" cy="104" rx="26" ry="20" fill="#FFF3E0" ${O}/>
      ${eyes(82, 118, 78, 7)}<ellipse cx="100" cy="96" rx="10" ry="7" fill="#2D3142"/>
      <path d="M94 112 Q100 128 106 112 Z" fill="#FF8FA3" ${O}/>`,
    "حمامة": `<path d="M150 110 L192 96 L186 128 Z" fill="#A7AFBF" ${O}/>
      <ellipse cx="110" cy="120" rx="52" ry="38" fill="#C5CCD8" ${O}/>
      <path d="M96 106 Q140 92 168 118 Q138 140 100 130 Z" fill="#A7AFBF" ${O}/>
      <circle cx="66" cy="74" r="28" fill="#C5CCD8" ${O}/>
      <path d="M48 92 Q66 104 86 94 Q80 108 64 108 Z" fill="#59B48C"/>
      <path d="M40 70 L24 76 L40 80 Z" fill="#E8A13A" ${O}/>${eye1(58, 68)}
      ${legs([98, 120], 152, 176, "#E57373", 8)}`,
    "دجاجة": `<path d="M150 108 Q186 86 176 128 Q168 140 150 136 Z" fill="#F7F3EA" ${O}/>
      <ellipse cx="108" cy="124" rx="54" ry="44" fill="#F7F3EA" ${O}/>
      <path d="M104 114 Q140 108 150 132 Q124 146 104 134 Z" fill="#E7DCC6" ${O}/>
      <circle cx="70" cy="76" r="30" fill="#F7F3EA" ${O}/>
      <path d="M54 50 Q58 34 66 46 Q72 32 78 46 Q86 36 86 52 Z" fill="#E5484D" ${O}/>
      <path d="M42 76 L24 82 L42 88 Z" fill="#F5C518" ${O}/><path d="M46 92 Q44 108 54 102 Z" fill="#E5484D" ${O}/>
      ${eye1(62, 72)}${legs([92, 118], 162, 188, "#F5A623", 8)}`,
    "ديك": `<path d="M146 104 Q166 40 196 70 Q170 76 164 112 Z" fill="#3FB68B" ${O}/>
      <path d="M150 112 Q186 64 196 108 Q172 104 160 128 Z" fill="#E5484D" ${O}/>
      <path d="M150 120 Q190 112 184 148 Q166 132 150 140 Z" fill="#F08C3A" ${O}/>
      <ellipse cx="106" cy="124" rx="52" ry="42" fill="#C0452B" ${O}/>
      <path d="M100 112 Q140 106 150 132 Q124 146 100 134 Z" fill="#7A2A18" ${O}/>
      <path d="M62 104 Q70 64 72 60 Q90 90 84 112 Z" fill="#F5A623" ${O}/>
      <circle cx="68" cy="68" r="28" fill="#C0452B" ${O}/>
      <path d="M46 46 Q48 22 60 38 Q64 16 74 36 Q82 18 88 40 Q92 46 84 48 Z" fill="#E5484D" ${O}/>
      <path d="M40 68 L22 74 L40 80 Z" fill="#F5C518" ${O}/><path d="M44 84 Q40 104 54 96 Z" fill="#E5484D" ${O}/>
      ${eye1(60, 64)}${legs([90, 116], 160, 188, "#F5A623", 8)}`,
    "أرنب": `<ellipse cx="100" cy="150" rx="40" ry="36" fill="#F1EEF2" ${O}/>
      <ellipse cx="78" cy="40" rx="14" ry="38" fill="#F1EEF2" ${O}/><ellipse cx="122" cy="40" rx="14" ry="38" fill="#F1EEF2" ${O}/>
      <ellipse cx="78" cy="42" rx="6" ry="26" fill="#FFB3C1"/><ellipse cx="122" cy="42" rx="6" ry="26" fill="#FFB3C1"/>
      <circle cx="100" cy="96" r="40" fill="#F1EEF2" ${O}/>
      ${eyes(84, 116, 92, 7)}<ellipse cx="100" cy="106" rx="6" ry="4" fill="#FF8FA3"/>${smileP(100, 112, 7)}${cheeks(72, 128, 110)}`,
    "بقرة": `${legs([62, 82, 128, 148], 132, 188, "#F7F7F7", 14)}
      <ellipse cx="108" cy="122" rx="62" ry="34" fill="#F7F7F7" ${O}/>
      <path d="M120 96 Q140 90 146 108 Q136 124 118 118 Z M76 124 Q96 118 98 136 Q84 148 72 138 Z" fill="#2D3142"/>
      <ellipse cx="58" cy="78" rx="34" ry="30" fill="#F7F7F7" ${O}/>
      <path d="M34 56 Q26 36 40 40 M82 56 Q90 36 76 40" fill="none" stroke="#C9A36B" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="58" cy="96" rx="26" ry="16" fill="#FFB3C1" ${O}/><circle cx="50" cy="96" r="3" fill="#2D3142"/><circle cx="66" cy="96" r="3" fill="#2D3142"/>
      ${eyes(46, 70, 72, 5)}`,


    /* ===== المركبات ===== */
    "الدفاع المدني": `<path d="M16 150 V96 Q16 84 28 84 H62 L72 62 H112 V150 Z" fill="#E5484D" ${O}/>
      <rect x="108" y="72" width="80" height="78" rx="8" fill="#E5484D" ${O}/>
      <path d="M78 70 H104 V96 H70 Z" fill="#CFE8F7" ${O}/>
      <path d="M112 62 L186 50 M112 70 L186 58" stroke="#B8BEC8" stroke-width="7" stroke-linecap="round"/>
      ${[122, 140, 158, 176].map((x) => `<path d="M${x} 52 V66" stroke="#B8BEC8" stroke-width="4"/>`).join("")}
      <rect x="16" y="118" width="172" height="12" fill="#F5C518"/>
      <rect x="76" y="50" width="26" height="12" rx="4" fill="#3E8EF7" ${O}/>
      <rect x="122" y="92" width="54" height="20" rx="4" fill="#B53A3E" ${O}/>
      ${wheelS(52, 154)}${wheelS(150, 154)}`,
    "إسعاف": `<path d="M14 150 V100 Q14 86 28 84 L52 60 H184 V150 Z" fill="#FFFFFF" ${O}/>
      <path d="M58 68 H84 V96 H34 Z" fill="#CFE8F7" ${O}/>
      <rect x="14" y="112" width="170" height="12" fill="#E5484D"/>
      <path d="M134 74 A20 20 0 1 0 134 108 A15 15 0 1 1 134 74 Z" fill="#E5484D"/>
      <rect x="86" y="46" width="30" height="14" rx="4" fill="#E5484D" ${O}/>
      ${wheelS(50, 154)}${wheelS(150, 154)}`,
    "شرطة": `<path d="M14 146 Q12 120 34 114 L62 108 Q80 76 104 74 H140 Q164 76 176 108 L186 112 Q192 118 190 132 V146 Z" fill="#FFFFFF" ${O}/>
      <path d="M72 108 Q86 86 104 84 H118 V108 Z M128 84 H138 Q156 86 166 108 H128 Z" fill="#CFE8F7" ${O}/>
      <rect x="14" y="120" width="176" height="12" fill="#1F8A5B"/>
      <rect x="96" y="60" width="18" height="12" rx="3" fill="#3E8EF7" ${O}/><rect x="114" y="60" width="18" height="12" rx="3" fill="#E5484D" ${O}/>
      ${wheelS(52, 150)}${wheelS(152, 150)}`,
    "شيول": `<path d="M60 150 V90 H110 L122 60 H156 V150 Z" fill="#F5C518" ${O}/>
      <path d="M126 68 H150 V96 H118 Z" fill="#CFE8F7" ${O}/>
      <path d="M60 104 L28 116" stroke="#2D3142" stroke-width="16" stroke-linecap="round"/><path d="M60 104 L28 116" stroke="#F5C518" stroke-width="9" stroke-linecap="round"/>
      <path d="M6 108 H40 L36 150 H12 Z" fill="#9AA3AE" ${O}/>
      <rect x="150" y="80" width="30" height="40" rx="6" fill="#F5C518" ${O}/>
      ${wheelS(82, 152, 22)}${wheelS(146, 152, 24)}`,
    "تريلر": `<rect x="70" y="58" width="124" height="80" rx="6" fill="#3E8EF7" ${O}/>
      <path d="M8 146 V96 Q8 84 20 84 L30 60 H64 V146 Z" fill="#E5484D" ${O}/>
      <path d="M34 66 H58 V92 H22 Z" fill="#CFE8F7" ${O}/>
      <rect x="64" y="134" width="130" height="10" fill="#555B66"/>
      ${wheelS(30, 152, 13)}${wheelS(110, 152, 13)}${wheelS(140, 152, 13)}${wheelS(172, 152, 13)}`,
    "سيارة صغيرة": `<path d="M30 146 Q24 120 50 114 Q66 72 104 70 Q146 72 160 114 Q182 118 176 146 Z" fill="#9B6BDF" ${O}/>
      <path d="M68 112 Q80 86 102 84 V112 Z M112 84 Q134 86 146 112 H112 Z" fill="#CFE8F7" ${O}/>
      <circle cx="38" cy="126" r="7" fill="#FFF3B0" ${O}/>
      ${wheelS(62, 148, 17)}${wheelS(146, 148, 17)}`,
    "جيب": `<path d="M18 146 V100 Q18 90 30 90 H58 L74 58 H160 Q172 58 172 72 V146 Z" fill="#3FB68B" ${O}/>
      <path d="M80 66 H112 V96 H66 Z M122 66 H160 V96 H122 Z" fill="#CFE8F7" ${O}/>
      <rect x="170" y="96" width="18" height="40" rx="8" fill="#2D3142"/>
      <path d="M74 50 H160" stroke="#2D3142" stroke-width="5" stroke-linecap="round"/>
      ${wheelS(54, 150, 22)}${wheelS(144, 150, 22)}`,
    "سيكل": `${["M50 140 A30 30 0 1 0 50.1 140 Z", "M150 140 A30 30 0 1 0 150.1 140 Z"].map(() => "").join("")}
      <circle cx="50" cy="140" r="32" fill="none" stroke="#2D3142" stroke-width="7"/><circle cx="150" cy="140" r="32" fill="none" stroke="#2D3142" stroke-width="7"/>
      <path d="M50 140 L88 140 L120 88 L72 88 Z M88 140 L120 88 L150 140 M72 88 L66 72 M56 72 H78 M120 88 L114 66 H128" fill="none" stroke="#E5484D" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="88" cy="140" r="7" fill="#2D3142"/>`,
    "دباب": `${wheelS(46, 146, 26)}${wheelS(154, 146, 26)}
      <path d="M46 146 L76 104 H130 L154 146" fill="none" stroke="#2D3142" stroke-width="7" stroke-linejoin="round"/>
      <path d="M70 108 Q86 82 116 86 L140 100 Q132 116 110 118 H74 Z" fill="#F08C3A" ${O}/>
      <path d="M86 86 Q100 72 120 80" fill="#2D3142" stroke="#2D3142" stroke-width="10" stroke-linecap="round"/>
      <path d="M140 100 L156 78 H170" fill="none" stroke="#2D3142" stroke-width="6" stroke-linecap="round"/>
      <circle cx="172" cy="96" r="7" fill="#FFF3B0" ${O}/>`,
    /* ===== السماء والطبيعة ===== */
    "شمس": `${Array.from({ length: 12 }, (_, i) => `<path d="M100 14 L108 34 H92 Z" fill="#F5B83D" transform="rotate(${i * 30} 100 100)"/>`).join("")}
      <circle cx="100" cy="100" r="56" fill="#FFD23F" ${O}/>${eyes(82, 118, 92, 7)}${smileP(100, 114, 16)}${cheeks(70, 130, 112)}`,
    "قمر": `<path d="M140 32 A72 72 0 1 0 140 168 A80 80 0 0 1 140 32 Z" fill="#FFE07A" ${O}/>
      <path d="M78 96 Q84 90 90 96" fill="none" ${O}/>${smileP(84, 116, 9)}<ellipse cx="72" cy="108" rx="7" ry="4" fill="#FF9FB2" opacity=".7"/>
      <path d="M160 46 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 Z" fill="#FFE07A" ${O}/>`,
    "نجمة": `<path d="${starPath(84, 38)}" transform="translate(100 106)" fill="#FFD23F" ${O}/>${eyes(86, 114, 104, 6)}${smileP(100, 120, 9)}${cheeks(76, 124, 118)}`,
    "نجوم": `<rect x="10" y="10" width="180" height="180" rx="30" fill="#2F3B66"/>
      <path d="${starPath(46, 20)}" transform="translate(70 80)" fill="#FFD23F" ${O}/>
      <path d="${starPath(30, 13)}" transform="translate(140 60)" fill="#FFE07A" ${O}/>
      <path d="${starPath(34, 15)}" transform="translate(130 140)" fill="#FFD23F" ${O}/>
      <path d="${starPath(20, 9)}" transform="translate(50 150)" fill="#FFE07A" ${O}/>`,
    "غيمة": `<path d="M48 140 a30 30 0 0 1 8 -58 a40 40 0 0 1 72 -16 a34 34 0 0 1 40 44 a26 26 0 0 1 -6 30 Z" fill="#FFFFFF" ${O}/>
      ${eyes(84, 120, 108, 6)}${smileP(102, 122, 10)}${cheeks(72, 132, 122)}`,
    "مطر": `<path d="M48 104 a28 28 0 0 1 8 -54 a38 38 0 0 1 68 -14 a32 32 0 0 1 38 42 a24 24 0 0 1 -6 26 Z" fill="#B9C6D6" ${O}/>
      ${eyes(88, 120, 78, 5)}<path d="M96 92 Q104 86 112 92" fill="none" ${O}/>
      ${[[62, 130], [100, 140], [138, 128], [80, 170], [122, 172]].map(([x, y]) => `<path d="M${x} ${y - 16} Q${x + 10} ${y} ${x} ${y + 6} Q${x - 10} ${y} ${x} ${y - 16} Z" fill="#3E8EF7" ${O}/>`).join("")}`,
    "قوس قزح": `${["#E5484D", "#F08C3A", "#F5C518", "#3FB68B", "#3E8EF7", "#9B6BDF"].map((c, i) => `<path d="M${20 + i * 12} 150 A${80 - i * 12} ${80 - i * 12} 0 0 1 ${180 - i * 12} 150" fill="none" stroke="${c}" stroke-width="13"/>`).join("")}
      <path d="M8 160 a18 18 0 0 1 20 -26 a20 20 0 0 1 32 4 a16 16 0 0 1 4 22 Z" fill="#fff" ${O}/>
      <path d="M136 160 a16 16 0 0 1 4 -22 a20 20 0 0 1 32 -4 a18 18 0 0 1 20 26 Z" fill="#fff" ${O}/>`,
    "برق": `<path d="M44 74 a26 26 0 0 1 8 -50 a36 36 0 0 1 66 -10 a30 30 0 0 1 34 40 a22 22 0 0 1 -6 22 Z" fill="#8E9AAE" ${O}/>
      <path d="M104 80 L76 132 H100 L86 188 L136 116 H110 L126 80 Z" fill="#FFD23F" ${O}/>`,
    "نخلة": `<path d="M92 190 Q86 130 104 86 L116 88 Q102 130 110 190 Z" fill="#A0632E" ${O}/>
      ${[110, 130, 150, 170].map((y) => `<path d="M90 ${y} Q100 ${y - 6} 112 ${y}" fill="none" stroke="#6E4524" stroke-width="4"/>`).join("")}
      <path d="M108 86 Q60 50 18 76 Q60 62 104 92 Z M108 86 Q150 46 190 70 Q150 64 112 94 Z M108 86 Q90 30 50 22 Q92 46 104 88 Z M108 86 Q130 28 170 22 Q130 48 112 90 Z M108 86 Q72 80 40 120 Q80 92 106 92 Z M108 86 Q150 82 170 118 Q140 92 110 92 Z" fill="#3FB68B" ${O}/>
      <circle cx="98" cy="98" r="8" fill="#8B4A1E" ${O}/><circle cx="114" cy="100" r="8" fill="#8B4A1E" ${O}/>`,
    "شجرة": `<path d="M88 190 V128 H112 V190 Z" fill="#A0632E" ${O}/>
      <path d="M100 18 a40 40 0 0 1 38 32 a34 34 0 0 1 22 54 a34 34 0 0 1 -40 34 a40 40 0 0 1 -48 -4 a34 34 0 0 1 -30 -48 a36 36 0 0 1 26 -42 a40 40 0 0 1 32 -26 Z" fill="#4CBF7F" ${O}/>
      ${[[70, 76], [126, 66], [104, 112], [64, 116], [140, 108]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#E5484D" ${O}/>`).join("")}`,
    "وردة": `<path d="M100 120 Q96 160 100 192" fill="none" stroke="#3FB68B" stroke-width="10" stroke-linecap="round"/>
      <path d="M100 160 Q70 140 60 150 Q76 172 100 166 Z M100 150 Q130 130 142 140 Q126 162 100 156 Z" fill="#4CBF7F" ${O}/>
      ${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="100" cy="48" rx="24" ry="30" fill="#EE7AB0" ${O} transform="rotate(${a} 100 84)"/>`).join("")}
      <circle cx="100" cy="84" r="22" fill="#FFD23F" ${O}/>${eyes(92, 108, 80, 4)}${smileP(100, 90, 6)}`,
    "بحر": `<rect x="10" y="10" width="180" height="180" rx="30" fill="#BFE6FF"/>
      <circle cx="150" cy="50" r="20" fill="#FFD23F" ${O}/>
      <path d="M10 110 Q40 90 70 110 T130 110 T190 110 V160 Q190 190 160 190 H40 Q10 190 10 160 Z" fill="#3E8EF7" ${O}/>
      <path d="M10 140 Q40 124 70 140 T130 140 T190 140" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
      <path d="M60 96 L60 60 L86 92 Z" fill="#fff" ${O}/><path d="M40 98 H96 L88 110 H48 Z" fill="#E5484D" ${O}/>`,
    "جبل": `<rect x="10" y="10" width="180" height="180" rx="30" fill="#DDF0FF"/>
      <path d="M10 170 L80 50 L150 170 Z" fill="#8E7CC3" ${O}/><path d="M80 50 L62 82 L74 76 L84 88 L96 78 Z" fill="#fff" ${O}/>
      <path d="M90 170 L140 86 L190 170 Z" fill="#6F5FB0" ${O}/><path d="M140 86 L126 110 L138 104 L150 112 Z" fill="#fff" ${O}/>
      <rect x="10" y="166" width="180" height="24" rx="10" fill="#4CBF7F"/>`,
    "صحراء": `<rect x="10" y="10" width="180" height="180" rx="30" fill="#FFEFC2"/>
      <circle cx="150" cy="54" r="22" fill="#FFB43D" ${O}/>
      <path d="M10 140 Q60 100 110 136 Q150 110 190 130 V160 Q190 190 160 190 H40 Q10 190 10 160 Z" fill="#E9B562" ${O}/>
      <path d="M50 120 V82 Q50 72 58 72 Q66 72 66 82 V120 M50 96 H40 V84 M66 100 H76 V88" fill="none" stroke="#3FB68B" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`,
    "ثلج": `${[0, 60, 120].map((a) => `<g transform="rotate(${a} 100 100)"><path d="M100 18 V182 M100 46 L80 30 M100 46 L120 30 M100 154 L80 170 M100 154 L120 170" fill="none" stroke="#2D3142" stroke-width="14" stroke-linecap="round"/>
        <path d="M100 18 V182 M100 46 L80 30 M100 46 L120 30 M100 154 L80 170 M100 154 L120 170" fill="none" stroke="#9BD3FF" stroke-width="7" stroke-linecap="round"/></g>`).join("")}
      <circle cx="100" cy="100" r="16" fill="#E8F6FF" ${O}/>`,
    "الأرض": `<circle cx="100" cy="100" r="80" fill="#3E8EF7" ${O}/>
      <path d="M56 50 Q84 36 96 56 Q92 76 70 78 Q60 92 44 86 Q36 64 56 50 Z M110 92 Q136 80 152 98 Q156 124 136 140 Q118 150 112 130 Q100 112 110 92 Z M64 120 Q80 116 84 132 Q80 150 66 148 Q56 136 64 120 Z" fill="#4CBF7F" ${O}/>
      ${eyes(84, 116, 104, 6)}${smileP(100, 122, 10)}`,
  };
  const art = (name) => (ART[name] ? `<svg viewBox="0 0 200 200" class="art" aria-hidden="true">${ART[name]}</svg>` : "");

  let LEARN = null; // من data/learn.json
  const voiceUrl = (kind, i, sound) => `assets/voice/${kind}-${i}${sound ? "-sound" : ""}.mp3`;

  // صوت الآيباد احتياطاً فقط إذا ما لقينا الملف
  function ttsFallback(text) {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "ar-SA"; u.rate = 0.8;
    speechSynthesis.speak(u);
  }
  // صور كرتونية جاهزة (Microsoft Fluent Emoji 3D — MIT)
  const imgSlug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const imgSrc = (n) => {
    const p = `assets/img/${imgSlug(n)}.webp`;
    return EMBED && EMBED.images && EMBED.images[p] ? "data:image/webp;base64," + EMBED.images[p] : p;
  };
  const img = (n, cls = "") => `<img class="pic3d ${cls}" src="${imgSrc(n)}" alt="" draggable="false">`;

  let sayToken = 0;
  async function sayItem(kind, i, it) {
    const token = ++sayToken;
    if (!audio.ctx) await audio.unlock();
    audio.wake();
    const play = (url, maxSec) => audio.load(url).then((buf) => new Promise((res) => {
      if (token !== sayToken) return res();
      audio.start(buf, 0, res, maxSec);
    }));
    try { await play(nameUrl(kind, i)); } catch (_) { ttsFallback(it.say); return; }
    // الصوت الحقيقي للحيوان أو المركبة (أول ٥ ثوانٍ بتلاشي هادئ)
    if (it.realSound && token === sayToken) {
      await wait(300);
      if (token === sayToken) { try { await play(it.realSound, 5); } catch (_) {} }
    }
  }

  const learnPop = $("#learnPop");
  let popTimer = null;
  function pop(bigHtml, word, ms = 3600) {
    learnPop.querySelector(".pop-big").innerHTML = bigHtml;
    learnPop.querySelector(".pop-word").textContent = word;
    learnPop.hidden = false;
    const card = learnPop.querySelector(".pop-card");
    card.style.animation = "none"; void card.offsetWidth; card.style.animation = "";
    clearTimeout(popTimer);
    if (ms) popTimer = setTimeout(() => (learnPop.hidden = true), ms);
  }
  learnPop.addEventListener("click", () => { learnPop.hidden = true; });

  const pic = (it) => (it.img ? img(it.img) : `<span class="big">${it.emoji || ""}</span>`);

  function showLearn(kind) {
    if (!LEARN) return;
    pauseRecitation(); audio.halt(); state.touches.clear();
    state.mode = "learn-" + kind;
    const L = LEARN[kind];
    $("#learnTitle").textContent = L.title;
    const grid = $("#learnGrid");
    grid.innerHTML = "";
    grid.classList.toggle("wide", kind === "adhkar");
    L.items.forEach((it, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "tile";
      let big, word, ms = 3600;
      if (kind === "letters") {
        b.innerHTML = `<span class="lt">${it.letter}</span><span class="ex">${pic(it)}</span>`;
        big = `<div class="letter-row"><span>${it.letter}</span><span class="pop-pic">${pic(it)}</span></div>`;
        word = `${it.name} — ${it.word}`;
      } else if (kind === "numbers") {
        b.innerHTML = `<span class="lt">${toArabicDigits(it.n)}</span><span class="nm">${it.n}</span>`;
        big = `${toArabicDigits(it.n)}<div class="count">${img("Star", "mini").repeat(it.n)}</div>`;
        word = it.name;
      } else if (kind === "adhkar") {
        b.innerHTML = `<span class="pic">${pic(it)}</span><span class="nm">${it.name}</span>`;
        big = `<div class="pop-pic small">${pic(it)}</div><div class="dhikr">${it.text}</div>`;
        word = it.name; ms = 6000;
      } else {
        b.innerHTML = `<span class="pic">${pic(it)}</span><span class="nm">${it.name}</span>`;
        big = `<div class="pop-pic">${pic(it)}</div>`; word = it.name;
        if (it.realSound) ms = 6500;
      }
      b.addEventListener("click", async () => {
        pop(big, word, 0);
        const t = sayToken + 1;
        await sayItem(kind, i, it);
        await wait(400);
        if (t === sayToken) learnPop.hidden = true; // تختفي بعد ما يخلص الصوت
      });
      grid.appendChild(b);
    });
    show("learn");
    $("#learn").scrollTop = 0;
  }
  document.querySelectorAll("#menu .card[data-learn]").forEach((b) => b.addEventListener("click", () => showLearn(b.dataset.learn)));

  // صور قائمة الألعاب وشاشة البداية والنوم
  const setPics = (sel, names) => { const el = document.querySelector(sel); if (el) el.innerHTML = names.map((n) => img(n)).join(""); };
  setPics('.card[data-learn="colors"] .emo', ["Red circle", "Yellow circle", "Blue circle"]);
  setPics('.card[data-learn="animals"] .emo', ["Lion", "Camel"]);
  setPics('.card[data-learn="vehicles"] .emo', ["Fire engine", "Ambulance"]);
  setPics('.card[data-learn="sky"] .emo', ["Sun with face", "Crescent moon"]);
  setPics('.card[data-learn="adhkar"] .emo', ["Mosque"]);
  setPics('.card[data-mode="paint"] .emo', ["Artist palette"]);
  setPics('.card[data-mode="puzzle"] .emo', ["Puzzle piece", "Automobile"]);
  setPics('.card[data-mode="houses"] .emo', ["Brick", "Palm tree"]);
  setPics("#sleepPics", ["Crescent moon", "Sleeping face", "Teddy bear"]);

  /* ================= تسجيل صوت الأم (يُحفظ على الجهاز فقط) ================= */
  const rec = { db: null, map: new Map() };
  function openDB() {
    return new Promise((res, rej) => {
      const r = indexedDB.open("rawdati", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("voices");
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function recLoad() {
    try {
      rec.db = await openDB();
      const req = rec.db.transaction("voices").objectStore("voices").openCursor();
      req.onsuccess = () => { const c = req.result; if (c) { rec.map.set(c.key, URL.createObjectURL(c.value)); c.continue(); } };
    } catch (_) {}
  }
  async function recPut(key, blob) {
    if (!rec.db) return;
    const tx = rec.db.transaction("voices", "readwrite");
    if (blob) tx.objectStore("voices").put(blob, key); else tx.objectStore("voices").delete(key);
    await new Promise((r) => (tx.oncomplete = r));
    if (rec.map.has(key)) URL.revokeObjectURL(rec.map.get(key));
    if (blob) rec.map.set(key, URL.createObjectURL(blob)); else rec.map.delete(key);
  }
  recLoad();
  const nameUrl = (kind, i) => rec.map.get(`${kind}-${i}`) || voiceUrl(kind, i);

  let recorder = null, recKey = null;
  async function toggleRecord(key, btn) {
    if (recorder) { recorder.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = [];
      recorder = new MediaRecorder(stream);
      recKey = key;
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        await recPut(recKey, new Blob(chunks, { type: recorder.mimeType || "audio/mp4" }));
        recorder = null;
        renderRecList();
      };
      recorder.start();
      btn.textContent = "⏹"; btn.classList.add("rec-on");
    } catch (_) {
      alert("ما قدرت أفتح المايكروفون. افتحي اللعبة من الرابط (مو من الملف) واسمحي بالمايكروفون.");
    }
  }
  let recKind = "animals";
  function renderRecList() {
    const box = $("#pRecKinds");
    if (!box || !LEARN) return;
    segButtons(box, Object.entries(LEARN).map(([k, d]) => ({ k, label: d.title })), (it) => it.k === recKind, (it) => { recKind = it.k; });
    const list = $("#pRecList");
    list.innerHTML = "";
    LEARN[recKind].items.forEach((it, i) => {
      const key = `${recKind}-${i}`;
      const li = document.createElement("li");
      li.innerHTML = `<span class="tx2"></span><button type="button" class="r">🎙️</button><button type="button" class="p">▶</button><button type="button" class="d">✖</button>`;
      li.querySelector(".tx2").textContent = it.say + (rec.map.has(key) ? "  ✓" : "");
      li.querySelector(".r").addEventListener("click", (e) => toggleRecord(key, e.currentTarget));
      li.querySelector(".p").addEventListener("click", () => sayItem(recKind, i, { ...it, realSound: null }));
      const d = li.querySelector(".d");
      d.hidden = !rec.map.has(key);
      d.addEventListener("click", async () => { await recPut(key, null); renderRecList(); });
      list.appendChild(li);
    });
  }

  /* ================= لعبة "وين؟" ================= */
  const quiz = { kind: null, target: -1, opts: [], busy: false, round: 0 };
  const QUIZ_KINDS = ["colors", "animals", "vehicles"];
  function playUrl(url, maxSec) {
    return audio.load(url).then((buf) => new Promise((res) => audio.start(buf, 0, res, maxSec))).catch(() => {});
  }
  async function quizAsk() { await playUrl(`assets/voice/q-${quiz.kind}-${quiz.target}.mp3`); }
  function quizRound() {
    quiz.kind = QUIZ_KINDS[quiz.round % QUIZ_KINDS.length];
    quiz.round += 1;
    const items = LEARN[quiz.kind].items;
    const n = items.length;
    quiz.target = Math.floor(Math.random() * n);
    const others = shuffle([...Array(n).keys()].filter((i) => i !== quiz.target)).slice(0, 2);
    quiz.opts = shuffle([quiz.target, ...others]);
    const box = $("#quizOpts");
    box.innerHTML = "";
    quiz.opts.forEach((i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "qopt";
      b.innerHTML = pic(items[i]);
      b.addEventListener("click", () => quizPick(i, b));
      box.appendChild(b);
    });
    quiz.busy = false;
    setTimeout(quizAsk, 150);
  }
  async function quizPick(i, b) {
    if (quiz.busy) return;
    quiz.busy = true;
    const name = nameUrl(quiz.kind, i);
    if (i === quiz.target) {
      b.classList.add("right");
      await playUrl(name);
      await playUrl("assets/voice/correct.mp3");
      if (state.mode === "quiz") quizRound();
    } else {
      // بدون فوز وخسارة: نقول اسم اللي اختارته فقط
      b.classList.remove("wiggle"); void b.offsetWidth; b.classList.add("wiggle");
      await playUrl(name);
      quiz.busy = false;
    }
  }
  $("#quizSay").addEventListener("click", quizAsk);

  /* ================= لعبة الذاكرة ================= */
  const mem = { pairs: 2, open: [], done: 0, lock: false };
  function memRound() {
    const animals = LEARN.animals.items.map((it, i) => ({ it, i }));
    const picks = shuffle(animals).slice(0, mem.pairs);
    const cards = shuffle([...picks, ...picks]);
    const grid = $("#memGrid");
    grid.innerHTML = "";
    grid.style.setProperty("--cols", mem.pairs <= 2 ? 2 : mem.pairs <= 3 ? 3 : 4);
    mem.open = []; mem.done = 0; mem.lock = false;
    cards.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "mcard";
      b.innerHTML = `<span class="back">${img("Star")}</span><span class="front">${pic(c.it)}</span>`;
      b.dataset.i = c.i;
      b.addEventListener("click", () => memFlip(b, c));
      grid.appendChild(b);
    });
  }
  async function memFlip(b, c) {
    if (mem.lock || b.classList.contains("up")) return;
    b.classList.add("up");
    mem.open.push({ b, c });
    if (mem.open.length < 2) return;
    mem.lock = true;
    const [x, y] = mem.open;
    mem.open = [];
    if (x.c.i === y.c.i) {
      x.b.classList.add("matched"); y.b.classList.add("matched");
      await playUrl(nameUrl("animals", x.c.i));
      mem.done += 1;
      if (mem.done === mem.pairs) {
        balloonsIn($("#memory"));
        await shatoor();
        await wait(2500);
        mem.pairs = Math.min(4, mem.pairs + 1);
        if (state.mode === "memory") memRound();
        return;
      }
    } else {
      await wait(1100);
      x.b.classList.remove("up"); y.b.classList.remove("up");
    }
    mem.lock = false;
  }
  function balloonsIn(host) {
    ["#E5484D", "#3E8EF7", "#F5C518", "#3FB68B", "#9B6BDF"].forEach((c, i) => {
      const b = document.createElement("span");
      b.className = "balloon"; b.style.setProperty("--c", c);
      b.style.left = `${10 + i * 18}%`; b.style.animationDelay = `${i * 0.3}s`;
      host.appendChild(b);
      setTimeout(() => b.remove(), 9000);
    });
  }

  function showPlay(which) {
    pauseRecitation(); audio.halt(); state.touches.clear();
    state.mode = which;
    show(which);
    if (which === "quiz") quizRound();
    if (which === "memory") { mem.pairs = 2; memRound(); }
  }
  document.querySelectorAll("#menu .card[data-play]").forEach((b) => b.addEventListener("click", async () => {
    if (!audio.ctx) await audio.unlock();
    audio.wake(); showPlay(b.dataset.play);
  }));
  document.querySelectorAll(".home2").forEach((b) => b.addEventListener("click", () => { audio.halt(); showMenu(); }));
  setPics('.card[data-play="quiz"] .emo', ["Red circle", "Lion"]);
  setPics('.card[data-play="memory"] .emo', ["Cat", "Cat"]);
  /* ================= لوّن الحرف / الرقم ================= */
  const tr = { kind: "letters", i: 0, ctx: null, paint: null, pts: [], last: new Map(), busy: false, color: "#E5484D", W: 0, H: 0, font: "", ch: "" };
  const TR_COLORS = ["#E5484D", "#3E8EF7", "#3FB68B", "#F5A623", "#9B6BDF", "#FF6FA8"];
  const AR_DIG = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
  const trCv = $("#traceCv");
  function trBuild() {
    const items = LEARN[tr.kind].items;
    tr.i = ((tr.i % items.length) + items.length) % items.length;
    const it = items[tr.i];
    tr.ch = tr.kind === "letters" ? it.letter : AR_DIG(it.n ?? tr.i + 1);
    tr.color = TR_COLORS[tr.i % TR_COLORS.length];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = trCv.getBoundingClientRect();
    tr.W = Math.round(r.width * dpr); tr.H = Math.round(r.height * dpr);
    trCv.width = tr.W; trCv.height = tr.H;
    tr.ctx = trCv.getContext("2d");
    const size = Math.min(tr.H * 0.78, tr.W * (tr.ch.length > 1 ? 0.42 : 0.7));
    tr.font = `900 ${size}px "Geeza Pro", "Arial", sans-serif`;
    tr.paint = document.createElement("canvas");
    tr.paint.width = tr.W; tr.paint.height = tr.H;
    const g = tr.paint.getContext("2d");
    g.font = tr.font; g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl";
    g.fillStyle = "#fff"; g.fillText(tr.ch, tr.W / 2, tr.H / 2);
    const data = g.getImageData(0, 0, tr.W, tr.H).data, step = Math.max(6, Math.round(tr.W / 120));
    tr.pts = [];
    for (let y = 0; y < tr.H; y += step) for (let x = 0; x < tr.W; x += step) if (data[(y * tr.W + x) * 4 + 3] > 200) tr.pts.push((y * tr.W + x) * 4);
    g.globalCompositeOperation = "source-atop"; g.lineCap = "round"; g.lineJoin = "round";
    tr.busy = false; trCv.classList.remove("fading");
    trRender();
  }
  function trRender() {
    const c = tr.ctx;
    c.clearRect(0, 0, tr.W, tr.H);
    c.drawImage(tr.paint, 0, 0);
    c.font = tr.font; c.textAlign = "center"; c.textBaseline = "middle"; c.direction = "rtl";
    c.lineWidth = Math.max(6, tr.W / 160); c.strokeStyle = "#2D3142"; c.lineJoin = "round";
    c.strokeText(tr.ch, tr.W / 2, tr.H / 2);
  }
  const trPt = (ev) => { const r = trCv.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * tr.W, y: (ev.clientY - r.top) / r.height * tr.H }; };
  function trStroke(a, b) {
    const g = tr.paint.getContext("2d"), w = tr.W / 22;
    g.strokeStyle = g.fillStyle = tr.color; g.lineWidth = w;
    g.beginPath();
    if (a) { g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } else { g.arc(b.x, b.y, w / 2, 0, Math.PI * 2); g.fill(); }
  }
  trCv.addEventListener("pointerdown", (ev) => { if (tr.busy) return; const p = trPt(ev); tr.last.set(ev.pointerId, p); trStroke(null, p); trRender(); });
  trCv.addEventListener("pointermove", (ev) => {
    const a = tr.last.get(ev.pointerId); if (!a || tr.busy) return;
    const evs = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [];
    let prev = a;
    for (const e of evs.length ? evs : [ev]) { const p = trPt(e); trStroke(prev, p); prev = p; }
    tr.last.set(ev.pointerId, prev); trRender();
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach((t) => trCv.addEventListener(t, (ev) => { if (tr.last.delete(ev.pointerId)) trCheck(); }));
  async function trCheck() {
    if (tr.busy || !tr.pts.length) return;
    const d = tr.paint.getContext("2d").getImageData(0, 0, tr.W, tr.H).data;
    const done = tr.pts.filter((o) => !(d[o] > 240 && d[o + 1] > 240 && d[o + 2] > 240)).length / tr.pts.length;
    if (done < 0.8) return;
    tr.busy = true;
    const it = LEARN[tr.kind].items[tr.i], tp = $("#tracePic");
    tp.innerHTML = tr.kind === "letters" ? img(it.img, "big") : `<div class="stars">${img("Star").repeat(it.n ?? tr.i + 1)}</div>`;
    tp.hidden = false;
    await sayItem(tr.kind, tr.i, it);
    balloonsIn($("#trace"));
    await shatoor();
    await wait(1200);
    if (state.mode !== "trace") return;
    trCv.classList.add("fading");
    await wait(700);
    $("#tracePic").hidden = true;
    tr.i += 1; trBuild();
  }
  $("#traceNext").addEventListener("click", () => { $("#tracePic").hidden = true; tr.i += 1; trBuild(); });
  document.querySelectorAll("#menu .card[data-trace]").forEach((b) => b.addEventListener("click", async () => {
    if (!audio.ctx) await audio.unlock();
    audio.wake(); pauseRecitation(); audio.halt();
    $("#tracePic").hidden = true; state.mode = "trace"; tr.kind = b.dataset.trace; tr.i = 0;
    show("trace");
    requestAnimationFrame(trBuild);
  }));
  window.addEventListener("resize", () => { if (state.mode === "trace") trBuild(); });


  $("#learnHome").addEventListener("click", () => { learnPop.hidden = true; if (window.speechSynthesis) speechSynthesis.cancel(); showMenu(); });

  /* ---------------- المؤقت والنوم ---------------- */
  let lastTick = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = now - lastTick;
    lastTick = now;
    if (state.phase !== "play" || state.parentOpen || document.hidden) return;
    state.activeMs += Math.min(dt, 2000);
    if (settings.minutes > 0 && state.activeMs >= settings.minutes * 60000) {
      // ننتظر حتى تنتهي القراءة الحالية ثم ننام
      if (state.playing && audio.src) state.phase = "sleep-pending";
      else goSleep();
    }
  }, 1000);

  function goSleep() {
    state.phase = "sleep";
    state.touches.clear();
    pauseRecitation();
    audio.halt();
    store.set(SLEEP_KEY, "1");
    show("sleep");
  }

  async function enterGame() {
    await audio.unlock();
    preloadSurah();
    state.activeMs = 0;
    state.phase = "play";
    showMenu();
  }

  async function wakeUp() {
    store.set(SLEEP_KEY, null);
    resetSurah();
    painter.clear();
    resetCars();
    await enterGame();
  }

  $("#startBtn").addEventListener("click", enterGame);

  /* ---------------- الزاوية المخفية: ضغط مطوّل ٣ ثوانٍ ---------------- */
  const corner = $("#corner");
  let holdTimer = null, ringTimer = null;
  const endHold = () => { clearTimeout(holdTimer); clearTimeout(ringTimer); corner.classList.remove("holding"); };
  corner.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (state.parentOpen) return;
    endHold();
    ringTimer = setTimeout(() => corner.classList.add("holding"), 150);
    holdTimer = setTimeout(() => { endHold(); openParent(); }, 2000);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach((t) => corner.addEventListener(t, endHold));

  /* ---------------- إعدادات الأم ---------------- */
  const parent = $("#parent");
  let surahChanged = false;

  function segButtons(container, items, isOn, onPick) {
    container.innerHTML = "";
    items.forEach((it) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = it.label;
      b.setAttribute("aria-pressed", String(isOn(it)));
      b.addEventListener("click", () => { onPick(it); renderParent(); });
      container.appendChild(b);
    });
  }

  let previewBtn = null;
  function renderPreview() {
    const list = $("#pPreview");
    list.innerHTML = "";
    surah().ayat.forEach((ay) => {
      const li = document.createElement("li");
      li.innerHTML = `<span class="sw"></span><span class="tx" lang="ar"></span><button type="button" aria-label="استماع">▶</button>`;
      li.querySelector(".sw").style.background = ay.color;
      li.querySelector(".tx").textContent = `${ay.text} ۝${toArabicDigits(ay.n)}`;
      const btn = li.querySelector("button");
      btn.addEventListener("click", async () => {
        if (!audio.ctx) await audio.unlock();
        audio.wake();
        const reset = () => list.querySelectorAll("button").forEach((b) => { b.classList.remove("playing"); b.textContent = "▶"; });
        if (previewBtn === btn) { audio.halt(); previewBtn = null; reset(); return; }
        reset();
        previewBtn = btn;
        btn.classList.add("playing"); btn.textContent = "■";
        try {
          const buf = await audio.load(audioUrl(ay));
          audio.start(buf, 0, () => { if (previewBtn === btn) { previewBtn = null; reset(); } });
        } catch (_) { previewBtn = null; reset(); }
      });
      list.appendChild(li);
    });
  }

  function renderParent() {
    segButtons($("#pTimer"), [5, 10, 15, 20, 30, 0].map((m) => ({ m, label: m ? `${toArabicDigits(m)} دقائق` : "بدون مؤقت" })),
      (it) => it.m === settings.minutes,
      (it) => { settings.minutes = it.m; saveSettings(); });

    const left = settings.minutes ? Math.max(0, settings.minutes * 60000 - state.activeMs) : 0;
    $("#pRemain").textContent = state.phase === "sleep"
      ? "انتهى وقت اللعب، السيارات نائمة."
      : settings.minutes
        ? `المتبقي تقريباً: ${toArabicDigits(Math.ceil(left / 60000))} دقيقة (يتوقف العد أثناء فتح هذه الصفحة).`
        : "بدون مؤقت.";

    $("#pRecite").checked = settings.recite;

    segButtons($("#pReps"), [2, 3, 4, 5].map((n) => ({ n, label: `${toArabicDigits(n)} مرات` })),
      (it) => it.n === settings.reps,
      (it) => { settings.reps = it.n; saveSettings(); });


    $("#pReciterBox").hidden = config.reciters.length < 2;
    segButtons($("#pReciter"), config.reciters.map((r) => ({ r, label: r.name })),
      (it) => it.r.id === reciter().id,
      (it) => { settings.reciter = it.r.id; saveSettings(); state.offset = 0; });

    segButtons($("#pSurah"), config.surahs.map((s) => ({ s, label: `${s.name} (${toArabicDigits(s.ayat.length)})` })),
      (it) => it.s.number === surah().number,
      (it) => { if (it.s.number !== surah().number) { settings.surah = it.s.number; saveSettings(); surahChanged = true; } });

    renderPreview();
    renderRecList();

    const sleeping = state.phase === "sleep";
    $("#pWake").hidden = !sleeping;
    $("#pClose").hidden = sleeping;
    $("#pRestart").hidden = sleeping || state.phase === "start";
    $("#pClear").hidden = sleeping || state.phase === "start";
    $("#pStatus").textContent = EMBED ? "✓ نسخة الملف الواحد: كل شيء داخل الملف، تعمل بدون إنترنت." : "";
  }

  function openParent() {
    pauseRecitation();
    state.touches.clear();
    state.parentOpen = true;
    surahChanged = false;
    renderParent();
    parent.hidden = false;
    parent.scrollTop = 0;
  }
  function closeParent() {
    audio.halt(); previewBtn = null;
    state.parentOpen = false;
    parent.hidden = true;
    if (surahChanged) { resetSurah(); painter.clear(); resetCars(); preloadSurah(); if (state.mode !== "menu") setMode(state.mode); }
    surahChanged = false;
    renderProgress();
  }

  $("#pRecite").addEventListener("change", (e) => { settings.recite = e.target.checked; saveSettings(); });
  $("#pClose").addEventListener("click", closeParent);
  $("#pRestart").addEventListener("click", () => { closeParent(); resetSurah(); });
  $("#pClear").addEventListener("click", () => { closeParent(); painter.clear(); });
  $("#pWake").addEventListener("click", async () => { closeParent(); await wakeUp(); });

  /* ---------------- منع الإيماءات غير المرغوبة ---------------- */
  const insideParent = (t) => t instanceof Element && t.closest("#parent, #learn, #menu");
  ["gesturestart", "gesturechange", "gestureend"].forEach((t) =>
    document.addEventListener(t, (e) => e.preventDefault(), { passive: false }));
  document.addEventListener("touchmove", (e) => { if (!insideParent(e.target)) e.preventDefault(); }, { passive: false });
  document.addEventListener("touchstart", (e) => { if (e.touches.length > 1 && !insideParent(e.target)) e.preventDefault(); }, { passive: false });
  document.addEventListener("dblclick", (e) => e.preventDefault());
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("selectstart", (e) => { if (!insideParent(e.target)) e.preventDefault(); });
  document.addEventListener("visibilitychange", () => {
    lastTick = performance.now();
    if (document.hidden) { state.touches.clear(); pauseRecitation(); } else audio.wake();
  });

  /* ---------------- التشغيل ---------------- */
  const boot = (c) => {
    config = c;
    if (!config.surahs.some((s) => s.number === settings.surah)) settings.surah = c.defaultSurah;
    if (!config.reciters.some((r) => r.id === settings.reciter)) settings.reciter = c.defaultReciter;
    renderProgress();
    resetCars();
    if (store.get(SLEEP_KEY) === "1") goSleep();
  };
  if (EMBED) { LEARN = EMBED.learn; boot(EMBED.config); }
  else {
    fetch("data/learn.json").then((r) => r.json()).then((l) => (LEARN = l));
    fetch("data/surahs.json").then((r) => r.json()).then(boot);
  }

  if (!EMBED && "serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
