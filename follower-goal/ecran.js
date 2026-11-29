/* Écrans gothiques : « Le live commence bientôt », « Je reviens », « Fin du live »
 * Arche double en néon, lune et nuages animés. Portrait (1080×1920) ou paysage (1920×1080), automatique.
 */
(() => {
  "use strict";

  /* ================= Réglages par l'URL ================= */
  const P = new URLSearchParams(location.search);
  const TYPES = { debut: "debut", start: "debut", pause: "pause", brb: "pause", fin: "fin", end: "fin" };
  const type = TYPES[(P.get("type") || "pause").toLowerCase()] || "pause";
  const DEFAULTS = {
    debut: { title: "Le live commence bientôt", subtitle: "Installe-toi, l'armée se rassemble…", done: "Ça commence!", minutes: 5 },
    pause: { title: "Je reviens", subtitle: "Reste dans le coin, j'arrive dans un instant", done: "J'arrive!", minutes: 0 },
    fin:   { title: "Fin du live", subtitle: "Merci d'avoir été là ce soir!", done: "", minutes: 0 },
  }[type];
  const num = (k, d) => { const v = parseFloat(P.get(k)); return Number.isFinite(v) ? v : d; };
  const CFG = {
    title: P.get("title") ?? DEFAULTS.title,
    subtitle: P.get("subtitle") ?? DEFAULTS.subtitle,
    done: P.get("done") ?? DEFAULTS.done,
    minutes: Math.max(0, num("minutes", DEFAULTS.minutes)),
    heure: P.get("heure") || "",
    info: P.getAll("info").flatMap((s) => s.split("|")).map((s) => s.trim()).filter(Boolean),
    goal: P.get("goal") !== "0",
    bats: Math.max(0, Math.min(12, num("bats", 6))),
    // ecran-portrait.html / ecran-paysage.html fixent le format; ecran.html le devine selon la taille de la source
    format: (P.get("format") || window.ECRAN_FORMAT || "").toLowerCase(),
    transparent: P.get("transparent") === "1",
  };

  const $ = (id) => document.getElementById(id);
  const stage = $("stage");
  const NS = "http://www.w3.org/2000/svg";
  if (CFG.transparent) document.body.classList.add("transparent");

  /* ================= Format ================= */
  let W, H, PORT, G;   // G = géométrie de l'arche
  function layoutFormat() {
    PORT = CFG.format === "portrait" ? true
      : (CFG.format === "paysage" || CFG.format === "landscape") ? false
      : innerHeight > innerWidth;
    // Format de base (l'arche et le texte sont pensés pour lui)...
    const BW = PORT ? 1080 : 1920, BH = PORT ? 1920 : 1080;
    // ...puis on allonge la scène dans un sens pour qu'elle remplisse TOUT l'écran, peu importe ses proportions.
    S = Math.min(innerWidth / BW, innerHeight / BH) || 1;
    W = Math.max(BW, Math.round(innerWidth / S));
    H = Math.max(BH, Math.round(innerHeight / S));
    const ox = (W - BW) / 2, oy = (H - BH) / 2;   // l'arche reste centrée
    stage.className = PORT ? "port" : "land";
    stage.style.width = W + "px";
    stage.style.height = H + "px";
    G = PORT
      ? { x0: 150, x1: 930, rK: .95, apex: 340, yb: 1650, d: 34, moonR: 92, content: { x: 215, y: 590, w: 650, h: 990 } }
      : { x0: 360, x1: 1560, rK: .7, apex: 150, yb: 1046, d: 32, moonR: 72, content: { x: 590, y: 370, w: 740, h: 640 } };
    G.x0 += ox; G.x1 += ox; G.apex += oy; G.yb += oy;
    G.content.x += ox; G.content.y += oy;
    G.oy = oy;
    const w = G.x1 - G.x0;
    G.cx = (G.x0 + G.x1) / 2;
    G.r = w * G.rK;
    G.off = G.r - w / 2;
    G.h = Math.sqrt(G.r * G.r - G.off * G.off);
    G.ys = G.apex + G.h;
  }
  let S = 1;
  function fit() {
    stage.style.transform = `scale(${S})`;
  }

  /* ================= Nuages (bruit fractal généré une fois, puis déplacé) ================= */
  function cloudLayer(el, opt) {
    const LW = Math.round(W * 1.6), LH = H, id = el.id;
    el.style.setProperty("--dx", -(LW - W) + "px");
    const stops = opt.mask.map(([o, a]) => `<stop offset="${o}" stop-color="#fff" stop-opacity="${a}"/>`).join("");
    el.innerHTML =
      `<svg width="${LW}" height="${LH}" viewBox="0 0 ${LW} ${LH}">` +
        `<defs>` +
          `<filter id="${id}F" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
            `<feTurbulence type="fractalNoise" baseFrequency="${opt.freq}" numOctaves="5" seed="${Math.floor(Math.random() * 999)}"/>` +
            `<feColorMatrix type="matrix" values="0 0 0 0 ${opt.rgb[0]}  0 0 0 0 ${opt.rgb[1]}  0 0 0 0 ${opt.rgb[2]}  ${opt.a} 0 0 0 ${opt.b}"/>` +
            `<feGaussianBlur stdDeviation="${opt.blur}"/>` +   // bords doux, effet fumée
          `</filter>` +
          `<linearGradient id="${id}G" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient>` +
          `<mask id="${id}M" maskUnits="userSpaceOnUse" x="0" y="0" width="${LW}" height="${LH}">` +
            `<rect width="${LW}" height="${LH}" fill="url(#${id}G)"/></mask>` +
        `</defs>` +
        `<rect width="${LW}" height="${LH}" filter="url(#${id}F)" mask="url(#${id}M)"/>` +
      `</svg>`;
  }

  /* ================= Lune ================= */
  function buildMoon() {
    const R = G.moonR, mx = G.cx, my = G.apex - R * .62;
    const m = $("moon");
    m.setAttribute("width", R * 2); m.setAttribute("height", R * 2);
    m.setAttribute("viewBox", `0 0 ${R * 2} ${R * 2}`);
    Object.assign(m.style, { left: (mx - R) + "px", top: (my - R) + "px" });
    m.innerHTML =
      `<defs>` +
        `<radialGradient id="mG" cx=".42" cy=".38" r=".7">` +
          `<stop offset="0" stop-color="#fffaff"/><stop offset=".55" stop-color="#ebe2ef"/>` +
          `<stop offset=".85" stop-color="#cbbdd6"/><stop offset="1" stop-color="#a796b5"/></radialGradient>` +
        `<filter id="mT" x="0" y="0" width="100%" height="100%">` +
          `<feTurbulence type="fractalNoise" baseFrequency="${(3.6 / R).toFixed(4)}" numOctaves="4" seed="11"/>` +
          `<feColorMatrix type="matrix" values="0 0 0 0 .42  0 0 0 0 .37  0 0 0 0 .48  -2.2 0 0 0 1.25"/></filter>` +
        `<clipPath id="mC"><circle cx="${R}" cy="${R}" r="${R}"/></clipPath>` +
      `</defs>` +
      `<circle cx="${R}" cy="${R}" r="${R}" fill="url(#mG)"/>` +
      `<rect width="${R * 2}" height="${R * 2}" filter="url(#mT)" clip-path="url(#mC)" opacity=".38"/>`;
    const halo = $("moonHalo"), glow = $("moonGlow");
    const hs = R * 3.4, gs = R * 7;
    Object.assign(halo.style, { width: hs + "px", height: hs + "px", left: (mx - hs / 2) + "px", top: (my - hs / 2) + "px" });
    Object.assign(glow.style, { width: gs + "px", height: gs + "px", left: (mx - gs / 2) + "px", top: (my - gs / 2) + "px" });
  }

  /* ================= Arche néon ================= */
  function archD(x0, x1, yb, r) {
    return `M${x0},${yb} L${x0},${G.ys} A${r},${r} 0 0 1 ${G.cx},${G.ys - Math.sqrt(r * r - G.off * G.off)} ` +
           `A${r},${r} 0 0 1 ${x1},${G.ys} L${x1},${yb} Z`;
  }
  let archAnims = [];
  function buildArch() {
    const a = $("arch");
    a.setAttribute("width", W); a.setAttribute("height", H);
    a.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const outer = archD(G.x0, G.x1, G.yb, G.r);
    const inner = archD(G.x0 + G.d, G.x1 - G.d, G.yb - G.d, G.r - G.d);
    const layers = (d, k) =>
      `<path class="glow" d="${d}" stroke="url(#nG)" stroke-width="${18 * k}" filter="url(#nbL)"/>` +
      `<path class="lay" d="${d}" stroke="url(#nG)" stroke-width="${7 * k}" filter="url(#nbM)"/>` +
      `<path class="lay" d="${d}" stroke="url(#nG)" stroke-width="${3.4 * k}"/>` +
      `<path class="lay" d="${d}" stroke="url(#nC)" stroke-width="${1.4 * k}" opacity=".9"/>`;
    a.innerHTML =
      `<defs>` +
        `<linearGradient id="nG" gradientUnits="userSpaceOnUse" x1="${G.x0}" y1="0" x2="${G.x1}" y2="0">` +
          `<stop offset="0" stop-color="#9a3cff"/><stop offset=".5" stop-color="#cf6cf2"/><stop offset="1" stop-color="#ff8fd6"/></linearGradient>` +
        `<linearGradient id="nC" gradientUnits="userSpaceOnUse" x1="${G.x0}" y1="0" x2="${G.x1}" y2="0">` +
          `<stop offset="0" stop-color="#e6ccff"/><stop offset="1" stop-color="#ffe6f6"/></linearGradient>` +
        `<linearGradient id="nF" x1="0" y1="0" x2="0" y2="1">` +
          `<stop offset="0" stop-color="#06020a" stop-opacity=".45"/><stop offset="1" stop-color="#06020a" stop-opacity=".7"/></linearGradient>` +
        `<filter id="nbL" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="16"/></filter>` +
        `<filter id="nbM" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>` +
        `<filter id="nbS" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.5"/></filter>` +
      `</defs>` +
      (CFG.transparent ? "" : `<path class="fill" d="${outer}" fill="url(#nF)" opacity="0"/>`) +
      `<g class="outer" fill="none" stroke-linejoin="round">${layers(outer, 1)}</g>` +
      `<g class="inner" fill="none" stroke-linejoin="round">${layers(inner, .85)}</g>` +
      `<path class="energy" d="${outer}" fill="none" stroke="#fff3fb" stroke-width="5" stroke-linecap="round" filter="url(#nbS)" opacity="0"/>` +
      `<path class="energy" d="${inner}" fill="none" stroke="#fff3fb" stroke-width="4" stroke-linecap="round" filter="url(#nbS)" opacity="0"/>`;

    archAnims.forEach((x) => x.cancel());
    archAnims = [];
    // l'arche se dessine à l'ouverture
    a.querySelectorAll(".outer path, .inner path").forEach((p) => {
      const L = p.getTotalLength();
      const isInner = p.parentNode.classList.contains("inner");
      p.style.strokeDasharray = L;
      const an = p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }],
        { duration: 2600, delay: isInner ? 450 : 0, easing: "cubic-bezier(.45,.05,.25,1)", fill: "both" });
      an.onfinish = () => { p.style.strokeDasharray = "none"; an.cancel(); };
      archAnims.push(an);
    });
    const fillEl = a.querySelector(".fill");
    if (fillEl) archAnims.push(fillEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 2000, delay: 600, fill: "forwards" }));
    // un éclat de lumière qui fait le tour de l'arche
    a.querySelectorAll(".energy").forEach((p, i) => {
      const L = p.getTotalLength(), seg = PORT ? 140 : 160;
      p.style.strokeDasharray = `${seg} ${L}`;
      archAnims.push(p.animate([{ opacity: 0 }, { opacity: .95 }], { duration: 800, delay: 3000 + i * 400, fill: "forwards" }));
      archAnims.push(p.animate(
        [{ strokeDashoffset: i ? 0 : -(seg + L) }, { strokeDashoffset: i ? -(seg + L) : 0 }],
        { duration: i ? 9000 : 7000, delay: 3000, iterations: Infinity }));
    });
  }
  function flickerLoop() {
    const groups = $("arch").querySelectorAll(".outer, .inner");
    const g = groups[Math.floor(Math.random() * groups.length)];
    if (g) { g.classList.remove("flick"); void g.getBoundingClientRect(); g.classList.add("flick"); setTimeout(() => g.classList.remove("flick"), 800); }
    setTimeout(flickerLoop, 9000 + Math.random() * 12000);
  }

  /* ================= Braises ================= */
  function buildEmbers() {
    const box = $("embers");
    box.innerHTML = "";
    for (let i = 0; i < 24; i++) {
      const e = document.createElement("span");
      e.className = "ember";
      const s = 2.5 + Math.random() * 5;
      e.style.width = e.style.height = s + "px";
      e.style.left = (Math.random() * 100) + "%";
      e.style.setProperty("--dx", ((Math.random() - .5) * 160) + "px");
      e.style.setProperty("--dy", (-(H * (.35 + Math.random() * .5))) + "px");
      e.style.animationDuration = (10 + Math.random() * 10) + "s";
      e.style.animationDelay = (-Math.random() * 20) + "s";
      box.appendChild(e);
    }
  }

  /* ================= Chauves-souris ================= */
  const BAT_SVG = HIPBat.FLY;      // dessin dans bat.js
  const makeBat = HIPBat.make;
  function flight() {
    if (CFG.bats <= 0) return;
    const n = 1 + Math.floor(Math.random() * Math.min(4, CFG.bats));
    const ltr = Math.random() < .5;
    const band = PORT ? [60, 700 + G.oy * 2] : [30, 420 + G.oy * 2];
    for (let i = 0; i < n; i++) {
      const w = 46 + Math.random() * 56;
      const b = makeBat("fly", w);
      b.querySelectorAll(".wing").forEach((el) => (el.style.animationDuration = (.16 + Math.random() * .1) + "s"));
      $("flyers").appendChild(b);
      const y0 = band[0] + Math.random() * (band[1] - band[0]);
      const amp = 20 + Math.random() * 40, ph = Math.random() * 6.28;
      const frames = [];
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        const x = ltr ? -160 + t * (W + 320) : W + 160 - t * (W + 320);
        frames.push({ transform: `translate(${x}px, ${y0 + Math.sin(ph + t * 9) * amp - t * 60}px) rotate(${Math.cos(ph + t * 9) * 10}deg)` });
      }
      const an = b.animate(frames, { duration: 6500 + Math.random() * 3500, delay: i * 350 + Math.random() * 400, fill: "both" });
      an.onfinish = () => b.remove();
    }
  }
  function flightLoop() { flight(); setTimeout(flightLoop, 7000 + Math.random() * 9000); }

  // une chauve-souris suspendue à la pointe de l'arche intérieure
  let perched = [];
  function buildPerch() {
    const box = $("perch");
    box.innerHTML = "";
    perched = [];
    if (CFG.bats < 1) return;
    const ri = G.r - G.d;
    const apexInner = G.ys - Math.sqrt(ri * ri - G.off * G.off);
    const h = PORT ? 190 : 150, w = h * 60 / 140;
    const b = HIPBat.makeHanging(h);
    Object.assign(b.style, { left: (G.cx - w / 2) + "px", top: (apexInner - 3) + "px" });
    box.appendChild(b);
    HIPBat.animateHanging(b);
  }
  function flapLoop() {
    perched.forEach((b, i) => setTimeout(() => {
      b.classList.remove("flap"); void b.offsetWidth; b.classList.add("flap");
      setTimeout(() => b.classList.remove("flap"), 1600);
    }, i * 800 + Math.random() * 2500));
    setTimeout(flapLoop, 6000 + Math.random() * 7000);
  }

  /* ================= Contenu ================= */
  function placeContent() {
    const c = $("content"), b = G.content;
    Object.assign(c.style, { left: b.x + "px", top: b.y + "px", width: b.w + "px", height: b.h + "px" });
  }
  function fitContent() {
    const c = $("content"), t = $("title");
    let s = PORT ? 92 : 84;
    t.style.fontSize = s + "px";
    while ((c.scrollHeight > c.clientHeight + 2 || t.scrollWidth > t.clientWidth + 2) && s > 48) {
      s -= 4; t.style.fontSize = s + "px";
    }
  }

  /* ================= Compte à rebours ================= */
  let target = 0;
  function startCountdown() {
    const el = $("countdown");
    if (CFG.heure && /^\d{1,2}[:h]\d{2}$/i.test(CFG.heure)) {
      const [hh, mm] = CFG.heure.toLowerCase().split(/[:h]/).map(Number);
      const t = new Date(); t.setHours(hh, mm, 0, 0);
      target = t.getTime();
    } else if (CFG.minutes > 0) {
      target = Date.now() + CFG.minutes * 60000;
    } else { el.hidden = true; return; }
    el.hidden = false;
  }
  function tick() {
    const el = $("countdown");
    if (el.hidden || !target) return;
    const left = Math.max(0, Math.ceil((target - Date.now()) / 1000));
    if (left > 0) {
      const h = Math.floor(left / 3600), m = Math.floor((left % 3600) / 60), s = left % 60;
      el.textContent = (h ? h + ":" + String(m).padStart(2, "0") : String(m).padStart(2, "0")) + ":" + String(s).padStart(2, "0");
      el.classList.remove("done");
    } else if (CFG.done) {
      if (el.textContent !== CFG.done) { el.textContent = CFG.done; el.classList.add("done"); fitContent(); }
    } else { el.hidden = true; }
  }
  // source cachée puis réaffichée : on repart le compte à rebours (mode « minutes »)
  let lastFrame = performance.now();
  function watchFrames(now) {
    if (now - lastFrame > 5000 && !CFG.heure) startCountdown();
    lastFrame = now;
    requestAnimationFrame(watchFrames);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !CFG.heure) startCountdown(); });

  /* ================= Objectif (lu depuis le widget d'objectif) ================= */
  function readGoal() {
    let best = null;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith("hipFollowGoal:")) continue;
        const v = JSON.parse(localStorage.getItem(k) || "null");
        if (!v || Date.now() - v.ts > 12 * 3600 * 1000) continue;
        if (!best || v.ts > best.v.ts) best = { k, v };
      }
    } catch (_) { return null; }
    if (!best) return null;
    const parts = best.k.slice("hipFollowGoal:".length).split("|");
    const start = +parts[0], tpl = parts.slice(3).join("|");
    const { count, goal } = best.v;
    return { start, count, goal,
      title: tpl.replace(/\{goal\}/gi, goal).replace(/\{count\}/gi, count).replace(/\{left\}/gi, Math.max(0, goal - count)) };
  }
  let lastGoalSig = "";
  function drawGoal() {
    const g = CFG.goal ? readGoal() : null;
    const sig = g ? `${g.count}/${g.goal}/${g.title}` : "";
    if (sig === lastGoalSig) return;
    lastGoalSig = sig;
    const box = $("goalbox"), stat = $("stat");
    if (!g) { box.hidden = true; stat.hidden = true; fitContent(); return; }
    box.hidden = false;
    $("gtitle").textContent = g.title;
    $("gfill").style.width = Math.min(100, (g.count / g.goal) * 100).toFixed(2) + "%";
    $("gcount").textContent = `${g.count} / ${g.goal}`;
    $("gpct").textContent = Math.min(100, Math.floor((g.count / g.goal) * 100)) + " %";
    const gained = g.count - g.start;
    if (type === "fin" && gained > 0) {
      stat.hidden = false;
      stat.textContent = `+${gained} nouvelle${gained > 1 ? "s" : ""} chauve${gained > 1 ? "s" : ""}-souris ce soir`;
    } else stat.hidden = true;
    fitContent();
  }

  /* ================= Messages qui tournent ================= */
  function infoLoop() {
    const el = $("info");
    if (!CFG.info.length) { el.hidden = true; return; }
    el.hidden = false;
    let i = 0;
    el.textContent = CFG.info[0];
    if (CFG.info.length < 2) return;
    setInterval(() => {
      el.classList.add("fade");
      setTimeout(() => { i = (i + 1) % CFG.info.length; el.textContent = CFG.info[i]; el.classList.remove("fade"); }, 650);
    }, 6000);
  }

  /* ================= Démarrage ================= */
  function build() {
    layoutFormat();
    fit();
    if (!CFG.transparent) {
      cloudLayer($("cloudsBack"), {
        freq: PORT ? "0.0026 0.0042" : "0.0021 0.0040", rgb: [.27, .09, .33], a: 1.7, b: -.6, blur: 6,
        mask: [[0, .95], [.28, .9], [.5, .2], [.72, .3], [1, .85]],
      });
      cloudLayer($("cloudsFront"), {
        freq: PORT ? "0.0032 0.0055" : "0.0026 0.0050", rgb: [.6, .36, .7], a: 1.9, b: -1.0, blur: 10,
        mask: [[0, .85], [.18, .95], [.36, .12], [.62, 0], [.85, .15], [1, .4]],
      });
    }
    buildMoon();
    buildArch();
    buildEmbers();
    buildPerch();
    placeContent();
    $("title").textContent = CFG.title;
    $("subtitle").textContent = CFG.subtitle;
    $("subtitle").hidden = !CFG.subtitle;
    lastGoalSig = "x";
    drawGoal();
    fitContent();
  }
  // la source change de taille : on refait le décor aux nouvelles proportions
  let resizeT;
  addEventListener("resize", () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(build, 250);
  });

  build();
  startCountdown();
  tick();
  setInterval(tick, 250);
  setInterval(drawGoal, 3000);
  addEventListener("storage", (e) => { if (e.key && e.key.startsWith("hipFollowGoal:")) drawGoal(); });
  infoLoop();
  fitContent();
  requestAnimationFrame(watchFrames);
  setTimeout(flightLoop, 3500);
  setTimeout(flapLoop, 3500);
  setTimeout(flickerLoop, 6000);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitContent);
})();
