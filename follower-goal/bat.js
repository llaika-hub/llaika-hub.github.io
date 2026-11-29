/* Chauves-souris partagées (objectif, alertes, écrans)
 * HIPBat.make(cls, largeur)      → chauve-souris de face (en vol ou posée; ailes animables .wl / .wr)
 * HIPBat.makeHanging(hauteur)    → chauve-souris suspendue la tête en bas, enroulée dans ses ailes
 * HIPBat.animateHanging(el)      → balancement, clignements, étirements d'ailes de temps en temps
 */
(() => {
  "use strict";

  /* ---------- Dégradés et styles (ajoutés une seule fois) ---------- */
  const defs = document.createElement("div");
  defs.innerHTML =
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      '<linearGradient id="hbWing" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#6d36aa"/><stop offset=".55" stop-color="#3a1763"/><stop offset="1" stop-color="#1a0930"/></linearGradient>' +
      '<linearGradient id="hbBody" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#8248bf"/><stop offset="1" stop-color="#2a1045"/></linearGradient>' +
      '<linearGradient id="hbWrap" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="#2a0f47"/><stop offset=".45" stop-color="#5b2b92"/><stop offset="1" stop-color="#22093b"/></linearGradient>' +
      '<radialGradient id="hbEye"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#ffa8de"/><stop offset="1" stop-color="#e0559f"/></radialGradient>' +
    "</defs></svg>";
  document.body.appendChild(defs.firstChild);

  const css = document.createElement("style");
  css.textContent = `
    .bat .bone { fill: none; stroke: #a777dd; stroke-opacity: .55; stroke-width: .9; stroke-linecap: round; }
    .bat .rim  { stroke: #c38df2; stroke-opacity: .4; stroke-width: .8; stroke-linejoin: round; }
    .bat.hang { transform-origin: 50% 0; animation: hbSway 6s ease-in-out infinite; }
    @keyframes hbSway { 0%, 100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
    .bat.hang .ow { transform-box: view-box; transform: scale(0, .4); opacity: 0;
      transition: transform .9s cubic-bezier(.3,.8,.3,1), opacity .4s ease; }
    .bat.hang .owl { transform-origin: 19px 97px; }
    .bat.hang .owr { transform-origin: 41px 97px; }
    .bat.hang.stretch .ow { transform: scale(1, 1); opacity: 1; }
    .bat.hang .wrap { transition: transform .9s cubic-bezier(.3,.8,.3,1); transform-box: view-box; transform-origin: 30px 20px; }
    .bat.hang.stretch .wrap { transform: scaleX(.82); }
    .bat .eye { transform-box: fill-box; transform-origin: center; }
    .bat.blink .eye { animation: hbBlink .22s ease-in-out; }
    @keyframes hbBlink { 50% { transform: scaleY(.1); } }
  `;
  document.head.appendChild(css);

  /* ---------- Chauve-souris de face (viewBox 120×70, pieds vers y=59) ---------- */
  const LW = "M54,33 C47,27 37,21 26,17 C18,15 9,17 3,22 C8,26 10,31 8,37 C13,37 17,40 18,45 C23,43 28,45 31,49 C36,46 44,46 47,51 C50,47 53,46 55,47 Z";
  const LB = "M54,33 L40,24 L26,17 M26,17 L3,22 M26,17 L8,37 M26,17 L18,45 M26,17 L31,49";
  const mirror = (d) => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (m, x, y) => `${+(120 - x).toFixed(2)},${y}`);
  const FLY =
    '<svg viewBox="0 0 120 70" width="100%" height="100%" overflow="visible">' +
      `<g class="wing wl"><path class="rim" d="${LW}" fill="url(#hbWing)" fill-opacity=".95"/><path class="bone" d="${LB}"/>` +
        '<path d="M26,17 L23,12" stroke="#c38df2" stroke-width="1.2" stroke-linecap="round"/></g>' +
      `<g class="wing wr"><path class="rim" d="${mirror(LW)}" fill="url(#hbWing)" fill-opacity=".95"/><path class="bone" d="${mirror(LB)}"/>` +
        '<path d="M94,17 L97,12" stroke="#c38df2" stroke-width="1.2" stroke-linecap="round"/></g>' +
      '<path class="rim" d="M54.5,25 L51.5,12.5 Q55.5,16 58.5,21.5 Z M65.5,25 L68.5,12.5 Q64.5,16 61.5,21.5 Z" fill="url(#hbBody)"/>' +
      '<path d="M54.9,22.6 L53.4,15.6 Q55.7,18 57.3,21.3 Z M65.1,22.6 L66.6,15.6 Q64.3,18 62.7,21.3 Z" fill="#e0559f" opacity=".55"/>' +
      '<ellipse class="rim" cx="60" cy="42" rx="8.5" ry="12" fill="url(#hbBody)"/>' +
      '<ellipse cx="60" cy="44" rx="4.5" ry="7" fill="#a978de" opacity=".22"/>' +
      '<path d="M57,36 l-1,2 M60,35.5 l0,2.2 M63,36 l1,2 M56.5,41 l-1,2 M63.5,41 l1,2" stroke="#b58ae6" stroke-opacity=".35" stroke-width=".7" stroke-linecap="round"/>' +
      '<circle class="rim" cx="60" cy="28" r="7.5" fill="url(#hbBody)"/>' +
      '<ellipse cx="60" cy="31.6" rx="2" ry="1.3" fill="#3a1763"/>' +
      '<path d="M58.6,33.3 L59.1,35.3 L59.6,33.4 Z M60.4,33.4 L60.9,35.3 L61.4,33.3 Z" fill="#fff" opacity=".9"/>' +
      '<circle cx="57" cy="27.3" r="3" fill="#ff7fd0" opacity=".3"/><circle cx="63" cy="27.3" r="3" fill="#ff7fd0" opacity=".3"/>' +
      '<circle class="eye" cx="57" cy="27.3" r="1.6" fill="url(#hbEye)"/><circle class="eye" cx="63" cy="27.3" r="1.6" fill="url(#hbEye)"/>' +
      '<path d="M56.5,53 L55,58.5 M63.5,53 L65,58.5" stroke="#7a35bd" stroke-width="1.8" stroke-linecap="round"/>' +
    "</svg>";

  /* ---------- Chauve-souris suspendue (viewBox 60×140, accrochée en haut au centre) ---------- */
  const OWL = "M19,97 C10,88 0,72 -10,48 C-4,54 -2,59 -3,66 C3,66 5,71 4,78 C9,78 11,83 10,89 C14,89 17,93 19,97 Z";
  const OWLB = "M19,97 L6,72 L-10,48 M6,72 L-3,66 M6,72 L4,78 M6,72 L10,89";
  const mirrorH = (d) => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (m, x, y) => `${+(60 - x).toFixed(2)},${y}`);
  const HANG =
    '<svg viewBox="0 0 60 140" width="100%" height="100%" overflow="visible">' +
      '<path d="M26.5,1 Q25.5,7 28.6,10.5 M33.5,1 Q34.5,7 31.4,10.5" fill="none" stroke="#b58ae6" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M28.6,10 L29,18 M31.4,10 L31,18" stroke="#6d36aa" stroke-width="2.2" stroke-linecap="round"/>' +
      `<g class="ow owl"><path class="rim" d="${OWL}" fill="url(#hbWing)"/><path class="bone" d="${OWLB}"/></g>` +
      `<g class="ow owr"><path class="rim" d="${mirrorH(OWL)}" fill="url(#hbWing)"/><path class="bone" d="${mirrorH(OWLB)}"/></g>` +
      '<g class="wrap">' +
        // aile droite (derrière)
        '<path class="rim" d="M31,15 C42,20 47,40 47,62 C47,82 44,96 39,104 L33,109 Z" fill="url(#hbWrap)"/>' +
        // aile gauche (devant), bord festonné au milieu
        '<path class="rim" d="M29,15 C18,20 13,40 13,62 C13,82 16,96 21,104 L27,109 Q31,103 32,98 Q33,92 35,88 Q34,80 35,74 Q36,66 36,60 Q35,52 37,46 Q35,38 34,32 Q32,22 29,15 Z" fill="url(#hbWrap)"/>' +
        '<path d="M28,19 C21,30 18,48 18,64 C18,80 20,92 24,100 C22,88 21,74 22,60 C23,44 25,30 28,19 Z" fill="#9b68d6" opacity=".18"/>' +
        // doigts visibles sous la membrane
        '<path class="bone" d="M29,17 C31,40 33,62 32,97 M27,20 C24,44 24,70 27,104 M33,20 C40,40 42,66 40,100"/>' +
        // avant-bras sur les côtés + pouces griffus
        '<path d="M17,30 C14,50 14,78 18,98 M43,30 C46,50 46,78 42,98" fill="none" stroke="#b58ae6" stroke-opacity=".55" stroke-width="1.5" stroke-linecap="round"/>' +
        '<path d="M18,98 L14.5,103.5 M42,98 L45.5,103.5" stroke="#d6aeff" stroke-width="1.4" stroke-linecap="round"/>' +
        // reflet rose sur le côté
        '<path d="M34,17 C43,23 47,42 47,62 C47,82 44,96 39,104" fill="none" stroke="#ff9ad8" stroke-opacity=".4" stroke-width="1.3"/>' +
      "</g>" +
      '<path class="rim" d="M23,120 L19.5,133.5 L27.5,123.5 Z M37,120 L40.5,133.5 L32.5,123.5 Z" fill="url(#hbBody)"/>' +
      '<path d="M23.2,122.5 L21.2,130.5 L26.2,124.2 Z M36.8,122.5 L38.8,130.5 L33.8,124.2 Z" fill="#e0559f" opacity=".5"/>' +
      '<ellipse class="rim" cx="30" cy="115" rx="11" ry="10" fill="url(#hbBody)"/>' +
      '<path d="M24,108 C27,106 33,106 36,108" fill="none" stroke="#b58ae6" stroke-opacity=".35" stroke-width=".8"/>' +
      '<ellipse cx="30" cy="108.8" rx="2.2" ry="1.4" fill="#3a1763"/>' +
      '<path d="M28.7,108 L29.2,106.3 L29.7,108 Z M30.3,108 L30.8,106.3 L31.3,108 Z" fill="#fff" opacity=".9"/>' +
      '<circle cx="26" cy="114" r="3.3" fill="#ff7fd0" opacity=".32"/><circle cx="34" cy="114" r="3.3" fill="#ff7fd0" opacity=".32"/>' +
      '<circle class="eye" cx="26" cy="114" r="1.8" fill="url(#hbEye)"/><circle class="eye" cx="34" cy="114" r="1.8" fill="url(#hbEye)"/>' +
    "</svg>";

  function make(cls, w) {
    const b = document.createElement("div");
    b.className = "bat " + cls;
    b.style.width = w + "px";
    b.style.height = (w * 70 / 120) + "px";
    b.innerHTML = FLY;
    return b;
  }

  function makeHanging(h) {
    const b = document.createElement("div");
    b.className = "bat hang";
    b.style.width = (h * 60 / 140) + "px";
    b.style.height = h + "px";
    b.innerHTML = HANG;
    return b;
  }

  // clignements des yeux pour toutes les chauves-souris visibles
  function blinkLoop() {
    document.querySelectorAll(".bat").forEach((b) => {
      if (Math.random() < .35) {
        b.classList.remove("blink"); void b.getBoundingClientRect(); b.classList.add("blink");
        setTimeout(() => b.classList.remove("blink"), 260);
      }
    });
    setTimeout(blinkLoop, 2500 + Math.random() * 3000);
  }
  setTimeout(blinkLoop, 2000);

  function animateHanging(el) {
    const loop = () => {
      if (!el.isConnected) return;
      el.classList.add("stretch");
      setTimeout(() => el.classList.remove("stretch"), 1800 + Math.random() * 900);
      setTimeout(loop, 11000 + Math.random() * 14000);
    };
    setTimeout(loop, 4000 + Math.random() * 5000);
  }

  window.HIPBat = { FLY, HANG, make, makeHanging, animateHanging };
})();
