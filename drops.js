/* Wassertropfen auf der Glasscheibe – über der ganzen App, passend zum Logo (Glasduschen).
   Zwei Ebenen:
   - #drops: ruhende Tropfen und Perlen. Wird nur neu gezeichnet, wenn sich dort etwas ändert.
   - #drops2: fallende und laufende Tropfen mit ihrer Spur. Läuft nur, solange sich etwas bewegt (etwa 30 Bilder/s).
   Tropfen: unten breit, oben spitz mit Schleier. Licht von oben links: Glanzpunkt, Spiegelung,
   Lichtbündelung unten, dunklere Kante, Schatten auf dem Glas.
   Laufende Tropfen wandern ungleichmässig schräg nach links und rechts, bleiben kurz hängen,
   nehmen ruhende Tropfen auf (werden grösser und schneller) und ziehen eine nasse Spur mit kleinen Perlen hinter sich her.
   Berührungen gehen durch (pointer-events: none). Ein/aus: Einstellungen › Darstellung. */
(() => {
  const KEY = 'rapport-ac-fx';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const isOn = () => { const v = localStorage.getItem(KEY); return v == null ? !reduce.matches : v === '1'; };
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const clock = () => performance.now() / 1000;

  const mk = id => { const c = document.createElement('canvas'); c.id = id; c.className = 'dropfx'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c); return c; };
  const cS = mk('drops'), cD = mk('drops2'), xS = cS.getContext('2d'), xD = cD.getContext('2d');
  let W = 0, H = 0, K = 1, BIG = 14, BEADS = 40, MAXRUN = 4;
  function size() {
    const old = [W, H], dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    const small = Math.min(W, H) < 600;
    K = small ? .8 : 1; BIG = small ? 8 : 14; BEADS = small ? 22 : 40; MAXRUN = small ? 3 : 4;
    for (const c of [cS, cD]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.style.width = W + 'px'; c.style.height = H + 'px'; }
    xS.setTransform(dpr, 0, 0, dpr, 0, 0); xD.setTransform(dpr, 0, 0, dpr, 0, 0);
    return old;
  }
  size();

  /* ---------- Zeichnen ---------- */
  /* Umriss: Kugel unten (Mitte 0,0), nach oben ein spitzer Hals der Länge T mit halber Spitzenbreite tw */
  function shape(c, r, T, tw) {
    const ty = -r - T;
    c.beginPath();
    c.moveTo(r, 0);
    c.arc(0, 0, r, 0, Math.PI, false);
    // Seiten: von der Rundung gleichmässig schmaler werdend bis zur Spitze (Kometenform)
    const k2 = tw * 2 + r * .14;
    c.bezierCurveTo(-r, -r * .85, -k2, ty + T * .42, -tw, ty);
    c.quadraticCurveTo(0, ty - tw * 1.1, tw, ty);
    c.bezierCurveTo(k2, ty + T * .42, r, -r * .85, r, 0);
    c.closePath();
  }
  const tailLen = (r, tail) => r * (.3 + tail * 1.6);

  function drawDrop(c, x, y, r, o) {
    const tail = o.tail || 0, a = o.a == null ? 1 : o.a, sx = o.sx || 1;
    if (r < .8 || a <= .01) return;
    const T = tailLen(r, tail), tw = r * (.12 + Math.min(1, tail) * .06), top = -r - T;
    c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(o.ang || 0); c.scale(sx, 1 / sx);
    // weicher Schatten auf dem Glas, leicht nach unten versetzt
    let g = c.createRadialGradient(r * .06, r * .32, r * .2, r * .06, r * .32, r * 1.15);
    g.addColorStop(0, 'rgba(0,32,50,.13)'); g.addColorStop(.6, 'rgba(0,32,50,.08)'); g.addColorStop(1, 'rgba(0,32,50,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(r * .06, r * .32, r * 1.15, r * .95, 0, 0, TAU); c.fill();
    shape(c, r, T, tw);
    c.save(); c.clip();
    // Grundton: Hals dunkler, unten hell
    g = c.createLinearGradient(0, top, 0, r);
    g.addColorStop(0, 'rgba(6,44,68,.28)'); g.addColorStop(.45, 'rgba(24,80,110,.15)'); g.addColorStop(.75, 'rgba(225,243,250,.10)'); g.addColorStop(1, 'rgba(255,255,255,.32)');
    c.fillStyle = g; c.fillRect(-r * 1.6, top - 2, r * 3.2, T + r * 2.2 + 4);
    // Rand dunkler (Lichtbrechung)
    g = c.createRadialGradient(0, -r * .12, r * .3, 0, 0, r * 1.06);
    g.addColorStop(0, 'rgba(0,34,54,0)'); g.addColorStop(.7, 'rgba(0,34,54,.07)'); g.addColorStop(1, 'rgba(0,34,54,.40)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.1, 0, TAU); c.fill();
    // Spiegelung der Umgebung (kopfüber): oben ein dunkler Streifen
    g = c.createRadialGradient(0, -r * .45, 0, 0, -r * .45, r * .8);
    g.addColorStop(0, 'rgba(8,38,58,.22)'); g.addColorStop(1, 'rgba(8,38,58,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, -r * .45, r * .8, r * .4, 0, 0, TAU); c.fill();
    // Hals: Ränder etwas dunkler, Mitte klar (wie die Spur)
    g = c.createLinearGradient(-r, 0, r, 0);
    g.addColorStop(0, 'rgba(0,34,54,.16)'); g.addColorStop(.32, 'rgba(0,34,54,0)'); g.addColorStop(.68, 'rgba(0,34,54,0)'); g.addColorStop(1, 'rgba(0,34,54,.12)');
    c.fillStyle = g; c.fillRect(-r * 1.6, top - 2, r * 3.2, T + r * .4);
    // Licht wird unten im Tropfen gebündelt
    g = c.createRadialGradient(0, r * .55, 0, 0, r * .55, r * .72);
    g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.45, 'rgba(255,255,255,.38)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, r * .56, r * .74, r * .36, 0, 0, TAU); c.fill();
    c.restore();
    // Kante: oben dunkel, unten hell
    shape(c, r, T, tw);
    g = c.createLinearGradient(-r, top, r * .6, r);
    g.addColorStop(0, 'rgba(0,36,56,.55)'); g.addColorStop(.62, 'rgba(0,36,56,.30)'); g.addColorStop(1, 'rgba(255,255,255,.6)');
    c.lineWidth = Math.max(.6, r * .055); c.strokeStyle = g; c.stroke();
    // feiner Lichtstreifen links am Hals
    if (T > r * .6) {
      const k2 = tw * 2 + r * .14;
      c.beginPath(); c.moveTo(-r * .7, -r * .62); c.bezierCurveTo(-r * .74, -r * 1.05, -k2 * .7, top + T * .45, -tw * .45, top + tw * 2.2);
      c.lineCap = 'round'; c.lineWidth = Math.max(.6, r * .055); c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke();
    }
    c.restore();
    // Glanz – Licht kommt immer von oben links (wird nicht mitgedreht)
    c.save(); c.globalAlpha = a;
    const hx = x - r * .34, hy = y - r * .38;
    g = c.createRadialGradient(hx, hy, 0, hx, hy, r * .6);
    g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(hx, hy, r * .6, 0, TAU); c.fill();
    c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(.7, r * .1);
    c.beginPath(); c.arc(x, y, r * .72, Math.PI * 1.06, Math.PI * 1.4); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.98)'; c.beginPath(); c.ellipse(x - r * .42, y - r * .34, r * .17, r * .1, -.75, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x + r * .45, y + r * .4, Math.max(.5, r * .075), 0, TAU); c.fill();
    c.restore();
  }
  /* kleine runde Perle */
  function bead(c, x, y, r, a) {
    c.save(); c.globalAlpha = a;
    c.beginPath(); c.arc(x + r * .2, y + r * .35, r, 0, TAU); c.fillStyle = 'rgba(0,40,60,.12)'; c.fill();
    c.beginPath(); c.arc(x, y, r, 0, TAU);
    const g = c.createRadialGradient(x, y + r * .3, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.6, 'rgba(200,228,238,.15)'); g.addColorStop(1, 'rgba(0,45,68,.35)');
    c.fillStyle = g; c.fill();
    c.lineWidth = .6; c.strokeStyle = 'rgba(0,40,60,.38)'; c.stroke();
    c.beginPath(); c.arc(x - r * .35, y - r * .38, Math.max(.45, r * .28), 0, TAU); c.fillStyle = 'rgba(255,255,255,.95)'; c.fill();
    c.restore();
  }
  /* nasse Spur (Schleier): dunkle Ränder, heller Film, feiner Glanz an der linken Kante; trocknet langsam ein */
  const TRAIL = 9;
  function drawTrail(c, tr, now) {
    const p = tr.pts, m = tr.m; let end = p.length - 1;
    if (m) { const lim = m.r + tailLen(m.r, m.tail) * .75; while (end > 0 && Math.hypot(p[end].x - m.x, p[end].y - m.y) < lim) end--; }
    if (end < 1) return;
    c.lineCap = 'butt'; c.lineJoin = 'round';
    for (let i = 1; i <= end; i += 5) {
      const j = Math.min(end, i + 5), f = 1 - (now - p[i].t) / TRAIL; if (f <= 0) continue;
      const w = p[i].w * (.5 + .5 * f);
      const seg = off => { c.beginPath(); c.moveTo(p[i - 1].x + off, p[i - 1].y); for (let k = i; k <= j; k++) c.lineTo(p[k].x + off, p[k].y); };
      seg(0);
      c.strokeStyle = `rgba(8,58,84,${(.2 * f).toFixed(3)})`; c.lineWidth = w + 1.6; c.stroke();
      c.strokeStyle = `rgba(232,246,251,${(.55 * f).toFixed(3)})`; c.lineWidth = Math.max(.5, w - .4); c.stroke();
      seg(-w * .26); c.strokeStyle = `rgba(255,255,255,${(.7 * f).toFixed(3)})`; c.lineWidth = .8; c.stroke();
    }
  }

  /* ---------- Zustand ---------- */
  const stat = [];     // ruhende Tropfen und Perlen {x,y,r,tail,born,life(0 = bleibt),src}
  const movers = [];   // fallende, hängende und laufende Tropfen
  const trails = [];   // Spuren {pts:[{x,y,w,t}], m}
  let statDirty = true;

  const free = (x, y, r) => stat.every(s => Math.hypot(s.x - x, s.y - y) > s.r + r + 6);
  function place(r, y0, y1) { let x = 0, y = 0; for (let i = 0; i < 12; i++) { x = rnd(r + 4, W - r - 4); y = rnd(H * y0, H * y1); if (free(x, y, r)) break; } return [x, y]; }
  const bigR = () => { const u = Math.random(); return (u < .45 ? rnd(7, 11) : u < .8 ? rnd(11, 16) : rnd(16, 24)) * K; };
  function addStatic(r) { const [x, y] = place(r, .02, .97); stat.push({ x, y, r, tail: rnd(.04, .2), born: clock(), life: 0 }); }
  function addBead() { const r = rnd(1.1, 4.2) * K; const [x, y] = place(r, 0, 1); stat.push({ x, y, r, tail: .05, born: clock(), life: 0 }); }
  function drawStat(c, s, now) {
    let a = 1, r = s.r;
    if (s.life) { const f = 1 - (now - s.born) / s.life; if (f <= 0) return; a = Math.min(1, f * 2.5); r = s.r * (.55 + .45 * f); }
    if (r < 2.6) bead(c, s.x, s.y, r, a); else drawDrop(c, s.x, s.y, r, { tail: s.tail, a });
  }
  function drawStatic() {
    const now = clock();
    for (let i = stat.length - 1; i >= 0; i--) { const s = stat[i]; if (s.life && now - s.born > s.life) stat.splice(i, 1); }
    xS.clearRect(0, 0, W, H); for (const s of stat) drawStat(xS, s, now); statDirty = false;
  }

  function newMover(x, y, r, mode) {
    const tr = { pts: [], m: null };
    const k = rnd(-.3, .3);
    const m = { x, y, r, mode, t: 0, s: 0, st: 0, ns: 0, k, kt: k, nk: 0, tail: .1, ang: 0, wob: 0, travel: 0, hold: rnd(.5, 2.8), stay: false, tr };
    tr.m = m; movers.push(m); trails.push(tr); return m;
  }
  /* ein Tropfen fällt auf die Scheibe: bleibt liegen oder läuft nach kurzer Zeit los */
  function land(stay) {
    const r = stay ? bigR() : rnd(10, 18) * K, [x, y] = place(r, .03, stay ? .95 : .55);
    const m = newMover(x, y, r, 'land'); m.stay = stay; m.wob = clock();
  }
  /* ein ruhender grosser Tropfen wird zu schwer und beginnt zu laufen */
  function release() {
    const c = stat.filter(s => !s.life && s.r >= 8.5 * K && s.y < H * .85); if (!c.length) return false;
    const s = c[Math.random() * c.length | 0]; stat.splice(stat.indexOf(s), 1); statDirty = true;
    const m = newMover(s.x, s.y, s.r, 'hold'); m.tail = s.tail; m.hold = rnd(.3, 1.2); return true;
  }

  function update(dt) {
    const now = clock();
    for (let i = movers.length - 1; i >= 0; i--) {
      const m = movers[i]; m.t += dt;
      if (m.mode === 'land') {
        if (m.t >= .35) {
          if (m.stay) { stat.push({ x: m.x, y: m.y, r: m.r, tail: rnd(.04, .2), born: now, life: 0 }); statDirty = true; m.tr.m = null; movers.splice(i, 1); }
          else { m.mode = 'hold'; m.t = 0; }
        }
        continue;
      }
      if (m.mode === 'hold') {   // der Hals bildet sich, bevor der Tropfen losläuft
        m.tail += (.4 - m.tail) * Math.min(1, dt * 1.2);
        if (m.t >= m.hold) { m.mode = 'slide'; m.t = 0; }
        continue;
      }
      // Tempo wechselt ruckweise, manchmal bleibt der Tropfen kurz hängen
      m.ns -= dt;
      if (m.ns <= 0) {
        if (Math.random() < .17 && m.t > .6) { m.st = 0; m.ns = rnd(.25, 1.1); }
        else { m.st = (30 + (m.r / K - 6) * 10) * rnd(.5, 1.5) * K; m.ns = rnd(.2, .85); }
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
      m.tail += (clamp(.3 + m.s / 95, .3, 1.5) - m.tail) * Math.min(1, dt * (m.s > 5 ? 5 : 1));
      const d = Math.hypot(dx, dy);
      if (d > 0) {
        const p = m.tr.pts, lp = p[p.length - 1];
        if (!lp || Math.hypot(m.x - lp.x, m.y - lp.y) > 2.5) p.push({ x: m.x, y: m.y, w: m.r * .38, t: now });
        m.r = Math.max(1, m.r - d * .0016);   // ein wenig Wasser bleibt im Film zurück
        m.travel += d;
        if (m.travel > m.r * 2.2) {           // kleine Perle bleibt in der Spur hängen
          m.travel = rnd(-m.r, 0);
          if (Math.random() < .45 && m.r > 5 * K) {
            const br = m.r * rnd(.13, .24), L = m.r + tailLen(m.r, m.tail) * .95;
            const b = { x: m.x + L * Math.sin(m.ang) + rnd(-1, 1), y: m.y - L * Math.cos(m.ang), r: br, tail: .05, born: now, life: rnd(14, 32), src: m };
            stat.push(b); drawStat(xS, b, now); m.r = Math.cbrt(Math.max(1, m.r ** 3 - br ** 3));
          }
        }
      }
      // ruhende Tropfen und Perlen auf dem Weg werden aufgenommen
      for (let j = stat.length - 1; j >= 0; j--) {
        const s = stat[j]; if (s.src === m) continue;
        if (s.y > m.y - m.r * .6 && Math.hypot(s.x - m.x, s.y - m.y) < m.r * .9 + s.r * .8) {
          const v1 = m.r ** 3, v2 = s.r ** 3;
          m.x += (s.x - m.x) * v2 / (v1 + v2) * .8; m.r = Math.min(24 * K, Math.cbrt(v1 + v2)); m.wob = now;
          if (v2 > v1 * .1) { m.st = Math.max(m.st, 90 * K); m.ns = Math.max(m.ns, .3); }
          stat.splice(j, 1); statDirty = true;
        }
      }
      if (m.r < 4.2 * K) { stat.push({ x: m.x, y: m.y, r: m.r, tail: .1, born: now, life: rnd(15, 30) }); statDirty = true; m.tr.m = null; movers.splice(i, 1); continue; }
      if (m.y - m.r * 4 > H) { m.tr.m = null; movers.splice(i, 1); }
    }
    for (let k = trails.length - 1; k >= 0; k--) {
      const tr = trails[k], p = tr.pts;
      while (p.length && now - p[0].t > TRAIL) p.shift();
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
  let raf = 0, last = 0, timer = 0, on = false;
  const busy = () => movers.length > 0 || trails.some(t => t.pts.length);
  function frame(ts) {
    raf = 0;
    if (!on || document.visibilityState === 'hidden') return;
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
      const run = movers.filter(m => !m.stay).length, big = stat.filter(s => !s.life && s.r >= 6 * K).length;
      if (run < MAXRUN && Math.random() < .55) { if (!(big > BIG * .6 && release())) land(false); }
      else if (big < BIG) land(true);
      const nb = stat.filter(s => !s.life && s.r < 6 * K).length;
      for (let i = 0; i < 2 && nb + i < BEADS; i++) { addBead(); statDirty = true; }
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
    set: v => { localStorage.setItem(KEY, v ? '1' : '0'); v ? start() : stop(); },
    // nur zum Prüfen des Aussehens: Animation anhalten, feste Tropfen [[x,y,r,tail,ang],…] und Spuren [[[x,y],…],…] zeichnen
    still: (list, lines) => {
      stop(); cS.style.display = ''; const now = clock();
      for (const pts of lines || []) drawTrail(xS, { pts: pts.map(([x, y]) => ({ x, y, w: 4.5, t: now })), m: null }, now);
      for (const [x, y, r, tail, ang] of list) r < 2.6 ? bead(xS, x, y, r, 1) : drawDrop(xS, x, y, r, { tail: tail || 0, ang: ang || 0 });
    }
  };
  if (isOn()) start(); else stop();
})();
