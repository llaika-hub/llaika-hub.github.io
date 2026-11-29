/* Alertes gothiques HIP — follows et cadeaux
 * Invisible tant qu'il ne se passe rien. Une alerte à la fois (file d'attente).
 * Source : TikFinity (WebSocket local ws://localhost:21213, événements "follow" et "gift").
 */
(() => {
  "use strict";

  /* ================= Réglages par l'URL ================= */
  const P = new URLSearchParams(location.search);
  const int = (k, d, min = 0, max = Infinity) => {
    const v = parseFloat(P.get(k));
    return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d;
  };
  const CFG = {
    follow: P.get("follow") !== "0",
    gifts: P.get("gifts") !== "0",
    mincoins: int("mincoins", 1),
    bigcoins: int("bigcoins", 100, 1),
    duration: int("duration", 6, 2, 30),
    sound: P.get("sound") !== "0",
    volume: int("volume", 70, 0, 100) / 100,
    followtitle: P.get("followtitle") || "Nouvelle chauve-souris!",
    followtext: P.get("followtext") || "vient de rejoindre l'armée",
    gifttitle: P.get("gifttitle") || "Merci pour le cadeau!",
    bigtitle: P.get("bigtitle") || "✦ Cadeau légendaire! ✦",
    followsound: safeUrl(P.get("followsound")),
    giftsound: safeUrl(P.get("giftsound")),
    bigsound: safeUrl(P.get("bigsound")),
    avatars: P.get("avatars") !== "0",
    test: P.get("test"),
    demo: (P.get("demo") || "").toLowerCase(),               // follow | gift | big : alerte fixe pour placer la source
    tfPort: int("tfport", 21213, 1),
    debug: P.has("debug"),
    bg: P.get("bg"),
  };
  const testOn = CFG.test && CFG.test !== "0";

  function safeUrl(u) {
    if (!u) return "";
    try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : ""; }
    catch (_) { return ""; }
  }

  const $ = (id) => document.getElementById(id);
  const stage = $("stage"), elAlerts = $("alerts"), elSwarm = $("swarm"), elBadge = $("badge");

  if (CFG.bg) {
    document.body.style.background = CFG.bg === "1"
      ? "radial-gradient(ellipse at 50% 0%, #3a2350 0%, #120a1a 70%)"
      : (/^[0-9a-f]{3,8}$/i.test(CFG.bg) ? "#" + CFG.bg : CFG.bg);
  }

  /* ================= Mise à l'échelle ================= */
  function fit() {
    const s = Math.min(innerWidth / 1080, innerHeight / 400) || 1;
    stage.style.transform = `translate(${(innerWidth - 1080 * s) / 2}px, ${(innerHeight - 400 * s) / 2}px) scale(${s})`;
  }
  addEventListener("resize", fit);
  fit();

  /* ================= Sons (générés, aucun fichier requis) ================= */
  let ac = null;
  function audio() {
    try {
      if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ac = new AC(); }
      if (ac.state === "suspended") ac.resume();
      return ac;
    } catch (_) { return null; }
  }
  function bell(a, f, t, len, gain) {
    const g = a.createGain(), o = a.createOscillator(), o2 = a.createOscillator(), g2 = a.createGain();
    o.type = "sine"; o.frequency.value = f;
    o2.type = "sine"; o2.frequency.value = f * 2.76; g2.gain.value = .22;   // partiel « cloche »
    o.connect(g); o2.connect(g2).connect(g); g.connect(a.destination);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain * CFG.volume, t + .012);
    g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.start(t); o2.start(t); o.stop(t + len + .05); o2.stop(t + len + .05);
  }
  function playSound(kind) {
    if (!CFG.sound || CFG.volume <= 0) return;
    const url = kind === "follow" ? CFG.followsound : kind === "big" ? (CFG.bigsound || CFG.giftsound) : CFG.giftsound;
    if (url) {
      const el = new Audio(url); el.volume = CFG.volume;
      el.play().catch(() => {});
      return;
    }
    const a = audio(); if (!a) return;
    const t = a.currentTime + .03;
    const N = { C4: 261.63, G4: 392, C5: 523.25, Eb5: 622.25, E5: 659.25, G5: 783.99, B5: 987.77, C6: 1046.5 };
    if (kind === "follow") {
      bell(a, N.E5, t, 1.4, .22); bell(a, N.B5, t + .14, 1.6, .18);
    } else if (kind === "big") {
      bell(a, N.C4, t, 2.6, .25); bell(a, N.G4, t + .12, 2.4, .2);
      bell(a, N.C5, t + .24, 2.2, .2); bell(a, N.Eb5, t + .36, 2.2, .18); bell(a, N.G5, t + .48, 2.4, .18);
    } else {
      bell(a, N.C5, t, 1.3, .2); bell(a, N.Eb5, t + .11, 1.3, .18); bell(a, N.G5, t + .22, 1.6, .18);
    }
  }

  /* ================= Chauves-souris ================= */
  const BAT_SVG =
    '<svg viewBox="0 0 120 70" width="100%" height="100%">' +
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

  function swarm(n = 18) {
    for (let i = 0; i < n; i++) {
      const w = 46 + Math.random() * 70;
      const b = makeBat("fly", w);
      b.querySelectorAll(".wing").forEach((el) => (el.style.animationDuration = (0.14 + Math.random() * 0.1) + "s"));
      elSwarm.appendChild(b);
      const y0 = -30 + Math.random() * 380, amp = 25 + Math.random() * 45, ph = Math.random() * Math.PI * 2;
      const frames = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        frames.push({ transform: `translate(${-160 + t * 1400}px, ${y0 + Math.sin(ph + t * Math.PI * 3) * amp - t * 40}px) rotate(${Math.cos(ph + t * Math.PI * 3) * 12}deg)` });
      }
      const a = b.animate(frames, { duration: 2200 + Math.random() * 1300, delay: i * 90 + Math.random() * 350, easing: "linear", fill: "both" });
      a.onfinish = () => b.remove();
    }
  }

  /* ================= Construction d'une carte ================= */
  const FALLBACK_FOLLOW = '<div style="display:flex;align-items:center;justify-content:center">' +
    BAT_SVG.replace('width="100%" height="100%"', 'width="78%" height="78%"') + "</div>";
  const FALLBACK_GIFT = '<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#1c0b2b"/>' +
    '<path d="M50,16 L74,40 L50,84 L26,40 Z" fill="#e0559f" stroke="#ffd6ea" stroke-width="2"/>' +
    '<path d="M26,40 L74,40 M50,16 L40,40 L50,84 L60,40 Z" fill="none" stroke="#8505db" stroke-width="2"/></svg>';

  function frameSvg() {
    return '<svg class="aframe" viewBox="0 0 860 230" width="860" height="230">' +
      '<rect x="8" y="8" width="844" height="214" rx="18" fill="#14081F" fill-opacity=".82"/>' +
      '<rect x="8" y="8" width="844" height="214" rx="18" fill="none" stroke="url(#gBorder)" stroke-width="3.5" filter="url(#glow)"/>' +
      '<rect x="19" y="19" width="822" height="192" rx="12" fill="none" stroke="#8505db" stroke-opacity=".22"/>' +
      '<g filter="url(#glowSoft)">' +
        '<use href="#corner" transform="translate(8,8) scale(.8)"/>' +
        '<use href="#corner" transform="translate(852,8) scale(-.8,.8)"/>' +
        '<use href="#corner" transform="translate(8,222) scale(.8,-.8)"/>' +
        '<use href="#corner" transform="translate(852,222) scale(-.8,-.8)"/>' +
        '<path d="M430,-8 L442,8 L430,24 L418,8 Z" fill="#14081F" stroke="#e0559f" stroke-width="3"/>' +
        '<path d="M430,0 L436,8 L430,16 L424,8 Z" fill="#e0559f"/>' +
      "</g></svg>";
  }

  function fitText(el, max, min) {
    let s = max;
    el.style.fontSize = s + "px";
    while (el.scrollWidth > el.clientWidth && s > min) { s -= 2; el.style.fontSize = s + "px"; }
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const fontsReady = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), wait(2000)]);

  async function show(a) {
    const card = document.createElement("div");
    card.className = "alert " + a.kind + (a.big ? " big" : "");
    const body = document.createElement("div");
    body.className = "body";
    body.innerHTML = frameSvg() + '<div class="pic"></div><div class="txt"><div class="head"></div><div class="name"></div><div class="detail"></div></div>';
    card.appendChild(body);

    // image : avatar ou image du cadeau, sinon dessin de secours
    const pic = body.querySelector(".pic");
    const fallback = a.kind === "follow" ? FALLBACK_FOLLOW : FALLBACK_GIFT;
    if (a.img && (a.kind === "gift" || CFG.avatars)) {
      const img = new Image();
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      img.onerror = () => { pic.innerHTML = fallback; };
      img.src = a.img;
      pic.appendChild(img);
    } else {
      pic.innerHTML = fallback;
    }

    body.querySelector(".head").textContent = a.head;
    body.querySelector(".name").textContent = a.name;
    const det = body.querySelector(".detail");
    if (a.detailHtml) det.append(...a.detailHtml); else det.textContent = a.detail;

    // deux chauves-souris qui viennent se poser sur le cadre
    const bats = [{ x: 70, w: 92, from: [-420, -260] }, { x: 700, w: 80, from: [460, -280] }].map((p) => {
      const b = makeBat("fly", p.w);
      b.style.left = p.x + "px";
      b.style.top = (8 - p.w * 59 / 120 + 2) + "px";
      card.appendChild(b);
      b.animate([
        { transform: `translate(${p.from[0]}px, ${p.from[1]}px) rotate(-20deg)` },
        { transform: `translate(${p.from[0] * .35}px, ${p.from[1] * .15}px) rotate(10deg)`, offset: .6 },
        { transform: "translate(0, 0) rotate(0deg)" },
      ], { duration: 900, easing: "cubic-bezier(.2,.8,.3,1)" });
      setTimeout(() => { b.classList.remove("fly"); b.classList.add("perch"); }, 900);
      return { b, p };
    });

    elAlerts.appendChild(card);
    await fontsReady;   // mesurer avec la vraie police (Cinzel), sinon les longs pseudos dépassent
    fitText(body.querySelector(".name"), 56, 28);
    fitText(det, 32, 20);
    if (a.static) {
      // mode démo : affichée tout de suite et pour de bon
      card.classList.add("static");
      bats.forEach(({ b }) => { b.getAnimations().forEach((x) => x.finish()); b.classList.remove("fly"); b.classList.add("perch"); });
      return new Promise(() => {});
    }
    card.classList.add("in");
    playSound(a.big ? "big" : a.kind);
    if (a.big) setTimeout(() => swarm(), 500);
    setTimeout(() => bats.forEach(({ b }, i) => setTimeout(() => b.classList.add("flap"), i * 200)), 1300);

    // plus il y a d'alertes en attente, plus on va vite
    const dur = CFG.duration * 1000 * (queue.length >= 3 ? .55 : queue.length >= 1 ? .8 : 1);
    await wait(dur);

    // sortie : les chauves-souris s'envolent, la carte se replie
    bats.forEach(({ b, p }) => {
      b.classList.remove("perch", "flap"); b.classList.add("fly");
      b.animate([
        { transform: "translate(0,0)" },
        { transform: `translate(${p.from[0] < 0 ? -380 : 380}px, -320px) rotate(${p.from[0] < 0 ? -25 : 25}deg)` },
      ], { duration: 800, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" });
    });
    await wait(200);
    card.classList.remove("in"); card.classList.add("out");
    await wait(650);
    card.remove();
  }

  /* ================= File d'attente ================= */
  const queue = [];
  let busy = false;
  function enqueue(a) {
    if (queue.length > 40) queue.shift();
    queue.push(a);
    if (!busy) next();
  }
  async function next() {
    const a = queue.shift();
    if (!a) { busy = false; return; }
    busy = true;
    try { await show(a); } catch (e) { console.warn("[alertes]", e); }
    await wait(350);
    next();
  }

  /* ================= Événements ================= */
  const SEEN_KEY = "hipAlertsSeen";
  let seen = new Set();
  try {
    const s = JSON.parse(localStorage.getItem(SEEN_KEY) || "null");
    if (s && Date.now() - s.ts < 12 * 3600 * 1000 && !testOn) seen = new Set(s.ids);
  } catch (_) { /* rien */ }
  function saveSeen() {
    if (testOn) return;
    try { localStorage.setItem(SEEN_KEY, JSON.stringify({ ts: Date.now(), ids: Array.from(seen).slice(-3000) })); } catch (_) { /* rien */ }
  }

  function pickUrl(x) {
    if (!x) return "";
    if (typeof x === "string") return /^https?:\/\//i.test(x) ? x : "";
    if (Array.isArray(x)) { for (const v of x) { const u = pickUrl(v); if (u) return u; } return ""; }
    return pickUrl(x.url || x.urlList || x.url_list || x.urls || "");
  }

  function userOf(d) {
    const u = d.user || d;
    return {
      id: String(u.userId || u.uniqueId || d.userId || d.uniqueId || ""),
      name: String(u.nickname || u.uniqueId || d.nickname || d.uniqueId || "Quelqu'un"),
      img: pickUrl(u.profilePictureUrl || u.profilePicture || u.avatarThumb || d.profilePictureUrl),
    };
  }

  function onFollow(d) {
    if (!CFG.follow) return;
    const u = userOf(d);
    if (u.id) {
      if (seen.has(u.id)) return;   // une seule alerte par personne (unfollow / refollow)
      seen.add(u.id); saveSeen();
    }
    enqueue({ kind: "follow", head: CFG.followtitle, name: u.name, detail: CFG.followtext, img: u.img });
  }

  const streaks = new Map();
  function onGift(d) {
    if (!CFG.gifts) return;
    const gd = d.giftDetails || d.gift || {};
    const g = {
      u: userOf(d),
      giftName: String(d.giftName || gd.giftName || gd.name || "Cadeau"),
      coins: Number(d.diamondCount ?? gd.diamondCount ?? 0) || 0,
      img: pickUrl(d.giftPictureUrl || gd.giftPictureUrl || gd.giftImage || gd.image || gd.icon),
      count: Math.max(1, Number(d.repeatCount) || 1),
    };
    const type = Number(d.giftType ?? gd.giftType ?? 0);
    const end = d.repeatEnd === true || d.repeatEnd === 1 || d.repeatEnd === "1" || d.repeatEnd === "true";
    const key = g.u.id + ":" + (d.giftId || g.giftName) + ":" + (d.groupId || "");

    if (type === 1 && !end) {
      // combo en cours : on attend la fin pour ne faire qu'une alerte
      const s = streaks.get(key) || {};
      clearTimeout(s.timer);
      s.g = g;
      s.timer = setTimeout(() => { streaks.delete(key); giftAlert(s.g); }, 8000);
      streaks.set(key, s);
      return;
    }
    const s = streaks.get(key);
    if (s) { clearTimeout(s.timer); streaks.delete(key); }
    giftAlert(g);
  }

  function giftAlert(g) {
    const total = g.coins * g.count;
    if (total < CFG.mincoins) return;
    const big = total >= CFG.bigcoins;
    const strong = (t) => { const b = document.createElement("b"); b.textContent = t; return b; };
    enqueue({
      kind: "gift", big,
      head: big ? CFG.bigtitle : CFG.gifttitle,
      name: g.u.name,
      detailHtml: [
        document.createTextNode(g.giftName + " "),
        strong("×" + g.count),
        document.createTextNode("  ·  " + total + " coin" + (total > 1 ? "s" : "")),
      ],
      img: g.img,
    });
  }

  function handle(msg) {
    const ev = String(msg.event || msg.type || "").toLowerCase();
    const d = msg.data || {};
    if (ev === "follow" || (ev === "social" && /follow/i.test(String(d.displayType || d.label || "")))) onFollow(d);
    else if (ev === "gift") onGift(d);
  }

  /* ================= TikFinity ================= */
  const status = {};
  function drawBadge() {
    const parts = [];
    if (testOn) parts.push("MODE TEST");
    if (CFG.debug) for (const [k, v] of Object.entries(status)) parts.push(`${k}: ${v}`);
    elBadge.hidden = parts.length === 0;
    elBadge.textContent = parts.join("  ·  ");
  }
  function setStatus(k, v) { status[k] = v; drawBadge(); }

  function connectTikFinity() {
    let delay = 1000;
    const open = () => {
      let ws;
      try { ws = new WebSocket(`ws://localhost:${CFG.tfPort}/`); }
      catch (_) { setStatus("TikFinity", "erreur"); return setTimeout(open, 5000); }
      ws.onopen = () => { delay = 1000; setStatus("TikFinity", "connecté ✓"); };
      ws.onmessage = (e) => {
        let m;
        try { m = JSON.parse(e.data); } catch (_) { return; }
        if (CFG.debug) console.log("[TikFinity]", m);
        try { handle(m); } catch (err) { console.warn("[alertes] erreur", err); }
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

  /* ================= Mode test ================= */
  const FAKE = ["Corbeau_Nocturne", "Lilith", "Morrigane", "vampyre.qc", "Nyx", "Comtesse_Ivy",
    "Belladone", "Raven", "Sorcière_du_Nord", "Spectre", "Lune_Noire", "Ophélie", "Hécate", "Salem"];
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  function startTest() {
    let n = 0;
    const tick = () => {
      n++;
      const name = rnd(FAKE), uid = "test-" + Date.now() + "-" + n;
      const r = Math.random();
      if (r < .4) {
        handle({ event: "follow", data: { userId: uid, uniqueId: name.toLowerCase(), nickname: name } });
      } else if (r < .8) {
        // combo de roses : plusieurs messages, puis la fin du combo
        const total = 1 + Math.floor(Math.random() * 15);
        for (let i = 1; i <= total; i++) {
          setTimeout(() => handle({ event: "gift", data: {
            userId: uid, nickname: name, giftId: 5655, giftName: "Rose", diamondCount: 1,
            giftType: 1, repeatCount: i, repeatEnd: i === total } }), i * 120);
        }
      } else {
        const big = Math.random() < .5;
        handle({ event: "gift", data: {
          userId: uid, nickname: name, giftId: big ? 1 : 2, giftName: big ? "Galaxy" : "Perfume",
          diamondCount: big ? 1000 : 20, giftType: 2, repeatCount: 1, repeatEnd: true } });
      }
      setTimeout(tick, (CFG.test === "fast" ? 2500 : 5000) + Math.random() * 3000);
    };
    setTimeout(tick, 1000);
  }

  /* ================= Démarrage ================= */
  drawBadge();
  if (CFG.demo) {
    const demo = {
      follow: { kind: "follow", head: CFG.followtitle, name: "Comtesse_Ivy", detail: CFG.followtext },
      gift: { kind: "gift", head: CFG.gifttitle, name: "Morrigane", detail: "Rose ×30  ·  30 coins" },
      big: { kind: "gift", big: true, head: CFG.bigtitle, name: "Corbeau_Nocturne", detail: "Galaxy ×1  ·  1000 coins" },
    }[CFG.demo] || null;
    if (demo) { demo.static = true; enqueue(demo); }
  } else if (testOn) startTest();
  else connectTikFinity();
})();
