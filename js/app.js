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
    start(buf, offset, onEnd) {
      this.halt();
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.ctx.destination);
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

  const screens = { start: $("#start"), menu: $("#menu"), learn: $("#learn"), game: $("#game"), sleep: $("#sleep") };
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
    state.gapTimer = setTimeout(() => { if (state.touches.size) resumeRecitation(); }, 500);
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

  const HOUSE1 = { walls: "M110 430 H330 V610 H110 Z", roof: "M90 440 L220 320 L350 440 Z" };
  const HOUSE2 = { walls: "M860 450 H1080 V610 H860 Z", roof: "M840 460 L900 370 H1040 L1100 460 Z" };
  const CROWN = "M515 450 A50 50 0 0 1 548 371 A60 60 0 1 1 662 371 A50 50 0 0 1 695 450 Q690 470 655 470 H555 Q520 470 515 450 Z";
  const SUN = "M1080 60 A50 50 0 1 1 1079.9 60 Z";

  // الأجزاء القابلة للتلوين، وكل جزء يتبع "شيء" يتفاعل عند لمسه
  const PARTS = [
    { obj: "sun", d: SUN },
    { obj: "house1", d: HOUSE1.walls }, { obj: "house1", d: HOUSE1.roof },
    { obj: "house2", d: HOUSE2.walls }, { obj: "house2", d: HOUSE2.roof },
    { obj: "tree", d: CROWN },
    ...VEHICLES.map((v) => ({ obj: v.id, car: true, d: v.body, m: [CAR_S, 0, 0, CAR_S, v.tx, CAR_Y] })),
  ];

  const houseDetails = (h, win, door) => `
    <path d="${h.walls}" fill="none" class="line"/><path d="${h.roof}" fill="none" class="line"/>
    ${win.map(([x, y]) => `<rect class="win" x="${x}" y="${y}" width="52" height="46" rx="6" stroke="#2D3142" stroke-width="5"/>
      <path d="M${x + 26} ${y} V${y + 46} M${x} ${y + 23} H${x + 52}" stroke="#2D3142" stroke-width="3"/>`).join("")}
    <rect class="door" x="${door[0]}" y="${door[1]}" width="50" height="${610 - door[1]}" rx="8" fill="#B07A4F" class="line" style="stroke-width:5"/>
    <circle cx="${door[0] + 38}" cy="${door[1] + 45}" r="4" fill="#2D3142"/>`;

  const SCENERY = `
    <defs><linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDF0FF"/><stop offset="1" stop-color="#F3F9FF"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#skyG)"/>
    <ellipse cx="300" cy="640" rx="520" ry="140" fill="#D7EFD0"/><ellipse cx="950" cy="650" rx="560" ry="150" fill="#CFEBC6"/>
    <rect y="600" width="${W}" height="${H - 600}" fill="#DDF2D6"/>
    <rect x="590" y="470" width="30" height="150" rx="8" fill="#B07A4F"/>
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
    <g id="o-house2" class="obj house">${houseDetails(HOUSE2, [[880, 490], [1006, 490]], [945, 530])}</g>
    <g id="o-tree" class="obj tree"><path d="${CROWN}" fill="none" class="line"/></g>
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
  const DONE = 0.7; // نسبة التلوين المطلوبة (الشبابيك والعجلات تغطي جزءاً من الجسم)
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

  function checkComplete() {
    if (state.phase !== "play" || moving || state.mode !== "cars") return;
    const v = carFor(state.idx);
    // ما نقطع الآية: السيارة تمشي بس بعد ما تخلص القراءة، وبعد التكرار المطلوب
    if (audio.src || state.offset > 0 || state.rep < settings.reps) return;
    if (coverage(v.id) >= DONE) parkCar(v);
  }

  async function parkCar(v) {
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

  async function roundFinished() {
    // كل آيات السورة خلصت وكل السيارات دخلت البيوت: احتفال هادئ ثم نبدأ من جديد
    balloons();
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
    if (state.touches.size === 0) { pauseRecitation(); afterLift(); } // رفع آخر إصبع يوقف الصوت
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
  const boards = { puzzle: $("#board-puzzle"), shapes: $("#board-shapes"), paint: $("#board-paint") };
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

  /* --- ١) ركّب السيارة: الجسم والعجلتين في أماكنها --- */
  function buildPuzzle() {
    const svg = boards.puzzle.querySelector("svg");
    const v = carFor(state.idx), color = currentAyah().color;
    const S = 1.25, TX = 350, TY = 250;
    const at = (x, y) => [TX + x * S, TY + y * S];
    // أماكن البداية (مبعثرة تحت)
    const start = { body: [-230, 330], w0: [430, 230], w1: [330, 260] };
    svg.innerHTML = `${ROOM}${CAR_DEFS}
      <g transform="translate(${TX} ${TY}) scale(${S})" class="ghost">
        <path d="${v.body}"/>${v.wheels.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="37"/>`).join("")}</g>
      <g id="pz-car"></g>`;
    const car = svg.querySelector("#pz-car");
    const mk = (key, inner) => {
      const outer = document.createElementNS(NS, "g");
      const off = start[key];
      outer.innerHTML = `<g transform="translate(${off[0]} ${off[1]})"><g transform="translate(${TX} ${TY}) scale(${S})">${inner}</g></g>`;
      outer.classList.add("piece");
      car.appendChild(outer);
      return { outer, off };
    };
    const parts = [
      mk("body", `<path d="${v.body}" fill="${color}"/>${v.top}`),
      ...v.wheels.map(([x, y], i) => mk("w" + i, `<g transform="translate(${x} ${y})"><g class="spin">${WHEEL}</g></g>`)),
    ];
    let placed = 0;
    parts.forEach(({ outer, off }) => {
      draggable(svg, outer, {
        raise: false, // العجلات تبقى فوق الجسم
        onDrop: (p) => {
          const dx = p.x + off[0], dy = p.y + off[1];
          if (Math.hypot(dx, dy) > 140) return null;
          placed += 1;
          if (placed === parts.length) setTimeout(finish, 500);
          return { x: -off[0], y: -off[1] };
        },
      });
    });
    async function finish() {
      car.classList.add("driving");
      await car.animate([{ transform: "translateX(0)" }, { transform: "translateX(-1100px)" }],
        { duration: 2600, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
      await nextAyah();
      if (state.mode === "puzzle") buildPuzzle();
    }
    void at;
  }

  /* --- ٢) صندوق الأشكال: كل شكل في فتحته --- */
  function buildShapes() {
    const svg = boards.shapes.querySelector("svg");
    const kinds = shuffle(["circle", "square", "triangle", "star"]).slice(0, 3);
    const holes = shuffle(kinds);
    const colors = shuffle(config.palette).slice(0, 3);
    const HX = [330, 600, 870], HY = 700, PY = 360;
    const PX = shuffle([300, 600, 900]);
    svg.innerHTML = `${ROOM}
      <rect x="150" y="560" width="900" height="280" rx="40" fill="#C98B5B" stroke="#2D3142" stroke-width="6"/>
      <rect x="150" y="560" width="900" height="60" rx="30" fill="#DDA273" stroke="#2D3142" stroke-width="6"/>
      ${holes.map((k, i) => `<path d="${SHAPE[k]}" transform="translate(${HX[i]} ${HY}) scale(.8)" fill="#4A3426" stroke="#2D3142" stroke-width="5"/>`).join("")}
      <g id="sh-pieces"></g>`;
    const box = svg.querySelector("#sh-pieces");
    let done = 0;
    kinds.forEach((k, i) => {
      const g = document.createElementNS(NS, "g");
      g.classList.add("piece");
      g.innerHTML = `<path d="${SHAPE[k]}" transform="translate(${PX[i]} ${PY}) scale(.74)" fill="${colors[i]}" stroke="#2D3142" stroke-width="7" stroke-linejoin="round"/>
        <path d="${SHAPE[k]}" transform="translate(${PX[i] - 8} ${PY - 10}) scale(.45)" fill="#fff" opacity=".22"/>`;
      box.appendChild(g);
      draggable(svg, g, {
        onDrop: (p) => {
          const x = PX[i] + p.x, y = PY + p.y;
          const h = holes.findIndex((_, j) => Math.hypot(HX[j] - x, HY - y) < 130);
          if (h < 0 || holes[h] !== k) return null; // فتحة غلط: يرجع مكانه
          done += 1;
          if (done === kinds.length) setTimeout(finish, 700);
          return { x: HX[h] - PX[i], y: HY - PY };
        },
      });
    });
    async function finish() {
      box.animate([{ transform: "scale(1)" }, { transform: "scale(1.04)" }, { transform: "scale(1)" }], { duration: 600 });
      await wait(900);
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
  $("#ic-puzzle").innerHTML = `${CAR_DEFS}<g transform="translate(4 4) scale(.4)"><path d="${VEHICLES[1].body}" fill="#3E8EF7"/>${VEHICLES[1].top}</g>
    <g transform="translate(150 105) scale(.55)">${WHEEL}</g><g transform="translate(60 112) scale(.55)">${WHEEL}</g>`;
  $("#ic-shapes").innerHTML = `<rect x="20" y="76" width="160" height="56" rx="14" fill="#C98B5B" stroke="#2D3142" stroke-width="4"/>
    <path d="${SHAPE.circle}" transform="translate(55 104) scale(.2)" fill="#4A3426"/><path d="${SHAPE.square}" transform="translate(100 104) scale(.2)" fill="#4A3426"/><path d="${SHAPE.triangle}" transform="translate(145 106) scale(.2)" fill="#4A3426"/>
    <path d="${SHAPE.circle}" transform="translate(55 40) scale(.3)" fill="#E5484D" stroke="#2D3142" stroke-width="10"/>
    <path d="${SHAPE.square}" transform="translate(100 36) scale(.3)" fill="#3E8EF7" stroke="#2D3142" stroke-width="10"/>
    <path d="${SHAPE.triangle}" transform="translate(147 42) scale(.3)" fill="#F5C518" stroke="#2D3142" stroke-width="10"/>`;
  $("#ic-paint").innerHTML = `<path d="${SHAPE.star}" transform="translate(60 70) scale(.55)" fill="#3FB68B" stroke="#2D3142" stroke-width="7"/>
    <path d="${SHAPE.heart}" transform="translate(145 74) scale(.5)" fill="#fff" stroke="#2D3142" stroke-width="7"/>
    <path d="M128 64 Q150 70 170 62" stroke="#EE7AB0" stroke-width="16" stroke-linecap="round" fill="none"/>`;

  /* ================= التعلّم: ألوان، حيوانات، حروف، أرقام =================
     الاسم يُنطق بصوت الآيباد العربي المدمج (يعمل بدون إنترنت). */
  const LEARN = {
    colors: { title: "الألوان", items: [
      ["أحمر", "#E5484D"], ["أزرق", "#3E8EF7"], ["أصفر", "#F5C518"], ["أسود", "#22252C"], ["أخضر", "#3FB68B"],
      ["أبيض", "#FFFFFF"], ["برتقالي", "#F08C3A"], ["بنفسجي", "#9B6BDF"], ["وردي", "#EE7AB0"], ["بني", "#9A6B45"]] },
    animals: { title: "الحيوانات", items: [
      ["جمل", "🐪"], ["صقر", "🦅"], ["حصان", "🐴"], ["خروف", "🐑"], ["ماعز", "🐐"], ["غزال", "🦌"],
      ["ضب", "🦎"], ["ذيب", "🐺"], ["ثعلب", "🦊"], ["أسد", "🦁"], ["زرافة", "🦒"], ["قطة", "🐱"],
      ["كلب", "🐶"], ["حمامة", "🕊️"], ["دجاجة", "🐔"], ["ديك", "🐓"], ["أرنب", "🐰"], ["بقرة", "🐄"]] },
    letters: { title: "الحروف", items: [
      ["أ", "ألِف", "أسد", "🦁"], ["ب", "باء", "بطة", "🦆"], ["ت", "تاء", "تفاحة", "🍎"], ["ث", "ثاء", "ثعلب", "🦊"],
      ["ج", "جيم", "جمل", "🐪"], ["ح", "حاء", "حصان", "🐴"], ["خ", "خاء", "خروف", "🐑"], ["د", "دال", "دجاجة", "🐔"],
      ["ذ", "ذال", "ذيب", "🐺"], ["ر", "راء", "رمّانة", "🍑"], ["ز", "زاي", "زرافة", "🦒"], ["س", "سين", "سمكة", "🐟"],
      ["ش", "شين", "شمس", "☀️"], ["ص", "صاد", "صقر", "🦅"], ["ض", "ضاد", "ضفدع", "🐸"], ["ط", "طاء", "طائرة", "✈️"],
      ["ظ", "ظاء", "ظرف", "✉️"], ["ع", "عين", "عنب", "🍇"], ["غ", "غين", "غيمة", "☁️"], ["ف", "فاء", "فيل", "🐘"],
      ["ق", "قاف", "قطة", "🐱"], ["ك", "كاف", "كلب", "🐶"], ["ل", "لام", "ليمون", "🍋"], ["م", "ميم", "موز", "🍌"],
      ["ن", "نون", "نحلة", "🐝"], ["هـ", "هاء", "هدية", "🎁"], ["و", "واو", "وردة", "🌹"], ["ي", "ياء", "يد", "✋"]] },
    sky: { title: "السماء والطبيعة", items: [
      ["شمس", "☀️"], ["قمر", "🌙"], ["نجمة", "⭐"], ["نجوم", "✨"], ["غيمة", "☁️"], ["مطر", "🌧️"],
      ["قوس قزح", "🌈"], ["برق", "⚡"], ["نخلة", "🌴"], ["شجرة", "🌳"], ["وردة", "🌸"], ["بحر", "🌊"],
      ["جبل", "⛰️"], ["صحراء", "🏜️"], ["ثلج", "❄️"], ["الأرض", "🌍"]] },
    numbers: { title: "الأرقام", items: [
      [1, "واحد", "⭐"], [2, "اثنان", "🍎"], [3, "ثلاثة", "🚗"], [4, "أربعة", "🐟"], [5, "خمسة", "🌹"],
      [6, "ستة", "🎈"], [7, "سبعة", "🐥"], [8, "ثمانية", "🍓"], [9, "تسعة", "⚽"], [10, "عشرة", "🌟"]] },
  };

  const speech = (() => {
    let voice = null;
    const pick = () => {
      const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
      voice = vs.find((v) => /^ar[-_]SA/i.test(v.lang)) || vs.find((v) => /^ar/i.test(v.lang)) || null;
    };
    if (window.speechSynthesis) { pick(); speechSynthesis.addEventListener?.("voiceschanged", pick); }
    return (text) => {
      if (!window.speechSynthesis) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ar-SA"; if (voice) u.voice = voice;
      u.rate = 0.8; u.pitch = 1.1;
      speechSynthesis.speak(u);
    };
  })();

  const learnPop = $("#learnPop");
  let popTimer = null;
  function pop(bigHtml, word, say) {
    learnPop.querySelector(".pop-big").innerHTML = bigHtml;
    learnPop.querySelector(".pop-word").textContent = word;
    learnPop.hidden = false;
    const card = learnPop.querySelector(".pop-card");
    card.style.animation = "none"; void card.offsetWidth; card.style.animation = "";
    speech(say);
    clearTimeout(popTimer);
    popTimer = setTimeout(() => (learnPop.hidden = true), 2600);
  }
  learnPop.addEventListener("click", () => { learnPop.hidden = true; });

  function showLearn(kind) {
    pauseRecitation(); audio.halt(); state.touches.clear();
    state.mode = "learn-" + kind;
    const L = LEARN[kind];
    $("#learnTitle").textContent = L.title;
    const grid = $("#learnGrid");
    grid.innerHTML = "";
    L.items.forEach((it) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "tile";
      let big, word, say;
      if (kind === "colors") {
        const [name, c] = it;
        b.innerHTML = `<span class="sw" style="background:${c}"></span><span class="nm">${name}</span>`;
        big = `<div class="sw" style="background:${c}"></div>`; word = name; say = name;
      } else if (kind === "animals" || kind === "sky") {
        const [name, e] = it;
        b.innerHTML = `<span class="big">${e}</span><span class="nm">${name}</span>`;
        big = e; word = name; say = name;
      } else if (kind === "letters") {
        const [ch, name, w, e] = it;
        b.innerHTML = `<span class="lt">${ch}</span><span class="ex">${e}</span>`;
        big = `${ch} <span style="font-family:system-ui">${e}</span>`; word = `${name} — ${w}`; say = `${name}، ${w}`;
      } else {
        const [n, name, e] = it;
        b.innerHTML = `<span class="lt">${toArabicDigits(n)}</span><span class="nm">${n}</span>`;
        big = `${toArabicDigits(n)}<div class="count">${e.repeat(n)}</div>`; word = name; say = name;
      }
      b.addEventListener("click", () => pop(big, word, say));
      grid.appendChild(b);
    });
    show("learn");
    $("#learn").scrollTop = 0;
  }
  document.querySelectorAll("#menu .card[data-learn]").forEach((b) => b.addEventListener("click", () => showLearn(b.dataset.learn)));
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
    const box = $("#sleepCars");
    box.innerHTML = "";
    surah().ayat.slice(0, 4).forEach((a, i) => box.appendChild(makeCar(a.color, "sleeping", VEHICLES[i % VEHICLES.length])));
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
  const insideParent = (t) => t instanceof Element && t.closest("#parent, #learn");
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
  if (EMBED) boot(EMBED.config);
  else fetch("data/surahs.json").then((r) => r.json()).then(boot);

  if (!EMBED && "serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
