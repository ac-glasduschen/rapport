/* Wassertropfen auf der Glasscheibe – über der ganzen App, passend zum Logo (Glasduschen).
   Zwei Ebenen:
   - #drops: ruhende Tropfen und Perlen. Wird nur neu gezeichnet, wenn sich dort etwas ändert.
   - #drops2: fallende und laufende Tropfen mit ihrer Spur. Läuft nur, solange sich etwas bewegt (etwa 30 Bilder/s).
   Ruhende Tropfen: klein und rund. Laufende Tropfen: schlank, unten breit, oben spitz. Fast klar wie Wasser; Licht von oben links:
   Glanzpunkt und Lichtbogen, weicher dunkler Innenrand, gebündeltes Licht unten, Schatten nur neben dem Tropfen.
   Ruhende Tropfen werden gleichmässig über den Bildschirm verteilt.
   Laufende Tropfen wandern ungleichmässig schräg nach links und rechts, bleiben kurz hängen,
   nehmen ruhende Tropfen auf (werden grösser und schneller) und ziehen einen Wasserfilm hinter sich her:
   breit, mit unregelmässigen Rändern, trocknet ungleichmässig ein und lässt kleine Perlen zurück.
   Berührungen gehen durch (pointer-events: none). Ein/aus: Einstellungen › Darstellung. */
