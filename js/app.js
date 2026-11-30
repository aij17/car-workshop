/* ورشة السيارات — تلوين حر بالإصبع + تلاوة تشتغل أثناء اللمس فقط.
   كل آية تتكرر (٣ مرات افتراضياً) ثم التي بعدها، وبعد آخر آية تعود السورة من أولها.
   بدون مكتبات وبدون أي طلبات شبكة أثناء اللعب. */
(() => {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const toArabicDigits = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
  const EMBED = window.CAR_WORKSHOP_EMBED || null; // موجود فقط في نسخة الملف الواحد

  /* ---------------- رسم السيارة ---------------- */
  const BODY = "M62 112 H124 C136 66 160 52 196 52 H262 C298 52 320 72 338 112 H346 C362 112 374 126 374 144 V168 C374 182 364 192 350 192 H52 C38 192 28 182 28 168 V146 C28 126 42 112 62 112 Z";
  const WHEEL = `<circle r="35" fill="#2D3142"/><circle r="17" fill="#E3E6EB"/>
    <circle cx="0" cy="-9" r="3.5" fill="#2D3142"/><circle cx="8" cy="5" r="3.5" fill="#2D3142"/><circle cx="-8" cy="5" r="3.5" fill="#2D3142"/>`;
  // كل ما فوق طبقة الألوان: الخطوط والشبابيك والعجلات والعين
  const DETAILS = `
  <path d="${BODY}" fill="none" class="line"/>
  <path d="M146 110 C155 82 170 70 196 70 H222 V110 Z" fill="#D6ECFA" class="line" style="stroke-width:5"/>
  <path d="M236 70 H260 C288 70 304 88 316 110 H236 Z" fill="#D6ECFA" class="line" style="stroke-width:5"/>
  <path d="M160 100 C166 86 174 80 186 79" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
  <path d="M229 118 V182" fill="none" class="line" style="stroke-width:4;opacity:.3"/>
  <rect x="244" y="132" width="24" height="7" rx="3.5" fill="#2D3142" opacity=".45"/>
  <rect x="358" y="128" width="12" height="24" rx="6" fill="#FF9F68"/>
  <g class="eye-open">
    <circle cx="60" cy="140" r="18" fill="#fff" class="line" style="stroke-width:5"/>
    <circle cx="55" cy="142" r="9" fill="#2D3142"/><circle cx="52" cy="139" r="3" fill="#fff"/>
  </g>
  <path class="eye-closed line" fill="none" d="M43 141 Q60 156 77 141" style="stroke-width:5"/>
  <path d="M40 172 Q53 181 66 172" fill="none" class="line" style="stroke-width:4"/>
  <g transform="translate(108 192)"><g class="spin">${WHEEL}</g></g>
  <g transform="translate(296 192)"><g class="spin">${WHEEL}</g></g>`;
  const SHADOW = `<ellipse cx="200" cy="230" rx="172" ry="12" fill="rgba(45,49,66,.12)"/>`;

  // سيارة كاملة بلون واحد (للبداية والنوم)
  const carSVG = () => `<svg class="car" viewBox="0 0 400 250" aria-hidden="true">${SHADOW}<path class="paint" d="${BODY}"/>${DETAILS}</svg>`;
  function makeCar(color, extraClass = "") {
    const d = document.createElement("div");
    if (extraClass) d.className = extraClass;
    d.style.setProperty("--car", color);
    d.innerHTML = carSVG();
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
    parentOpen: false,
    activeMs: 0,
    touches: new Map(), // pointerId -> آخر نقطة
    // موضع التلاوة
    idx: 0, rep: 0, offset: 0,
    playing: false,
    gapTimer: null,
  };

  const screens = { start: $("#start"), game: $("#game"), sleep: $("#sleep") };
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
      if (i <= state.idx && state.phase === "play" && (i < state.idx || state.rep > 0 || state.playing || state.offset > 0)) {
        d.style.background = ay.color; d.style.borderColor = ay.color; d.classList.add("on");
      }
      dotsEl.appendChild(d);
    });
    repsEl.innerHTML = "";
    for (let i = 0; i < settings.reps; i++) {
      const r = document.createElement("i");
      if (i < state.rep || (i === state.rep && (state.playing || state.offset > 0))) r.style.background = currentAyah().color;
      repsEl.appendChild(r);
    }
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
    if (state.playing || state.phase !== "play" || state.parentOpen) return;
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
    state.rep += 1;
    const s = surah();
    if (state.rep >= settings.reps) {
      state.rep = 0;
      state.idx += 1;
      if (state.idx >= s.ayat.length) { state.idx = 0; surahFinished(); }
    }
    state.playing = false;
    if (state.phase === "sleep-pending") { goSleep(); return; }
    showAyah(); renderProgress();
    // استراحة قصيرة بين القراءات ثم المتابعة إذا الإصبع ما زال على الشاشة
    state.gapTimer = setTimeout(() => { if (state.touches.size) resumeRecitation(); }, 500);
  }

  function surahFinished() {
    // السورة اكتملت: نمسح الألوان بهدوء ونعيد السورة من أولها
    balloons();
    setTimeout(() => { painter.fadeClear(); parked.clear(); }, 3500);
  }

  function resetSurah() {
    pauseRecitation();
    audio.halt();
    state.idx = 0; state.rep = 0; state.offset = 0;
    ayahEl.classList.remove("show");
    renderProgress();
  }

  /* ---------------- المشهد: سيارات وبيوت وشجرة وشمس — كلها قابلة للتلوين ---------------- */
  const W = 1200, H = 900;
  const wheel = (x, y) => `<g transform="translate(${x} ${y})"><g class="spin">${WHEEL}</g></g>`;
  const eye = (x, y) => `<g class="blink" style="transform-origin:${x}px ${y}px">
      <circle cx="${x}" cy="${y}" r="18" fill="#fff" class="line" style="stroke-width:5"/>
      <circle cx="${x - 5}" cy="${y + 2}" r="9" fill="#2D3142"/><circle cx="${x - 8}" cy="${y - 1}" r="3" fill="#fff"/></g>`;
  const smile = (x, y) => `<path d="M${x} ${y} Q${x + 13} ${y + 9} ${x + 26} ${y}" fill="none" class="line" style="stroke-width:4"/>`;
  const GLASS = `fill="#D6ECFA" class="line" style="stroke-width:5"`;

  // مسارات المركبات بإحداثيات محلية 400×250 (المقدمة على اليسار)
  const VAN = "M36 120 L70 52 Q76 40 92 40 H340 Q370 40 370 70 V176 Q370 192 354 192 H52 Q36 192 36 176 Z";
  const BUG = "M70 192 Q30 192 30 160 Q30 120 80 112 Q110 50 200 50 Q290 50 320 112 Q370 120 370 160 Q370 192 330 192 Z";
  const VEHICLES = [
    { id: "sedan", body: BODY, tx: 10, details: DETAILS.replace(/<g class="eye-open">[\s\S]*?<\/g>/, eye(60, 140)) },
    { id: "van", body: VAN, tx: 410, details: `
        <path d="${VAN}" fill="none" class="line"/>
        <path d="M82 110 L106 60 H150 V110 Z" ${GLASS}/>
        <rect x="166" y="60" width="72" height="50" rx="8" ${GLASS}/>
        <rect x="254" y="60" width="86" height="50" rx="8" ${GLASS}/>
        <path d="M244 120 V182" fill="none" class="line" style="stroke-width:4;opacity:.3"/>
        <rect x="358" y="130" width="10" height="24" rx="5" fill="#FF9F68"/>
        ${eye(66, 146)} ${smile(46, 174)} ${wheel(105, 192)} ${wheel(300, 192)}` },
    { id: "bug", body: BUG, tx: 810, details: `
        <path d="${BUG}" fill="none" class="line"/>
        <path d="M124 110 Q144 70 200 68 Q256 70 276 110 Z" ${GLASS}/>
        <path d="M200 70 V110" fill="none" class="line" style="stroke-width:5"/>
        <rect x="350" y="134" width="12" height="20" rx="6" fill="#FF9F68"/>
        ${eye(70, 146)} ${smile(48, 174)} ${wheel(110, 192)} ${wheel(290, 192)}` },
  ];
  const CAR_Y = 575, CAR_S = 0.95;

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
    ...VEHICLES.map((v) => ({ obj: v.id, d: v.body, m: [CAR_S, 0, 0, CAR_S, v.tx, CAR_Y] })),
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
      <svg class="layer overlay car" viewBox="0 0 ${W} ${H}" aria-hidden="true">${OVERLAY}</svg>`;
    const canvas = host.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const hit = document.createElement("canvas").getContext("2d");

    // مسار واحد يجمع كل الأجزاء: الألوان لا تخرج عنها
    const clip = new Path2D();
    PARTS.forEach((p) => {
      const path = new Path2D(p.d);
      p.path = new Path2D();
      p.path.addPath(path, p.m ? new DOMMatrix(p.m) : new DOMMatrix());
      clip.addPath(p.path);
    });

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
      ctx.clip(clip);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    }
    const toScene = (ev) => {
      const r = host.getBoundingClientRect();
      return { x: ((ev.clientX - r.left) / r.width) * W, y: ((ev.clientY - r.top) / r.height) * H };
    };
    function stroke(from, to, color) {
      ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 40;
      ctx.beginPath();
      if (from) { ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke(); }
      else { ctx.arc(to.x, to.y, 20, 0, Math.PI * 2); ctx.fill(); }
    }
    const objectAt = (p) => { const part = PARTS.find((q) => hit.isPointInPath(q.path, p.x, p.y)); return part && part.obj; };
    function clear() { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.restore(); }
    function fadeClear() {
      canvas.classList.add("fading");
      setTimeout(() => { clear(); canvas.classList.remove("fading"); }, 1500);
    }
    window.addEventListener("resize", resize);
    requestAnimationFrame(resize);
    return { resize, toScene, stroke, clear, fadeClear, objectAt, canvas, ctx, hit, scale: () => scale };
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
    const box = $("#scene");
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

  /* ---------------- السيارة الملوّنة تدخل البيت الملوّن ---------------- */
  const DONE = 0.7; // نسبة التلوين المطلوبة (الشبابيك والعجلات تغطي جزءاً من الجسم)
  const DOORS = { house1: 220, house2: 970 };
  const away = new Set(); // سيارات تتحرك الآن
  const parked = new Set(); // سيارات زارت البيت ورجعت ملوّنة
  // نقاط عيّنة داخل كل شيء لقياس نسبة التلوين
  const samples = {};
  PARTS.forEach((p) => {
    const list = samples[p.obj] || (samples[p.obj] = []);
    for (let x = 0; x < W; x += 10) for (let y = 0; y < H; y += 10)
      if (painter.hit.isPointInPath(p.path, x, y)) list.push([x, y]);
  });
  function coverage(obj) {
    const c = painter.canvas, sc = painter.scale();
    const data = painter.ctx.getImageData(0, 0, c.width, c.height).data;
    const pts = samples[obj];
    let on = 0;
    for (const [x, y] of pts) if (data[(Math.floor(y * sc) * c.width + Math.floor(x * sc)) * 4 + 3] > 0) on++;
    return on / pts.length;
  }
  function erasePart(id) {
    const ctx = painter.ctx, part = PARTS.find((p) => p.obj === id);
    ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fill(part.path); ctx.lineWidth = 8; ctx.stroke(part.path); ctx.restore();
  }
  function checkComplete() {
    if (state.phase !== "play") return;
    const houses = ["house1", "house2"].filter((h) => coverage(h) >= DONE);
    if (!houses.length) return;
    VEHICLES.forEach((v) => {
      if (away.has(v.id) || parked.has(v.id) || coverage(v.id) < DONE) return;
      const cx = v.tx + 200 * CAR_S;
      const house = houses.reduce((a, b) => (Math.abs(DOORS[a] - cx) <= Math.abs(DOORS[b] - cx) ? a : b));
      parkCar(v, house);
    });
  }
  const sceneEls = (id) => [...document.querySelectorAll(`#scene [data-obj="${id}"]`), document.getElementById("o-" + id)];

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

  async function parkCar(v, house) {
    away.add(v.id);
    const sprite = carSprite(v, true);
    sceneEls(v.id).forEach((el) => (el.style.visibility = "hidden"));
    const cx = v.tx + 200 * CAR_S;
    const dx = ((DOORS[house] - cx) / W) * 100;
    const dy = ((700 - 585) / H) * 100;
    const houseEl = document.getElementById("o-" + house);
    const drive = Math.max(1200, Math.abs(dx) * 60);
    await sprite.animate([{ transform: "translate(0,0)" }, { transform: `translate(${dx}%,0)` }],
      { duration: drive, easing: "ease-in-out", fill: "forwards" }).finished.catch(() => {});
    houseEl.classList.add("lit", "welcome"); // الباب ينفتح
    await sprite.animate([
      { transform: `translate(${dx}%,0) scale(1)`, opacity: 1 },
      { transform: `translate(${dx}%,-${dy}%) scale(.16)`, opacity: 1, offset: 0.9 },
      { transform: `translate(${dx}%,-${dy}%) scale(.12)`, opacity: 0 },
    ], { duration: 1500, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
    setTimeout(() => houseEl.classList.remove("welcome"), 700);
    await wait(1800);
    // السيارة تطلع من البيت بألوانها وترجع مكانها
    houseEl.classList.add("welcome");
    await sprite.animate([
      { transform: `translate(${dx}%,-${dy}%) scale(.12)`, opacity: 0 },
      { transform: `translate(${dx}%,-${dy}%) scale(.16)`, opacity: 1, offset: 0.1 },
      { transform: `translate(${dx}%,0) scale(1)`, opacity: 1 },
    ], { duration: 1500, easing: "ease-out", fill: "forwards" }).finished.catch(() => {});
    houseEl.classList.remove("welcome");
    await sprite.animate([{ transform: `translate(${dx}%,0)` }, { transform: "translate(0,0)" }],
      { duration: drive, easing: "ease-in-out", fill: "forwards" }).finished.catch(() => {});
    // نرجّع ألوانها للوحة الأساسية
    erasePart(v.id);
    const ctx = painter.ctx;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(sprite.querySelector("canvas"), 0, 0); ctx.restore();
    sceneEls(v.id).forEach((el) => (el.style.visibility = ""));
    sprite.remove();
    away.delete(v.id);
    parked.add(v.id); // ما تروح البيت مرة ثانية لين تبدأ السورة من جديد
  }
  setInterval(() => { if (state.touches.size) checkComplete(); }, 1500);

  /* ---------------- اللمس ---------------- */
  const game = $("#game");
  game.addEventListener("pointerdown", (ev) => {
    if (state.phase !== "play" || state.parentOpen) return;
    audio.wake();
    try { game.setPointerCapture(ev.pointerId); } catch (_) {}
    const p = painter.toScene(ev);
    state.touches.set(ev.pointerId, p);
    painter.stroke(null, p, brushColor());
    away.forEach(erasePart);
    react(painter.objectAt(p));
    resumeRecitation();
  });
  game.addEventListener("pointermove", (ev) => {
    const last = state.touches.get(ev.pointerId);
    if (!last || state.phase !== "play") return;
    const events = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [];
    let prev = last;
    for (const e of events.length ? events : [ev]) {
      const p = painter.toScene(e);
      painter.stroke(prev, p, brushColor());
      prev = p;
    }
    away.forEach(erasePart); // مكان السيارة الغائبة لا يتلوّن
    const o = painter.objectAt(prev);
    if (o && o !== last.obj) react(o);
    prev.obj = o;
    state.touches.set(ev.pointerId, prev);
  });
  const lift = (ev) => {
    if (!state.touches.delete(ev.pointerId)) return;
    if (state.touches.size === 0) { pauseRecitation(); checkComplete(); } // رفع آخر إصبع يوقف الصوت
  };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((t) => game.addEventListener(t, lift));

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
    surah().ayat.slice(0, 4).forEach((a) => box.appendChild(makeCar(a.color, "sleeping")));
    show("sleep");
  }

  async function enterGame() {
    await audio.unlock();
    preloadSurah();
    state.activeMs = 0;
    state.phase = "play";
    show("game");
    requestAnimationFrame(() => { painter.resize(); renderProgress(); });
  }

  async function wakeUp() {
    store.set(SLEEP_KEY, null);
    resetSurah();
    painter.clear();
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

    segButtons($("#pReps"), [1, 2, 3, 5].map((n) => ({ n, label: n === 1 ? "مرة واحدة" : `${toArabicDigits(n)} مرات` })),
      (it) => it.n === settings.reps,
      (it) => { settings.reps = it.n; saveSettings(); state.rep = Math.min(state.rep, it.n - 1); });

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
    if (surahChanged) { resetSurah(); painter.clear(); preloadSurah(); }
    surahChanged = false;
    renderProgress();
  }

  $("#pRecite").addEventListener("change", (e) => { settings.recite = e.target.checked; saveSettings(); });
  $("#pClose").addEventListener("click", closeParent);
  $("#pRestart").addEventListener("click", () => { closeParent(); resetSurah(); });
  $("#pClear").addEventListener("click", () => { closeParent(); painter.clear(); });
  $("#pWake").addEventListener("click", async () => { closeParent(); await wakeUp(); });

  /* ---------------- منع الإيماءات غير المرغوبة ---------------- */
  const insideParent = (t) => t instanceof Element && t.closest("#parent");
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
    if (store.get(SLEEP_KEY) === "1") goSleep();
  };
  if (EMBED) boot(EMBED.config);
  else fetch("data/surahs.json").then((r) => r.json()).then(boot);

  if (!EMBED && "serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
