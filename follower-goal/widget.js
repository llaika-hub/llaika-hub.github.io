/* Objectif d'abonnés — widget TikTok LIVE Studio
 * Sources de données :
 *   - TikFinity (WebSocket local ws://localhost:21213, événement "follow")
 *   - Panneau manuel (serveur local PowerShell, http://localhost:21300)
 *   - Mode test (?test=1)
 * Aucune donnée sensible ici : tout reste sur ton PC.
 */
(() => {
  "use strict";

  /* ================= Réglages par l'URL ================= */
  const P = new URLSearchParams(location.search);
  const int = (k, d, min = 0) => {
    const v = parseInt(P.get(k), 10);
    return Number.isFinite(v) ? Math.max(min, v) : d;
  };
  const CFG = {
    title: P.get("title") ?? "Objectif d'abonnés",
    start: int("start", 0),
    goal: int("goal", 100, 1),
    step: int("step", 10),
    done: P.get("done") || "✦ Objectif atteint! ✦",
    test: P.get("test"),                                   // 1 = normal, fast = rapide
    sources: (P.get("source") || "tikfinity").toLowerCase().split(/[,\s]+/),
    tfPort: int("tfport", 21213, 1),
    ctrlPort: int("ctrlport", 21300, 1),
    names: P.get("names") !== "0",
    bats: Math.min(3, int("bats", 3)),
    debug: P.has("debug"),
    reset: P.has("reset"),
    bg: P.get("bg"),
  };
  const testOn = CFG.test && CFG.test !== "0";

  /* ================= Raccourcis DOM ================= */
  const $ = (id) => document.getElementById(id);
  const stage = $("stage"), elTitle = $("title"), elFill = $("fill"),
        elCur = $("cur"), elGoal = $("goal"), elPct = $("pct"),
        elBats = $("bats"), elSwarm = $("swarm"), elPops = $("pops"), elBadge = $("badge");

  if (CFG.bg) {
    document.body.style.background = CFG.bg === "1"
      ? "radial-gradient(ellipse at 50% 0%, #3a2350 0%, #120a1a 70%)"
      : (/^[0-9a-f]{3,8}$/i.test(CFG.bg) ? "#" + CFG.bg : CFG.bg);
  }

  /* ================= Mise à l'échelle nette ================= */
  function fit() {
    const s = Math.min(innerWidth / 1080, innerHeight / 400) || 1;
    const x = (innerWidth - 1080 * s) / 2, y = (innerHeight - 400 * s) / 2;
    stage.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
  }
  addEventListener("resize", fit);
  fit();

  /* ================= État (gardé si la source se recharge) ================= */
  const KEY = "hipFollowGoal:" + [CFG.start, CFG.goal, CFG.step, CFG.title].join("|");
  const MAX_AGE = 12 * 3600 * 1000; // 12 h : après ça, on repart des chiffres de l'URL
  let state = { count: CFG.start, goal: CFG.goal, celebrated: 0, seen: [], ts: Date.now() };

  if (!testOn && !CFG.reset) {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved && Date.now() - saved.ts < MAX_AGE) state = Object.assign(state, saved);
    } catch (_) { /* rien */ }
  }
  const seen = new Set(state.seen);

  function save() {
    if (testOn) return;
    state.ts = Date.now();
    state.seen = Array.from(seen).slice(-3000);
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) { /* rien */ }
  }

  // Si on part déjà au-dessus de l'objectif, on monte l'objectif sans fête
  if (CFG.step > 0) while (state.count >= state.goal) state.goal += CFG.step;

  /* ================= Affichage ================= */
  const NNBSP = " ";
  let shown = { count: state.count, goal: state.goal };
  let tween = null;
  let celebrating = false;

  function titleText() {
    return CFG.title
      .replace(/\{goal\}/gi, state.goal)
      .replace(/\{count\}/gi, state.count)
      .replace(/\{left\}/gi, Math.max(0, state.goal - state.count));
  }

  function fitTitle() {
    let size = 50;
    elTitle.style.fontSize = size + "px";
    while (elTitle.scrollWidth > elTitle.clientWidth && size > 24) {
      size -= 2;
      elTitle.style.fontSize = size + "px";
    }
  }

  function setTitle(text) {
    if (elTitle.textContent === text) return;
    elTitle.textContent = text;
    fitTitle();
  }

  function paintNumbers(c, g) {
    elCur.textContent = Math.round(c);
    elGoal.textContent = Math.round(g);
    const pct = g > 0 ? Math.min(100, Math.floor((c / g) * 100 + 1e-9)) : 0;
    elPct.textContent = Math.max(0, pct) + NNBSP + "%";
  }

  function render(instant) {
    const ratio = Math.max(0, Math.min(1, state.count / state.goal));
    elFill.style.width = (ratio * 100).toFixed(3) + "%";
    if (!celebrating) setTitle(titleText());

    const from = { ...shown }, to = { count: state.count, goal: state.goal };
    cancelAnimationFrame(tween);
    if (instant) { shown = to; paintNumbers(to.count, to.goal); return; }
    const t0 = performance.now(), dur = 900;
    const step = () => {
      const k = Math.max(0, Math.min(1, (performance.now() - t0) / dur)), e = 1 - Math.pow(1 - k, 3);
      shown = { count: from.count + (to.count - from.count) * e, goal: from.goal + (to.goal - from.goal) * e };
      paintNumbers(shown.count, shown.goal);
      if (k < 1) tween = requestAnimationFrame(step);
    };
    tween = requestAnimationFrame(step);
    // filet de sécurité : si le navigateur met les animations en pause, on affiche quand même la valeur finale
    clearTimeout(render._safety);
    render._safety = setTimeout(() => {
      if (shown.count !== to.count || shown.goal !== to.goal) {
        cancelAnimationFrame(tween); shown = to; paintNumbers(to.count, to.goal);
      }
    }, dur + 150);
  }

  function bump() {
    elCur.classList.remove("bump");
    void elCur.offsetWidth;
    elCur.classList.add("bump");
  }

  function pop(text, name) {
    const el = document.createElement("div");
    el.className = "pop";
    el.textContent = text;
    if (name && CFG.names) {
      const s = document.createElement("small");
      s.textContent = name.length > 22 ? name.slice(0, 21) + "…" : name;
      el.appendChild(s);
    }
    // au centre de la rangée des chiffres (espace libre entre « 145 / 155 » et le %)
    el.style.left = (540 + (Math.random() * 120 - 60)) + "px";
    el.style.top = "262px";
    elPops.appendChild(el);
    setTimeout(() => el.remove(), 2300);
  }

  /* ================= Logique ================= */
  function changed(delta, name) {
    if (delta > 0) { bump(); pop("+" + delta, name); }
    render();
    save();
    report();
    checkGoal();
  }

  function addFollow(id, name) {
    if (id) {
      if (seen.has(id)) return;   // pas de double compte (unfollow / refollow)
      seen.add(id);
    }
    state.count += 1;
    changed(1, name);
  }

  function add(n) {
    state.count = Math.max(0, state.count + n);
    changed(n);
  }

  function checkGoal() {
    if (celebrating || state.count < state.goal) return;
    if (CFG.step === 0 && state.celebrated === state.goal) return; // déjà fêté
    celebrating = true;
    state.celebrated = state.goal;
    save();
    setTimeout(() => {
      stage.classList.add("win");
      elTitle.classList.add("swap");
      setTimeout(() => { elTitle.textContent = CFG.done; fitTitle(); elTitle.classList.remove("swap"); }, 350);
      swarm();
      perched.forEach((b, i) => setTimeout(() => flap(b), i * 180));
    }, 900);
    setTimeout(() => {
      stage.classList.remove("win");
      celebrating = false;
      if (CFG.step > 0) while (state.count >= state.goal) state.goal += CFG.step;
      elTitle.classList.add("swap");
      setTimeout(() => { elTitle.classList.remove("swap"); render(); }, 350);
      save();
      report();
    }, 5200);
  }

  /* ================= Chauves-souris ================= */
  const BAT_SVG =
    '<svg viewBox="0 0 120 70" width="100%" height="100%" overflow="visible">' +
      '<g fill="url(#gBat)" stroke="#a46ae0" stroke-opacity=".55" stroke-width="1" stroke-linejoin="round">' +
        '<path class="wing wl" d="M53,34 C44,24 26,20 6,26 C10,30 12,34 12,39 C18,35 24,36 27,41 C32,37 38,38 41,44 C45,40 50,42 54,46 Z"/>' +
        '<path class="wing wr" d="M67,34 C76,24 94,20 114,26 C110,30 108,34 108,39 C102,35 96,36 93,41 C88,37 82,38 79,44 C75,40 70,42 66,46 Z"/>' +
        '<path d="M53,23 L51,11 L58,19 Z M67,23 L69,11 L62,19 Z"/>' +
        '<ellipse cx="60" cy="42" rx="9" ry="13"/>' +
        '<circle cx="60" cy="27" r="8"/>' +
      "</g>" +
      '<path d="M56,54 L54,59 M64,54 L66,59" stroke="#7a35bd" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="57" cy="26.5" r="1.5" fill="#e0559f"/><circle cx="63" cy="26.5" r="1.5" fill="#e0559f"/>' +
    "</svg>";

  function makeBat(cls, w) {
    const b = document.createElement("div");
    b.className = "bat " + cls;
    b.style.width = w + "px";
    b.style.height = (w * 70 / 120) + "px";
    b.innerHTML = BAT_SVG;
    return b;
  }

  // Positions (pieds sur le contour du haut y=84, une suspendue sous le bas y=336)
  const PERCH = [
    { x: 128, w: 132, upside: false },
    { x: 820, w: 112, upside: false },
    { x: 690, w: 96, upside: true },
  ];
  const perched = PERCH.slice(0, CFG.bats).map((p) => {
    const b = makeBat("perch", p.w);
    const h = p.w * 70 / 120, feet = p.w * 59 / 120;
    b.style.left = p.x + "px";
    if (p.upside) {
      b.style.top = (336 - (h - feet) - 1) + "px";
      b.style.transform = "rotate(180deg)";
    } else {
      b.style.top = (84 - feet + 2) + "px";
    }
    elBats.appendChild(b);
    return b;
  });

  function flap(b) {
    b.classList.remove("flap");
    void b.offsetWidth;
    b.classList.add("flap");
    setTimeout(() => b.classList.remove("flap"), 1600);
  }
  perched.forEach((b) => {
    const loop = () => { flap(b); setTimeout(loop, 5000 + Math.random() * 9000); };
    setTimeout(loop, 1500 + Math.random() * 6000);
  });

  function swarm() {
    const N = 18;
    for (let i = 0; i < N; i++) {
      const w = 46 + Math.random() * 70;
      const b = makeBat("fly", w);
      b.querySelectorAll(".wing").forEach((el) => (el.style.animationDuration = (0.14 + Math.random() * 0.1) + "s"));
      elSwarm.appendChild(b);
      const y0 = -30 + Math.random() * 380;
      const amp = 25 + Math.random() * 45, ph = Math.random() * Math.PI * 2;
      const frames = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        const x = -160 + t * 1400;
        const y = y0 + Math.sin(ph + t * Math.PI * 3) * amp - t * 40;
        const r = Math.cos(ph + t * Math.PI * 3) * 12;
        frames.push({ transform: `translate(${x}px, ${y}px) rotate(${r}deg)` });
      }
      const a = b.animate(frames, {
        duration: 2200 + Math.random() * 1300,
        delay: i * 90 + Math.random() * 350,
        easing: "linear",
        fill: "both",
      });
      a.onfinish = () => b.remove();
    }
  }

  /* ================= Source : TikFinity ================= */
  const status = {};
  function setStatus(k, v) { status[k] = v; drawBadge(); }

  function drawBadge() {
    const parts = [];
    if (testOn) parts.push("MODE TEST");
    if (CFG.debug) {
      for (const [k, v] of Object.entries(status)) parts.push(`${k}: ${v}`);
    }
    elBadge.hidden = parts.length === 0;
    elBadge.textContent = parts.join("  ·  ");
  }

  function handleTikFinity(msg) {
    const ev = String(msg.event || msg.type || "").toLowerCase();
    const d = msg.data || {};
    let isFollow = ev === "follow";
    if (!isFollow && ev === "social") isFollow = /follow/i.test(String(d.displayType || d.label || ""));
    if (!isFollow) return;
    const u = d.user || d;
    const id = String(u.userId || u.uniqueId || d.userId || d.uniqueId || "");
    addFollow(id ? "tt:" + id : "", u.nickname || u.uniqueId || d.nickname || d.uniqueId || "");
  }

  function connectTikFinity() {
    let delay = 1000;
    const open = () => {
      let ws;
      try { ws = new WebSocket(`ws://localhost:${CFG.tfPort}/`); }
      catch (_) { setStatus("TikFinity", "erreur"); return setTimeout(open, 5000); }
      ws.onopen = () => { delay = 1000; setStatus("TikFinity", "connecté ✓"); };
      ws.onmessage = (e) => {
        let msg;
        try { msg = JSON.parse(e.data); } catch (_) { return; /* message ignoré */ }
        if (CFG.debug) console.log("[TikFinity]", msg);
        try { handleTikFinity(msg); } catch (err) { console.warn("[widget] erreur", err); }
      };
      ws.onclose = () => {
        setStatus("TikFinity", "déconnecté");
        setTimeout(open, delay);
        delay = Math.min(delay * 2, 10000);
      };
    };
    setStatus("TikFinity", "connexion…");
    open();
  }

  /* ================= Source : panneau manuel ================= */
  const CTRL = `http://localhost:${CFG.ctrlPort}`;
  let ctrlSince = null, ctrlBoot = null, ctrlOk = false;

  function applyCmd(c) {
    switch (c.type) {
      case "add": add(Number(c.n) || 0); break;
      case "set":
        if (Number.isFinite(+c.value)) {
          const v = Math.max(0, Math.round(+c.value)), d = v - state.count;
          state.count = v;
          changed(d > 0 ? d : 0);
        }
        break;
      case "goal":
        if (+c.value > 0) { state.goal = Math.round(+c.value); state.celebrated = 0; render(); save(); report(); checkGoal(); }
        break;
      case "celebrate": if (!celebrating) forceCelebrate(); break;
      case "reset":
        state.count = CFG.start; state.goal = CFG.goal; state.celebrated = 0; seen.clear();
        if (CFG.step > 0) while (state.count >= state.goal) state.goal += CFG.step;
        render(); save(); report();
        break;
    }
  }

  function forceCelebrate() {
    celebrating = true;
    stage.classList.add("win");
    elTitle.textContent = CFG.done; fitTitle();
    swarm();
    perched.forEach((b, i) => setTimeout(() => flap(b), i * 180));
    setTimeout(() => { stage.classList.remove("win"); celebrating = false; render(); }, 4300);
  }

  async function pollCtrl() {
    try {
      const r = await fetch(`${CTRL}/state?since=${ctrlSince ?? -1}`, { cache: "no-store" });
      const j = await r.json();
      if (ctrlBoot !== null && j.boot !== ctrlBoot) ctrlSince = 0;   // serveur redémarré
      if (ctrlSince === null) ctrlSince = j.last;                    // premier contact : on ignore l'historique
      else {
        (j.commands || []).forEach((c) => { if (c.id > ctrlSince) applyCmd(c); });
        ctrlSince = j.last;
      }
      ctrlBoot = j.boot;
      if (!ctrlOk) { ctrlOk = true; setStatus("Panneau", "connecté ✓"); report(); }
      else if (Date.now() - lastReport > 10000) report();   // signe de vie pour le panneau
      setTimeout(pollCtrl, 700);
    } catch (_) {
      if (ctrlOk || !status.Panneau) setStatus("Panneau", "déconnecté");
      ctrlOk = false;
      setTimeout(pollCtrl, 3000);
    }
  }

  let lastReport = 0;
  function report() {
    if (!ctrlOk) return;
    lastReport = Date.now();
    fetch(`${CTRL}/report`, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ count: state.count, goal: state.goal, title: titleText(), step: CFG.step }),
    }).catch(() => {});
  }

  /* ================= Mode test ================= */
  const FAKE = ["Corbeau_Nocturne", "Lilith", "Morrigane", "vampyre.qc", "Nyx", "Comtesse_Ivy",
    "Belladone", "Raven", "Sorcière_du_Nord", "Spectre", "Lune_Noire", "Ophélie", "Hécate", "Salem"];
  function startTest() {
    const fast = CFG.test === "fast";
    let n = 0;
    const tick = () => {
      n++;
      addFollow("test:" + Date.now() + ":" + n, FAKE[Math.floor(Math.random() * FAKE.length)]);
      setTimeout(tick, fast ? 500 + Math.random() * 700 : 1500 + Math.random() * 2500);
    };
    setTimeout(tick, 1500);
  }

  /* ================= Démarrage ================= */
  const go = () => {
    render(true);
    if (testOn) startTest();
    else {
      if (CFG.sources.includes("tikfinity")) connectTikFinity();
      if (CFG.sources.includes("manual") || CFG.sources.includes("manuel")) pollCtrl();
    }
    drawBadge();
  };
  // attendre les polices pour bien mesurer le titre (max 1,5 s)
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]).then(() => { go(); fitTitle(); });
})();