(() => {
  const KEY = 'rapport-ac-fx';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const isOn = () => { const v = localStorage.getItem(KEY); return v == null ? !reduce.matches : v === '1'; };
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const clock = () => performance.now() / 1000;

  const mk = id => { const c = document.createElement('canvas'); c.id = id; c.className = 'dropfx'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c); return c; };
  const cS = mk('drops'), cD = mk('drops2'), xS = cS.getContext('2d'), xD = cD.getContext('2d');
  let W = 0, H = 0, K = 1, BIG = 14, BEADS = 26, MAXRUN = 3;
  function size() {
    const old = [W, H], dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    const small = Math.min(W, H) < 600;
    K = small ? .8 : 1; BIG = small ? 8 : 14; BEADS = small ? 15 : 26; MAXRUN = small ? 2 : 3;
    for (const c of [cS, cD]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.style.width = W + 'px'; c.style.height = H + 'px'; }
    xS.setTransform(dpr, 0, 0, dpr, 0, 0); xD.setTransform(dpr, 0, 0, dpr, 0, 0);
    return old;
  }
  size();

  /* ---------- Zeichnen ---------- */
  /* Umriss: Kugel unten (Mitte 0,0), nach oben ein spitzer Hals der Länge T mit halber Spitzenbreite tw */
  function shape(c, r, T, tw, keep) {
    const ty = -r - T, k2 = tw * 2 + r * .14;
    if (!keep) c.beginPath();
    c.moveTo(r, 0);
    c.arc(0, 0, r, 0, Math.PI, false);
    if (T < r * .02) { c.arc(0, 0, r, Math.PI, TAU, false); c.closePath(); return; }   // ruhender Tropfen: rund
    c.bezierCurveTo(-r, -r * .85, -k2, ty + T * .42, -tw, ty);
    c.quadraticCurveTo(0, ty - tw * 1.1, tw, ty);
    c.bezierCurveTo(k2, ty + T * .42, r, -r * .85, r, 0);
    c.closePath();
  }
  const tailLen = (r, tail) => r * (Math.min(tail * 3, .3) + tail * 1.6);
  const RIM = [[1.3, .045], [.8, .06], [.44, .09], [.18, .16]];   // weicher Innenrand: mehrfach breit gestrichen

  function drawDrop(c, x, y, r, o) {
    const tail = o.tail || 0, a = o.a == null ? 1 : o.a, sx = o.sx || 1;
    if (r < .8 || a <= .01) return;
    const T = tailLen(r, tail), tw = r * (.075 + Math.min(1, tail) * .035), top = -r - T, SL = 1 - Math.min(1, tail) * .16;   // je länger der Hals, desto schlanker
    c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(o.ang || 0); c.scale(SL * sx, 1 / sx);
    // Schatten auf dem Glas: unten rechts, nur neben dem Tropfen (innen bleibt er klar), weicher Rand
    c.save(); c.beginPath(); c.rect(-r * 3, top - r, r * 6, T + r * 5); shape(c, r, T, tw, true); c.clip('evenodd');
    c.translate(r * .16, r * .26); shape(c, r, T, tw);
    c.fillStyle = 'rgba(0,30,48,.07)'; c.fill();
    c.strokeStyle = 'rgba(0,30,48,.04)'; c.lineWidth = r * .36; c.stroke(); c.lineWidth = r * .18; c.stroke();
    c.restore();
    // Wasserkörper: fast klar, oben ein Hauch dunkler, unten heller
    shape(c, r, T, tw); c.save(); c.clip();
    let g = c.createLinearGradient(0, top, 0, r);
    g.addColorStop(0, 'rgba(8,50,76,.16)'); g.addColorStop(.5, 'rgba(30,92,124,.07)'); g.addColorStop(.8, 'rgba(230,246,252,.05)'); g.addColorStop(1, 'rgba(255,255,255,.2)');
    c.fillStyle = g; c.fillRect(-r * 1.5, top - 2, r * 3, T + r * 2 + 4);
    // Spiegelung der Umgebung (kopfüber): oben im Bauch etwas dunkler
    g = c.createRadialGradient(0, -r * .38, 0, 0, -r * .38, r * .78);
    g.addColorStop(0, 'rgba(6,40,62,.15)'); g.addColorStop(1, 'rgba(6,40,62,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, -r * .38, r * .78, r * .42, 0, 0, TAU); c.fill();
    // weicher dunkler Innenrand (Lichtbrechung), oben kräftiger als unten
    g = c.createLinearGradient(0, top, 0, r);
    g.addColorStop(0, 'rgba(0,38,60,.5)'); g.addColorStop(.45, 'rgba(0,38,60,.9)'); g.addColorStop(.7, 'rgba(0,38,60,.75)'); g.addColorStop(1, 'rgba(0,38,60,.2)');
    c.strokeStyle = g; c.lineJoin = 'round';
    for (const [w, al] of RIM) { c.globalAlpha = a * al; c.lineWidth = r * w; shape(c, r, T, tw); c.stroke(); }
    c.globalAlpha = a;
    // gebündeltes Licht unten: heller Kern und helle Sichel am unteren Rand
    g = c.createRadialGradient(0, r * .48, 0, 0, r * .48, r * .62);
    g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, r * .48, r * .66, r * .4, 0, 0, TAU); c.fill();
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,255,255,.32)'; c.lineWidth = r * .3; c.beginPath(); c.arc(0, 0, r * .76, Math.PI * .16, Math.PI * .84); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = r * .1; c.beginPath(); c.arc(0, 0, r * .83, Math.PI * .24, Math.PI * .76); c.stroke();
    c.restore();
    // feine Kante: oben links dunkel, unten rechts hell
    shape(c, r, T, tw);
    g = c.createLinearGradient(-r, top, r * .6, r);
    g.addColorStop(0, 'rgba(0,36,56,.5)'); g.addColorStop(.6, 'rgba(0,36,56,.28)'); g.addColorStop(1, 'rgba(255,255,255,.65)');
    c.lineWidth = Math.max(.6, r * .045); c.strokeStyle = g; c.stroke();
    // feiner Lichtstreifen links am Hals
    if (T > r * .5) {
      const k2 = tw * 2 + r * .14;
      c.beginPath(); c.moveTo(-r * .66, -r * .66); c.bezierCurveTo(-r * .7, -r * 1.05, -k2 * .7, top + T * .45, -tw * .4, top + tw * 2.4);
      c.lineCap = 'round'; c.lineWidth = Math.max(.6, r * .05); c.strokeStyle = 'rgba(255,255,255,.6)'; c.stroke();
    }
    c.restore();
    // Glanz – Licht kommt immer von oben links (wird nicht mitgedreht)
    c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(SL, 1);
    g = c.createRadialGradient(-r * .34, -r * .4, 0, -r * .34, -r * .4, r * .58);
    g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(-r * .34, -r * .4, r * .58, 0, TAU); c.fill();
    c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = Math.max(.7, r * .075);
    c.beginPath(); c.arc(0, 0, r * .76, Math.PI * 1.08, Math.PI * 1.38); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-r * .4, -r * .38, r * .19, r * .1, -.7, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(-r * .12, -r * .6, Math.max(.4, r * .05), 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(r * .44, r * .42, Math.max(.5, r * .065), 0, TAU); c.fill();
    c.restore();
  }
  /* kleine Perle */
  function bead(c, x, y, r, a) {
    c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(.9, 1);
    c.beginPath(); c.arc(r * .2, r * .32, r * 1.05, 0, TAU); c.fillStyle = 'rgba(0,32,50,.09)'; c.fill();
    c.beginPath(); c.arc(0, 0, r, 0, TAU);
    const g = c.createRadialGradient(0, r * .35, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(255,255,255,.6)'); g.addColorStop(.55, 'rgba(205,232,242,.1)'); g.addColorStop(1, 'rgba(0,45,68,.34)');
    c.fillStyle = g; c.fill();
    c.lineWidth = .55; c.strokeStyle = 'rgba(0,40,60,.36)'; c.stroke();
    c.beginPath(); c.arc(-r * .36, -r * .38, Math.max(.45, r * .27), 0, TAU); c.fillStyle = 'rgba(255,255,255,.95)'; c.fill();
    c.restore();
  }

  /* Wasserfilm hinter dem Tropfen: kaum Farbe, unregelmässige Ränder (feine dunkle Kante, innen ein heller Saum),
     trocknet ungleichmässig ein. Länge begrenzt. */
  const TRAIL = 2.6;
  const LX = [], LY = [], RX = [], RY = [], IX = [], IY = [], JX = [], JY = [], F = [];
  function pline(c, X, Y, i, j) { c.beginPath(); c.moveTo(X[i], Y[i]); for (let k = i + 1; k <= j; k++) c.lineTo(X[k], Y[k]); }
  function drawTrail(c, tr, now) {
    const p = tr.pts, m = tr.m; let end = p.length - 1;
    if (end < 1) return;
    let lim = 0, L0 = 0;
    if (m) {
      const T = tailLen(m.r, m.tail); lim = m.r * .7 + T * .2; L0 = m.r + T * 1.2;
      while (end > 0 && Math.hypot(p[end].x - m.x, p[end].y - m.y) < lim) end--;
    }
    if (end < 1) return;
    let dist = 0;
    for (let i = end; i >= 0; i--) {
      const q = p[i];
      if (i < end) dist += Math.hypot(p[i + 1].x - q.x, p[i + 1].y - q.y);
      const D = q.w * 30;
      const f = Math.min(1 - (now - q.t) / (TRAIL * q.k), 1 - Math.max(0, dist - D * .55) / (D * .45));
      F[i] = f; if (f <= 0) continue;
      const qa = p[Math.max(0, i - 1)], qb = p[Math.min(end, i + 1)];
      let dx = qb.x - qa.x, dy = qb.y - qa.y; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      let s = .35 + .65 * Math.sqrt(f);
      if (m) { const dd = Math.hypot(q.x - m.x, q.y - m.y); if (dd < L0) s *= .5 + .5 * clamp((dd - lim) / (L0 - lim), 0, 1); }
      const l = q.l * s, rr = q.r2 * s;
      LX[i] = q.x - dy * l; LY[i] = q.y + dx * l; RX[i] = q.x + dy * rr; RY[i] = q.y - dx * rr;
      IX[i] = q.x - dy * l * .72; IY[i] = q.y + dx * l * .72; JX[i] = q.x + dy * rr * .74; JY[i] = q.y - dx * rr * .74;
    }
    c.lineJoin = 'round'; c.lineCap = 'butt';
    for (let i = 0; i < end; i += 4) {
      const j = Math.min(end, i + 4); let fa = 0, ok = true;
      let ea = 0; for (let k = i; k <= j; k++) { if (F[k] <= 0) { ok = false; break; } fa += F[k]; ea += p[k].e || 1; }
      if (!ok) continue; fa /= j - i + 1; const fe = fa * ea / (j - i + 1);
      // Film
      c.beginPath(); c.moveTo(LX[i], LY[i]);
      for (let k = i + 1; k <= j; k++) c.lineTo(LX[k], LY[k]);
      for (let k = j; k >= i; k--) c.lineTo(RX[k], RY[k]);
      c.closePath(); c.fillStyle = `rgba(232,245,250,${(.26 * fa).toFixed(3)})`; c.fill();
      // Ränder
      c.lineWidth = .9;
      pline(c, LX, LY, i, j); c.strokeStyle = `rgba(0,50,76,${(.42 * fe).toFixed(3)})`; c.stroke();
      pline(c, RX, RY, i, j); c.strokeStyle = `rgba(0,50,76,${(.3 * fe).toFixed(3)})`; c.stroke();
      c.lineWidth = 1.2;
      pline(c, IX, IY, i, j); c.strokeStyle = `rgba(255,255,255,${(.78 * fa).toFixed(3)})`; c.stroke();
      c.lineWidth = 1;
      pline(c, JX, JY, i, j); c.strokeStyle = `rgba(255,255,255,${(.28 * fa).toFixed(3)})`; c.stroke();
    }
  }

  /* ---------- Zustand ---------- */
  const stat = [];     // ruhende Tropfen und Perlen {x,y,r,tail,ang,born,life(0 = bleibt),big,src}
  const movers = [];   // fallende, hängende und laufende Tropfen
  const trails = [];   // Spuren {pts:[{x,y,w,l,r2,k,t}], m}
  let statDirty = true;

  /* Platz suchen: von mehreren Zufallspunkten den mit dem meisten Abstand zu allem anderen nehmen (gleichmässig verteilt) */
  function place(r, y0, y1) {
    let best = null, bs = -1e9;
    for (let i = 0; i < 16; i++) {
      const x = rnd(r + 4, W - r - 4), y = rnd(H * y0, H * y1); let d = 1e9;
      for (const s of stat) d = Math.min(d, Math.hypot(s.x - x, s.y - y) - s.r - r);
      for (const m of movers) d = Math.min(d, Math.hypot(m.x - x, m.y - y) - m.r - r);
      if (d > bs) { bs = d; best = [x, y]; }
    }
    return best;
  }
  const bigR = () => { const u = Math.random(); return (u < .5 ? rnd(3.8, 6) : u < .88 ? rnd(6, 8.5) : rnd(8.5, 10.5)) * K; };
  function addStatic(r) { const [x, y] = place(r, .02, .97); stat.push({ x, y, r, tail: 0, ang: 0, born: clock(), life: 0, big: true }); }
  function addBead() { const r = rnd(1.3, 3.2) * K; const [x, y] = place(r, 0, 1); stat.push({ x, y, r, tail: 0, ang: 0, born: clock(), life: 0, big: false }); }
  function drawStat(c, s, now) {
    let a = 1, r = s.r;
    if (s.life) { const f = 1 - (now - s.born) / s.life; if (f <= 0) return; a = Math.min(1, f * 2.5); r = s.r * (.55 + .45 * f); }
    if (r < 2.6) bead(c, s.x, s.y, r, a); else drawDrop(c, s.x, s.y, r, { tail: s.tail, ang: s.ang, a });
  }
  function drawStatic() {
    const now = clock();
    for (let i = stat.length - 1; i >= 0; i--) { const s = stat[i]; if (s.life && now - s.born > s.life) stat.splice(i, 1); }
    xS.clearRect(0, 0, W, H); for (const s of stat) drawStat(xS, s, now); statDirty = false;
  }

  function newMover(x, y, r, mode) {
    const tr = { pts: [], m: null };
    const k = rnd(-.3, .3);
    const m = { x, y, r, mode, t: 0, s: 0, st: 0, ns: 0, k, kt: k, nk: 0, tail: .1, ang: 0, wob: 0, travel: 0, hold: rnd(.5, 2.8), stay: false, wl: 0, wr: 0, dk: 0, ed: 0, tr };
    tr.m = m; movers.push(m); trails.push(tr); return m;
  }
  /* ein Tropfen fällt auf die Scheibe: bleibt liegen oder läuft nach kurzer Zeit los */
  function land(stay) {
    const r = stay ? bigR() : rnd(7, 10) * K, [x, y] = place(r, .03, stay ? .95 : .55);
    const m = newMover(x, y, r, 'land'); m.stay = stay; m.wob = clock();
    if (stay) m.tail = 0;
  }
  /* ein ruhender grosser Tropfen wird zu schwer und beginnt zu laufen */
  function release() {
    const c = stat.filter(s => s.big && s.r >= 6.5 * K && s.y < H * .85); if (!c.length) return false;
    const s = c[Math.random() * c.length | 0]; stat.splice(stat.indexOf(s), 1); statDirty = true;
    const m = newMover(s.x, s.y, s.r, 'hold'); m.tail = s.tail; m.ang = s.ang || 0; m.hold = rnd(.3, 1.2); return true;
  }
  function trailBead(q, src, now) {   // aus dem eintrocknenden Film bleibt ab und zu ein Perlchen
    const side = Math.random() < .5 ? -q.l : q.r2;
    const b = { x: q.x + side * rnd(.2, .9), y: q.y + rnd(-1.5, 1.5), r: rnd(.9, 1.8) * K, tail: .1, ang: 0, born: now, life: rnd(5, 12), big: false, src };
    stat.push(b); drawStat(xS, b, now);
  }

  function update(dt) {
    const now = clock();
    for (let i = movers.length - 1; i >= 0; i--) {
      const m = movers[i]; m.t += dt;
      if (m.mode === 'land') {
        if (m.t >= .35) {
          if (m.stay) { stat.push({ x: m.x, y: m.y, r: m.r, tail: m.tail, ang: m.ang, born: now, life: 0, big: true }); statDirty = true; m.tr.m = null; movers.splice(i, 1); }
          else { m.mode = 'hold'; m.t = 0; }
        }
        continue;
      }
      if (m.mode === 'hold') {   // der Hals bildet sich, bevor der Tropfen losläuft
        m.tail += (.5 - m.tail) * Math.min(1, dt * 1.2);
        if (m.t >= m.hold) { m.mode = 'slide'; m.t = 0; }
        continue;
      }
      // Tempo wechselt ruckweise, manchmal bleibt der Tropfen kurz hängen
      m.ns -= dt;
      if (m.ns <= 0) {
        if (Math.random() < .17 && m.t > .6) { m.st = 0; m.ns = rnd(.25, 1.1); }
        else { m.st = (36 + (m.r / K - 6) * 10) * rnd(.5, 1.5) * K; m.ns = rnd(.2, .85); }
      }
      // Richtung pendelt unregelmässig schräg nach links und rechts
      m.nk -= dt;
      if (m.nk <= 0) { m.kt = clamp(m.kt * .55 + rnd(-.6, .6), -.65, .65); m.nk = rnd(.12, .55); }
      m.s += (m.st - m.s) * Math.min(1, dt * (m.st > m.s ? 6 : 3.5));
      m.k += (m.kt - m.k) * Math.min(1, dt * 4.5);
      const vy = m.s, vx = m.s * m.k, dx = vx * dt, dy = vy * dt;
      m.x += dx; m.y += dy;
      if (m.x < m.r + 2) { m.x = m.r + 2; m.kt = Math.abs(m.kt); } else if (m.x > W - m.r - 2) { m.x = W - m.r - 2; m.kt = -Math.abs(m.kt); }
      if (m.s > 3) m.ang += (-Math.atan2(vx, vy) - m.ang) * Math.min(1, dt * 7);
      m.tail += (clamp(.45 + m.s / 90, .45, 1.6) - m.tail) * Math.min(1, dt * (m.s > 5 ? 5 : 1));
      const d = Math.hypot(dx, dy);
      if (d > 0) {
        const p = m.tr.pts, lp = p[p.length - 1];
        if (!lp || Math.hypot(m.x - lp.x, m.y - lp.y) > 2.5) {
          // Breite links und rechts schwankt unabhängig; manche Stellen trocknen schneller
          m.wl = clamp(m.wl * .95 + rnd(-.1, .1), -.5, .5); m.wr = clamp(m.wr * .95 + rnd(-.1, .1), -.5, .5); m.dk = clamp(m.dk * .9 + rnd(-.1, .1), -.3, .3); m.ed = clamp(m.ed * .9 + rnd(-.15, .15), -.45, .35);
          const hb = m.r * .5;
          p.push({ x: m.x, y: m.y, w: hb, l: hb * (1 + m.wl), r2: hb * (1 + m.wr), k: 1 + m.dk, e: 1 + m.ed, t: now });
        }
        m.r = Math.max(1, m.r - d * .0016);   // ein wenig Wasser bleibt im Film zurück
        m.travel += d;
        if (m.travel > m.r * 2.2) {           // kleine Perle bleibt in der Spur hängen
          m.travel = rnd(-m.r, 0);
          if (Math.random() < .45 && m.r > 5 * K) {
            const br = m.r * rnd(.13, .24), L = m.r + tailLen(m.r, m.tail) * .95;
            const b = { x: m.x + L * Math.sin(m.ang) + rnd(-1, 1), y: m.y - L * Math.cos(m.ang), r: br, tail: .1, ang: 0, born: now, life: rnd(14, 32), big: false, src: m };
            stat.push(b); drawStat(xS, b, now); m.r = Math.cbrt(Math.max(1, m.r ** 3 - br ** 3));
          }
        }
      }
      // ruhende Tropfen und Perlen auf dem Weg werden aufgenommen
      for (let j = stat.length - 1; j >= 0; j--) {
        const s = stat[j]; if (s.src === m) continue;
        if (s.y > m.y - m.r * .6 && Math.hypot(s.x - m.x, s.y - m.y) < m.r * .9 + s.r * .8) {
          const v1 = m.r ** 3, v2 = s.r ** 3;
          m.x += (s.x - m.x) * v2 / (v1 + v2) * .8; m.r = Math.min(13 * K, Math.cbrt(v1 + v2)); m.wob = now;
          if (v2 > v1 * .1) { m.st = Math.max(m.st, 90 * K); m.ns = Math.max(m.ns, .3); }
          stat.splice(j, 1); statDirty = true;
        }
      }
      if (m.r < 4.2 * K) { stat.push({ x: m.x, y: m.y, r: m.r, tail: .2, ang: m.ang, born: now, life: rnd(15, 30), big: false }); statDirty = true; m.tr.m = null; movers.splice(i, 1); continue; }
      if (m.y - m.r * 4 > H) { m.tr.m = null; movers.splice(i, 1); }
    }
    for (let k = trails.length - 1; k >= 0; k--) {
      const tr = trails[k], p = tr.pts;
      while (p.length && now - p[0].t > TRAIL * p[0].k) { const q = p.shift(); if (Math.random() < .05) trailBead(q, tr.m, now); }
      if (!p.length && !tr.m) trails.splice(k, 1);
    }
  }

  const backOut = u => 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
  function drawDyn() {
    const now = clock(); xD.clearRect(0, 0, W, H);
    for (const tr of trails) drawTrail(xD, tr, now);
    for (const m of movers) {
      let r = m.r, a = 1, sx = 1;
      if (m.mode === 'land') { const u = Math.min(1, m.t / .35); r = m.r * backOut(u); a = Math.min(1, m.t / .1); }
      if (m.wob) { const w = now - m.wob; if (w < 1.2) sx = 1 + .08 * Math.sin(w * 30) * Math.exp(-w * 5); }
      drawDrop(xD, m.x, m.y, r, { tail: m.tail, ang: m.ang, a, sx });
    }
  }

  /* ---------- Ablauf ---------- */
  let raf = 0, last = 0, timer = 0, on = false, frozen = false;
  const busy = () => movers.length > 0 || trails.some(t => t.pts.length);
  function frame(ts) {
    raf = 0;
    if (!on || frozen || document.visibilityState === 'hidden') return;
    if (last && ts - last < 30) { raf = requestAnimationFrame(frame); return; }   // etwa 30 Bilder pro Sekunde reichen
    const dt = last ? Math.min(.05, (ts - last) / 1000) : .016; last = ts;
    update(dt);
    if (statDirty) drawStatic();
    drawDyn();
    if (busy()) raf = requestAnimationFrame(frame); else { last = 0; xD.clearRect(0, 0, W, H); }
  }
  const kick = () => { if (!raf && on) raf = requestAnimationFrame(frame); };
  function tick() {
    if (on && document.visibilityState === 'visible') {
      const run = movers.filter(m => !m.stay).length, big = stat.filter(s => s.big).length;
      if (run < MAXRUN && Math.random() < .55) { if (!(big > BIG * .6 && release())) land(false); }
      if (big < BIG && Math.random() < .7) land(true);
      const nb = stat.filter(s => !s.life && !s.big).length;
      for (let i = 0; i < 3 && nb + i < BEADS; i++) { addBead(); statDirty = true; }
      if (stat.some(s => s.life)) statDirty = true;   // eintrocknende Perlen
      if (statDirty && !raf) drawStatic();
      kick();
    }
    timer = setTimeout(tick, rnd(2200, 5200));
  }
  function start() {
    if (on) return; on = true; cS.style.display = cD.style.display = '';
    if (!stat.length) { for (let i = 0; i < BIG; i++) addStatic(bigR()); for (let i = 0; i < BEADS; i++) addBead(); }
    drawStatic(); land(false);
    setTimeout(() => { if (on && release()) kick(); }, 1800);
    kick(); clearTimeout(timer); timer = setTimeout(tick, rnd(2500, 4000));
  }
  function stop() {
    on = false; clearTimeout(timer); if (raf) cancelAnimationFrame(raf); raf = 0; last = 0;
    movers.length = 0; trails.length = 0; stat.length = 0;
    xS.clearRect(0, 0, W, H); xD.clearRect(0, 0, W, H); cS.style.display = cD.style.display = 'none';
  }

  let rzT = 0;
  addEventListener('resize', () => {
    clearTimeout(rzT);
    rzT = setTimeout(() => {
      const [oW, oH] = size(); if (!oW || !oH) return;
      const fx = W / oW, fy = H / oH;
      for (const s of stat) { s.x *= fx; s.y *= fy; }
      for (const m of movers) { m.x *= fx; m.y *= fy; }
      for (const t of trails) t.pts.length = 0;
      if (on) { drawStatic(); kick(); }
    }, 150);
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && on) { last = 0; drawStatic(); kick(); } });

  window.rapportFx = {
    on: () => on,
    freeze: v => { frozen = !!v; last = 0; if (!frozen) kick(); },
    peek: () => movers.map(m => [Math.round(m.x), Math.round(m.y), Math.round(m.r), m.mode, m.tr.pts.length]),
    set: v => { localStorage.setItem(KEY, v ? '1' : '0'); v ? start() : stop(); },
    // nur zum Prüfen des Aussehens: Animation anhalten, feste Tropfen [[x,y,r,tail,ang],…] und Spuren [[[x,y],…],…] (Breite hb) zeichnen
    still: (list, lines, hb) => {
      stop(); cS.style.display = ''; const now = clock(); hb = hb || 5;
      for (const pts of lines || []) {
        const q = []; let wl = 0, wr = 0, dk = 0;
        for (let i = 1; i < pts.length; i++) {
          const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 2.5));
          for (let k = 0; k < n; k++) {
            wl = clamp(wl * .95 + rnd(-.1, .1), -.5, .5); wr = clamp(wr * .95 + rnd(-.1, .1), -.5, .5); dk = clamp(dk * .9 + rnd(-.1, .1), -.3, .3);
            q.push({ x: x0 + (x1 - x0) * k / n, y: y0 + (y1 - y0) * k / n, w: hb, l: hb * (1 + wl), r2: hb * (1 + wr), k: 1 + dk, t: now - (q.length ? 0 : 0) });
          }
        }
        drawTrail(xS, { pts: q, m: null }, now);
      }
      for (const [x, y, r, tail, ang] of list) r < 2.6 ? bead(xS, x, y, r, 1) : drawDrop(xS, x, y, r, { tail: tail || 0, ang: ang || 0 });
    }
  };
  if (isOn()) start(); else stop();
})();
