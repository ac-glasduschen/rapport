/* Wassertropfen auf der Glasscheibe – über der ganzen App, passend zum Logo (Glasduschen).
   Zwei Ebenen:
   - #drops: ruhende Tropfen und Perlen. Wird nur neu gezeichnet, wenn sich dort etwas ändert.
   - #drops2: laufende Tropfen mit ihrem Wasserfilm. Läuft nur, solange sich etwas bewegt.
   Ruhende Tropfen: rund, aber nie ganz gleichmässig (leicht unregelmässiger Rand, unten etwas voller).
   Laufende Tropfen: unten rund und dick, oben flach auslaufend in den Wasserfilm (dort keine Kante).
   Wasserfilm: am Tropfen so breit wie der Tropfen, läuft über eine lange Strecke spitz aus,
   mit unregelmässigen Rändern; trocknet langsam ein und lässt vereinzelt Perlen zurück.
   Aussehen wie Wasser: fast klar, oben etwas dunkler, unten hell (Lichtbrechung), weicher dunkler Rand,
   ein Glanzpunkt oben links (Licht von oben links), feiner Schatten nur neben dem Tropfen.
   Bewegung wie auf einer echten Scheibe: die Tropfen kommen von oben ins Bild oder lösen sich von einem ruhenden Tropfen,
   rutschen ruckweise (laufen an, stocken, bleiben kurz hängen), grössere schneller, fast gerade nach unten
   mit kleinen seitlichen Versätzen. Unterwegs verlieren sie Wasser; treffen sie einen anderen Tropfen, fliessen sie zusammen.
   Version 46: jeder Tropfen hat sein eigenes Tempo (einige etwas langsamer, einige etwas schneller); trifft er einen ruhenden
   Tropfen, wird er nur wenig grösser, schiesst dafür kurz schneller los. Der Wasserfilm hat feine Wellen und kleine Zacken am Rand.
   Berührungen gehen durch (pointer-events: none). Ein/aus: Einstellungen › Darstellung. */
(() => {
  const KEY = 'rapport-ac-fx';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const isOn = () => { const v = localStorage.getItem(KEY); return v == null ? !reduce.matches : v === '1'; };
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2;   // etwa normalverteilt, Streuung 1
  const clock = () => performance.now() / 1000;

  const mk = id => { const c = document.createElement('canvas'); c.id = id; c.className = 'dropfx'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c); return c; };
  const cS = mk('drops'), cD = mk('drops2'), xS = cS.getContext('2d'), xD = cD.getContext('2d');
  let W = 0, H = 0, K = 1, BIG = 13, BEADS = 18, MAXRUN = 3;
  function size() {
    const old = [W, H], dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    const small = Math.min(W, H) < 600;
    K = small ? .85 : 1; BIG = small ? 8 : 13; BEADS = small ? 11 : 18; MAXRUN = small ? 2 : 3;
    for (const c of [cS, cD]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.style.width = W + 'px'; c.style.height = H + 'px'; }
    xS.setTransform(dpr, 0, 0, dpr, 0, 0); xD.setTransform(dpr, 0, 0, dpr, 0, 0);
    return old;
  }
  size();

  /* ---------- Formen ---------- */
  /* ruhender Tropfen: Kreis mit leichten Unregelmässigkeiten (pro Tropfen zufällig), unten etwas voller */
  const blob = () => ({ a2: rnd(.02, .07), p2: rnd(0, TAU), a3: rnd(.005, .04), p3: rnd(0, TAU), a4: rnd(0, .02), p4: rnd(0, TAU), sag: rnd(.02, .07), sy: rnd(.97, 1.06) });
  const N = 24, BX = new Float64Array(N), BY = new Float64Array(N);
  function blobPath(c, r, b, keep) {
    for (let i = 0; i < N; i++) {
      const t = i / N * TAU, s = Math.sin(t);
      const k = r * (1 + b.a2 * Math.cos(2 * t + b.p2) + b.a3 * Math.cos(3 * t + b.p3) + b.a4 * Math.cos(4 * t + b.p4) + b.sag * s);
      BX[i] = Math.cos(t) * k; BY[i] = s * k * b.sy;
    }
    if (!keep) c.beginPath();
    c.moveTo((BX[N - 1] + BX[0]) / 2, (BY[N - 1] + BY[0]) / 2);
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; c.quadraticCurveTo(BX[i], BY[i], (BX[i] + BX[j]) / 2, (BY[i] + BY[j]) / 2); }
    c.closePath();
  }
  /* laufender Tropfen: unten rund (Mitte 0,0), nach oben etwas schmaler (halbe Breite tw). Ohne Hals (tail 0) ein Kreis. */
  const geo = (r, tail) => { const e = Math.min(1, tail / .35); return { T: r * tail * 1.5, e, tw: r * .42 * e, SL: 1 - Math.min(1, tail) * .12 }; };
  function runPath(c, r, g, keep) {
    const { T, e, tw } = g, ty = -r - T, c1 = r * .5523 + T * .45, k2 = r * .5523 * (1 - e) + tw * 1.05 * e, cy = ty + T * .35;
    if (!keep) c.beginPath();
    c.moveTo(r, 0);
    c.arc(0, 0, r, 0, Math.PI, false);
    c.bezierCurveTo(-r, -c1, -k2, cy, -tw, ty);
    if (tw > .05) c.arc(0, ty, tw, Math.PI, TAU, false);
    c.bezierCurveTo(k2, cy, r, -c1, r, 0);
    c.closePath();
  }

  /* ---------- Zeichnen ---------- */
  /* Wasser: Umriss path(c, keep), Höhe top…bot; gt = Oberkante des Tropfenkörpers (für die Tönung).
     soft: laufender Tropfen – oben ohne Kante und ohne Tönung, dort geht er flach in den Wasserfilm über */
  function water(c, r, top, bot, gt, path, a, soft) {
    // Schatten auf dem Glas unten rechts, nur neben dem Tropfen (innen bleibt er klar)
    c.save(); c.beginPath(); c.rect(-r * 4, top - r * 2, r * 8, bot - top + r * 4); path(c, true); c.clip('evenodd');
    c.translate(r * .12, r * .22); path(c); c.fillStyle = 'rgba(0,28,44,.08)'; c.fill();
    c.restore();
    path(c); c.save(); c.clip();
    // Wasserkörper: fast klar, oben ein Hauch dunkler, unten heller
    let g = c.createLinearGradient(0, gt, 0, bot);
    g.addColorStop(0, soft ? 'rgba(0,42,66,.03)' : 'rgba(0,42,66,.2)'); g.addColorStop(.5, 'rgba(0,42,66,.07)'); g.addColorStop(.8, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(255,255,255,.32)');
    c.fillStyle = g; c.fillRect(-r * 2, top - 1, r * 4, bot - top + 2);
    // weicher dunkler Rand innen (Lichtbrechung): oben und seitlich, unten fast keiner
    g = c.createLinearGradient(0, gt, 0, bot);
    g.addColorStop(0, soft ? 'rgba(0,34,54,0)' : 'rgba(0,34,54,.9)'); if (soft) g.addColorStop(.4, 'rgba(0,34,54,.7)');
    g.addColorStop(.6, 'rgba(0,34,54,.7)'); g.addColorStop(.88, 'rgba(0,34,54,.1)'); g.addColorStop(1, 'rgba(0,34,54,0)');
    c.strokeStyle = g; c.lineJoin = 'round';
    c.globalAlpha = a * .16; c.lineWidth = r * .8; path(c); c.stroke();
    c.globalAlpha = a * .3; c.lineWidth = r * .34; path(c); c.stroke();
    // heller Saum unten: dort sammelt sich das Licht
    g = c.createLinearGradient(0, gt, 0, bot);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)');
    c.strokeStyle = g; c.globalAlpha = a * .55; c.lineWidth = r * .36; path(c); c.stroke();
    c.globalAlpha = a;
    // Lichtfleck im unteren Teil (Linsenwirkung)
    g = c.createRadialGradient(r * .1, r * .42, 0, r * .1, r * .42, r * .62);
    g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(-r, -r * .3, r * 2, r * 1.5);
    c.restore();
    // feine Kante: oben dunkel (beim laufenden Tropfen oben keine), unten hell
    path(c);
    g = c.createLinearGradient(0, soft ? gt : top, 0, bot);
    g.addColorStop(0, soft ? 'rgba(0,32,50,0)' : 'rgba(0,32,50,.5)'); if (soft) g.addColorStop(.42, 'rgba(0,32,50,.4)');
    g.addColorStop(.62, 'rgba(0,32,50,.32)'); g.addColorStop(1, 'rgba(255,255,255,.6)');
    c.lineWidth = Math.max(.55, r * .045); c.strokeStyle = g; c.stroke();
  }
  /* Glanz – das Licht kommt immer von oben links (wird nicht mitgedreht) */
  function gloss(c, x, y, r, sl, a) {
    c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(sl, 1);
    const g = c.createRadialGradient(-r * .3, -r * .36, 0, -r * .3, -r * .36, r * .55);
    g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(-r * .9, -r * .95, r * 1.2, r * 1.2);
    c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.ellipse(-r * .36, -r * .4, Math.max(.5, r * .2), Math.max(.35, r * .12), -.65, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(r * .38, r * .46, Math.max(.35, r * .07), 0, TAU); c.fill();
    c.restore();
  }
  function drawBlob(c, x, y, r, b, a) {
    c.save(); c.globalAlpha = a; c.translate(x, y);
    water(c, r, -r * 1.1, r * 1.15, -r * 1.1, (cc, keep) => blobPath(cc, r, b, keep), a);
    c.restore(); gloss(c, x, y, r, 1, a);
  }
  function drawRunner(c, x, y, r, tail, ang, a, sx) {
    const g = geo(r, tail); sx = sx || 1;
    c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(ang); c.scale(g.SL * sx, 1 / sx);
    water(c, r, -r - g.T - g.tw, r, -r * 1.05, (cc, keep) => runPath(cc, r, g, keep), a, true);
    c.restore(); gloss(c, x, y, r, g.SL, a);
  }
  /* Umriss eines laufenden Tropfens an seiner Stelle (für die Aussparung im Wasserfilm) */
  function runnerOutline(c, m, sx) {
    const g = geo(m.r, m.tail);
    c.save(); c.translate(m.x, m.y); c.rotate(m.ang); c.scale(g.SL * sx, 1 / sx); runPath(c, m.r, g, true); c.restore();
  }
  /* kleine Perle */
  function bead(c, x, y, r, a) {
    c.save(); c.globalAlpha = a; c.translate(x, y);
    c.beginPath(); c.arc(r * .16, r * .28, r * 1.02, 0, TAU); c.fillStyle = 'rgba(0,30,46,.08)'; c.fill();
    c.beginPath(); c.ellipse(0, 0, r * .96, r, 0, 0, TAU);
    const g = c.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, 'rgba(0,40,62,.36)'); g.addColorStop(.55, 'rgba(0,40,62,.1)'); g.addColorStop(1, 'rgba(255,255,255,.55)');
    c.fillStyle = g; c.fill();
    c.lineWidth = .5; c.strokeStyle = 'rgba(0,36,56,.38)'; c.stroke();
    c.beginPath(); c.arc(-r * .34, -r * .38, Math.max(.4, r * .27), 0, TAU); c.fillStyle = 'rgba(255,255,255,.95)'; c.fill();
    c.restore();
  }

  /* Wasserfilm hinter dem laufenden Tropfen: am Tropfen so breit wie der Tropfen, läuft über eine lange Strecke
     (15–22 Tropfenradien) spitz aus. Fast farblos; feine dunkle Ränder, die unregelmässig verlaufen,
     innen links ein heller Lichtsaum. Trocknet von hinten und mit der Zeit ein (wird schmaler und blasser). */
  const TRAIL = 4.5;
  const LX = [], LY = [], RX = [], RY = [], IX = [], IY = [], JX = [], JY = [], F = [], G = [];
  function pline(c, X, Y, i, j) { c.beginPath(); c.moveTo(X[i], Y[i]); for (let k = i + 1; k <= j; k++) c.lineTo(X[k], Y[k]); }
  function drawTrail(c, tr, now) {
    const p = tr.pts, end = p.length - 1; tr.cut = 0;
    if (end < 1) return;
    const m = tr.m, r = m ? m.r : tr.r, SL = m ? geo(m.r, m.tail).SL : 1, len = r * tr.lf;
    G[0] = 0; for (let i = 1; i <= end; i++) G[i] = G[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y);   // Weg ab dem Anfang der Spur
    let dist = 0, i0 = 0;
    for (let i = end; i >= 0; i--) {
      const q = p[i];
      if (i < end) dist += Math.hypot(p[i + 1].x - q.x, p[i + 1].y - q.y);
      const u = Math.max(0, dist - r * .2) / len;
      if (u >= 1) { tr.cut = i0 = i + 1; break; }   // hier läuft der Film spitz aus
      const age = 1 - (now - q.t) / (TRAIL * q.k);
      F[i] = age <= 0 ? 0 : Math.min(1, age * 2.5) * Math.pow(1 - u, .35);
      if (F[i] <= 0) continue;
      const hw = r * .92 * SL * Math.pow(1 - u, .75) * (.45 + .55 * Math.sqrt(age)) * Math.min(1, Math.sqrt(G[i] / (r * 1.4)));   // auch der Anfang läuft rund aus
      const qa = p[Math.max(0, i - 1)], qb = p[Math.min(end, i + 1)];
      let dx = qb.x - qa.x, dy = qb.y - qa.y; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
      // Rand: langsames Schwanken (wl/wr) plus feine Wellen und Zacken (fl/fr); der Lichtsaum innen bleibt ruhiger
      const lb = hw * (1 + q.wl), rb = hw * (1 + q.wr), l = hw * (1 + q.wl + (q.fl || 0)), rr = hw * (1 + q.wr + (q.fr || 0));
      LX[i] = q.x - dy * l; LY[i] = q.y + dx * l; RX[i] = q.x + dy * rr; RY[i] = q.y - dx * rr;
      IX[i] = q.x - dy * lb * .7; IY[i] = q.y + dx * lb * .7; JX[i] = q.x + dy * rb * .78; JY[i] = q.y - dx * rb * .78;
    }
    c.lineJoin = 'round'; c.lineCap = 'round';
    for (let i = i0; i < end; i += 3) {
      const j = Math.min(end, i + 3); let fa = 0, ea = 0, ok = true;
      for (let k = i; k <= j; k++) { if (!(F[k] > 0)) { ok = false; break; } fa += F[k]; ea += p[k].e; }
      if (!ok) continue; fa /= j - i + 1; const fe = fa * ea / (j - i + 1);
      // Film: kaum Farbe, auf dunklem Grund etwas heller
      c.beginPath(); c.moveTo(LX[i], LY[i]);
      for (let k = i + 1; k <= j; k++) c.lineTo(LX[k], LY[k]);
      for (let k = j; k >= i; k--) c.lineTo(RX[k], RY[k]);
      c.closePath(); c.fillStyle = `rgba(226,242,249,${(.2 * fa).toFixed(3)})`; c.fill();
      // Ränder (Wasserkante)
      c.lineWidth = .8;
      pline(c, LX, LY, i, j); c.strokeStyle = `rgba(0,48,74,${(.28 * fe).toFixed(3)})`; c.stroke();
      pline(c, RX, RY, i, j); c.strokeStyle = `rgba(0,48,74,${(.36 * fe).toFixed(3)})`; c.stroke();
      // Lichtsaum innen
      c.lineWidth = 1.1;
      pline(c, IX, IY, i, j); c.strokeStyle = `rgba(255,255,255,${(.5 * fa).toFixed(3)})`; c.stroke();
      c.lineWidth = .9;
      pline(c, JX, JY, i, j); c.strokeStyle = `rgba(255,255,255,${(.15 * fa).toFixed(3)})`; c.stroke();
    }
  }

  /* ---------- Zustand ---------- */
  const stat = [];     // ruhende Tropfen und Perlen {x,y,r,b(Form),born,life(0 = bleibt),big,src}
  const movers = [];   // auftreffende, hängende und rutschende Tropfen
  const trails = [];   // Wasserfilme {pts:[{x,y,wl,wr,k,e,t}], m, r, lf, cut}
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
  const bigR = () => { const u = Math.random(); return (u < .5 ? rnd(4, 5.2) : u < .88 ? rnd(5.2, 6.4) : rnd(6.4, 7.4)) * K; };
  const RMAX = () => 8.5 * K;
  function addStatic(r) { const [x, y] = place(r, .02, .97); stat.push({ x, y, r, b: blob(), born: clock(), life: 0, big: true }); }
  function addBead() { const r = rnd(2.6, 3.8) * K; const [x, y] = place(r, 0, 1); stat.push({ x, y, r, b: blob(), born: clock(), life: 0, big: false }); }
  function drawStat(c, s, now) {
    let a = 1, r = s.r;
    if (s.life) { const f = 1 - (now - s.born) / s.life; if (f <= 0) return; a = Math.min(1, f * 2.5); r = s.r * (.55 + .45 * f); }
    if (r < 2.4) bead(c, s.x, s.y, r, a); else drawBlob(c, s.x, s.y, r, s.b || (s.b = blob()), a);
  }
  function drawStatic() {
    const now = clock();
    for (let i = stat.length - 1; i >= 0; i--) { const s = stat[i]; if (s.life && now - s.born > s.life) stat.splice(i, 1); }
    xS.clearRect(0, 0, W, H); for (const s of stat) drawStat(xS, s, now); statDirty = false;
  }

  /* eigenes Tempo pro Tropfen: gut ein Viertel etwas langsamer, ein Viertel etwas schneller, der Rest wie bisher */
  const pickSpd = () => { const u = Math.random(); return u < .28 ? rnd(.72, .86) : u < .74 ? rnd(.94, 1.06) : rnd(1.16, 1.32); };
  function newMover(x, y, r, mode) {
    const tr = { pts: [], m: null, r, lf: rnd(15, 22), cut: 0 }, phi = gauss() * .08;
    const m = { x, y, r, mode, t: 0, v: 0, go: true, mul: 1, mulT: 1, nm: 0, j: 1, jv: 1, jt: 0, sh: 0, wob: 0,
      phi, phiT: phi, np: rnd(.5, 1.5), ang: -phi, tail: 0, run: 0, wait: rnd(.6, 2), travel: 0, stay: false, b: null,
      wl: 0, wr: 0, dk: 0, ed: 0, spd: pickSpd(), bst: 0,
      ph1: rnd(0, TAU), ph2: rnd(0, TAU), wa1: rnd(.04, .1), wa2: rnd(.04, .1), tr };
    tr.m = m; movers.push(m); trails.push(tr); return m;
  }
  function gone(i) { const m = movers[i]; m.tr.m = null; m.tr.r = m.r; movers.splice(i, 1); }
  /* ein Tropfen trifft auf die Scheibe: bleibt sitzen oder rutscht nach kurzer Zeit los */
  function land(stay) {
    const r = stay ? bigR() : rnd(5.2, 6.8) * K, [x, y] = place(r, .03, stay ? .95 : .5);
    const m = newMover(x, y, r, 'land'); m.stay = stay; if (stay) m.b = blob();
  }
  /* ein Tropfen kommt von weiter oben (ausserhalb des Bildschirms) schon rutschend ins Bild */
  function enter() {
    const r = rnd(5.4, 7) * K; let x = rnd(W * .06, W * .94);
    for (let i = 0; i < 6 && movers.some(o => Math.abs(o.x - x) < 50); i++) x = rnd(W * .06, W * .94);
    const m = newMover(x, -r * 2, r, 'run'); m.v = rnd(25, 40) * K; m.tail = .3; m.run = .5;
  }
  /* ein ruhender grosser Tropfen wird zu schwer und beginnt zu rutschen */
  function release() {
    const c = stat.filter(s => s.big && s.r >= 5.2 * K && s.y < H * .8); if (!c.length) return false;
    const s = c[Math.random() * c.length | 0]; stat.splice(stat.indexOf(s), 1); statDirty = true;
    const m = newMover(s.x, s.y, s.r, 'pin'); m.wait = rnd(.4, 1.4); return true;
  }
  /* ein Tropfen hat zu wenig Wasser, bleibt stehen und wird zu einem ruhenden Tropfen */
  function settle(m, now) {
    const big = stat.filter(s => s.big).length < BIG + 2;
    stat.push({ x: m.x, y: m.y, r: m.r, b: blob(), born: now, life: big ? 0 : rnd(25, 45), big }); statDirty = true;
  }
  function trailBead(q, r, src, now) {   // aus dem eintrocknenden Film bleibt ab und zu eine Perle
    if (stat.length > 140) return;
    const b = { x: q.x + rnd(-.5, .5) * r, y: q.y + rnd(-1.5, 1.5), r: rnd(1.5, 2.2) * K, born: now, life: rnd(6, 14), big: false, src };
    stat.push(b); drawStat(xS, b, now);
  }

  function update(dt) {
    const now = clock();
    for (let i = movers.length - 1; i >= 0; i--) {
      const m = movers[i]; m.t += dt;
      if (m.mode === 'land') {          // Tropfen trifft auf die Scheibe
        if (m.t >= .3) {
          if (m.stay) { stat.push({ x: m.x, y: m.y, r: m.r, b: m.b, born: now, life: 0, big: true }); statDirty = true; gone(i); }
          else { m.mode = 'pin'; m.t = 0; }
        }
        continue;
      }
      if (m.mode === 'pin') {           // hängt: unten etwas voller, dann rutscht er (weiter)
        m.tail += (.1 - m.tail) * Math.min(1, dt * 2.5);
        m.wait -= dt;
        if (m.wait <= 0) {
          if (m.r < 4.3 * K) { settle(m, now); gone(i); continue; }
          m.mode = 'run'; m.run = 0; m.go = true; m.phiT = clamp(m.phi * .5 + gauss() * .12, -.3, .3);
        }
        continue;
      }
      // rutscht: Tempo nach Grösse, schwankt langsam; dazu ein feines Stocken (die Scheibe ist nie ganz glatt)
      m.run += dt;
      m.nm -= dt; if (m.nm <= 0) { m.mulT = rnd(.7, 1.3); m.nm = rnd(.5, 1.6); }
      m.mul += (m.mulT - m.mul) * Math.min(1, dt * 1.5);
      m.jt -= dt; if (m.jt <= 0) { m.jv = Math.random() < .2 ? rnd(.25, .55) : rnd(.8, 1.25); m.jt = rnd(.08, .3); }
      m.j += (m.jv - m.j) * Math.min(1, dt * 10);
      m.bst *= Math.exp(-dt * .9);   // Schub nach dem Zusammenfliessen klingt in gut einer Sekunde ab
      if (m.go && m.run > 1.2 && m.bst < .1 && Math.random() < dt * .22 * (6 * K / m.r) ** 2) m.go = false;   // bleibt hängen, kleine öfter
      const vt = m.go ? (24 + (m.r / K - 4) * 14) * m.mul * m.spd * (1 + m.bst) * K : 0;
      m.v += (vt - m.v) * Math.min(1, dt * (vt > m.v ? 2.4 : 7));
      if (!m.go && m.v < 1.5) { m.mode = 'pin'; m.v = 0; m.t = 0; m.wait = rnd(.35, 1.5) * 6 * K / m.r; continue; }
      // Richtung: fast gerade nach unten, sanfte Bögen; ab und zu ein kleiner seitlicher Versatz
      m.np -= dt; if (m.np <= 0) { m.phiT = clamp(m.phiT * .45 + gauss() * .12, -.3, .3); m.np = rnd(.7, 2.2); }
      if (m.x < W * .05) m.phiT = Math.abs(m.phiT) + .05; else if (m.x > W * .95) m.phiT = -Math.abs(m.phiT) - .05;
      m.phi += (m.phiT - m.phi) * Math.min(1, dt * 1.4);
      if (Math.random() < dt * .7) m.sh += rnd(-1.4, 1.4) * K;
      const v = m.v * m.j, sh = m.sh * Math.min(1, dt * 9); m.sh -= sh;
      const dx = Math.sin(m.phi) * v * dt + sh, dy = Math.cos(m.phi) * v * dt;
      m.x = clamp(m.x + dx, m.r + 2, W - m.r - 2); m.y += dy;
      m.ang += (-m.phi - m.ang) * Math.min(1, dt * 6);
      m.tail += (clamp(.12 + v / 110, .12, .45) - m.tail) * Math.min(1, dt * 3);
      const d = Math.hypot(dx, dy);
      if (d > 0) {
        const p = m.tr.pts, lp = p[p.length - 1];
        if (!lp || Math.hypot(m.x - lp.x, m.y - lp.y) > 2.5) {
          // Breite links und rechts schwankt unabhängig (unregelmässiger Rand); manche Stellen trocknen schneller
          m.wl = clamp(m.wl * .92 + rnd(-.07, .07), -.24, .24); m.wr = clamp(m.wr * .92 + rnd(-.07, .07), -.24, .24);
          m.dk = clamp(m.dk * .9 + rnd(-.08, .08), -.25, .25); m.ed = clamp(m.ed * .9 + rnd(-.15, .15), -.4, .3);
          // feine Wellen (Wellenlänge gut 10 px, Höhe schwankt) und kleine Zacken, links und rechts verschieden
          m.ph1 += rnd(.9, 1.8); m.ph2 += rnd(.9, 1.8);
          m.wa1 = clamp(m.wa1 + rnd(-.02, .02), .03, .12); m.wa2 = clamp(m.wa2 + rnd(-.02, .02), .03, .12);
          const fl = m.wa1 * Math.sin(m.ph1) + rnd(-.07, .07), fr = m.wa2 * Math.sin(m.ph2) + rnd(-.07, .07);
          p.push({ x: m.x, y: m.y, wl: m.wl, wr: m.wr, fl, fr, k: 1 + m.dk, e: 1 + m.ed, t: now });
        }
        m.r = Math.max(1, m.r - d * .0016);   // ein wenig Wasser bleibt im Film
        m.travel += d;
        if (m.travel > m.r * 4) {             // eine kleine Perle bleibt im Film hängen
          m.travel = rnd(-m.r, 0);
          if (Math.random() < .2 && m.r > 4.8 * K && stat.length < 140) {
            const br = rnd(1.7, 2.5) * K, L = m.r * (1 + m.tail * 1.5) + 1;
            const b = { x: m.x - L * Math.sin(m.phi) + rnd(-1.5, 1.5), y: m.y - L * Math.cos(m.phi), r: br, born: now, life: rnd(12, 28), big: false, src: m };
            stat.push(b); drawStat(xS, b, now); m.r = Math.cbrt(Math.max(1, m.r ** 3 - br ** 3));
          }
        }
      }
      // ruhende Tropfen auf dem Weg fliessen zusammen (der Tropfen wird zur Seite gezogen und wackelt kurz)
      for (let j = stat.length - 1; j >= 0; j--) {
        const s = stat[j]; if (s.src === m) continue;
        if (s.y > m.y - m.r * .5 && Math.hypot(s.x - m.x, s.y - m.y) < m.r * .95 + s.r * .85) {
          // nur ein Teil des Wassers bleibt im Tropfen (minimal grösser), der Rest geht in den Film; dafür schiesst er los
          const v1 = m.r ** 3, v2 = s.r ** 3;
          m.sh += (s.x - m.x) * v2 / (v1 + v2); m.r = Math.min(RMAX(), Math.cbrt(v1 + v2 * .45));
          if (v2 > v1 * .08) { m.wob = now; m.bst = Math.min(.55, m.bst + .2 + .5 * v2 / v1); m.go = true; }
          stat.splice(j, 1); statDirty = true;
        }
      }
      // trifft er einen Tropfen weiter unten, fliessen beide zusammen und der untere rutscht weiter
      let merged = false;
      for (const o of movers) {
        if (o === m || o.mode === 'land' || o.y < m.y) continue;
        if (Math.hypot(o.x - m.x, o.y - m.y) < (m.r + o.r) * .8) {
          const v1 = o.r ** 3, v2 = m.r ** 3;
          o.sh += (m.x - o.x) * v2 / (v1 + v2); o.r = Math.min(RMAX(), Math.cbrt(v1 + v2)); o.wob = now;
          if (o.mode === 'pin') o.wait = 0;
          o.go = true; o.mulT = Math.max(o.mulT, 1.1); merged = true; break;
        }
      }
      if (merged) { gone(i); continue; }
      if (m.y - m.r * 4 > H) gone(i);
    }
    for (let k = trails.length - 1; k >= 0; k--) {
      const tr = trails[k], p = tr.pts, r = tr.m ? tr.m.r : tr.r;
      if (tr.cut) { for (const q of p.splice(0, tr.cut)) if (Math.random() < .03) trailBead(q, r * .3, tr.m, now); tr.cut = 0; }
      while (p.length && now - p[0].t > TRAIL * p[0].k) { const q = p.shift(); if (Math.random() < .025) trailBead(q, r * .5, tr.m, now); }
      if (!p.length && !tr.m) trails.splice(k, 1);
    }
  }

  const easeOut = u => 1 - (1 - u) ** 3;
  const wobble = (m, now) => { const w = now - m.wob; return m.wob && w < 1 ? 1 + .06 * Math.sin(w * 24) * Math.exp(-w * 6) : 1; };
  function drawDyn() {
    const now = clock(); xD.clearRect(0, 0, W, H);
    for (const tr of trails) {
      const m = tr.m;
      if (m && m.mode !== 'land' && !m.b) {   // der Film wird unter dem Tropfen ausgespart, damit nichts doppelt durchscheint
        xD.save(); xD.beginPath(); xD.rect(0, 0, W, H); runnerOutline(xD, m, wobble(m, now)); xD.clip('evenodd');
        drawTrail(xD, tr, now); xD.restore();
      } else drawTrail(xD, tr, now);
    }
    for (const m of movers) {
      let r = m.r, a = 1;
      if (m.mode === 'land') { const u = Math.min(1, m.t / .3); r = m.r * (.6 + .4 * easeOut(u)); a = Math.min(1, m.t / .15); }
      if (m.b) drawBlob(xD, m.x, m.y, r, m.b, a); else drawRunner(xD, m.x, m.y, r, m.tail, m.ang, a, wobble(m, now));
    }
  }

  /* ---------- Ablauf ---------- */
  let raf = 0, last = 0, timer = 0, on = false, frozen = false;
  const busy = () => movers.length > 0 || trails.some(t => t.pts.length);
  function frame(ts) {
    raf = 0;
    if (!on || frozen || document.visibilityState === 'hidden') return;
    if (last && ts - last < 14) { raf = requestAnimationFrame(frame); return; }   // höchstens 60 Bilder pro Sekunde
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
      if (run < MAXRUN && Math.random() < .55) {
        if (Math.random() < .4) enter(); else if (!(big > BIG * .6 && release())) land(false);
      }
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
    drawStatic(); enter();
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
    peek: () => movers.map(m => [Math.round(m.x), Math.round(m.y), Math.round(m.r * 10) / 10, m.mode, m.tr.pts.length, Math.round(m.v)]),
    set: v => { localStorage.setItem(KEY, v ? '1' : '0'); v ? start() : stop(); },
    // nur zum Prüfen des Aussehens: Animation anhalten, feste Tropfen [[x,y,r,tail,ang],…] (tail 0 = ruhend) zeichnen
    still: list => {
      stop(); cS.style.display = '';
      for (const [x, y, r, tail, ang] of list) r < 2.4 ? bead(xS, x, y, r, 1) : tail ? drawRunner(xS, x, y, r, tail, ang || 0, 1) : drawBlob(xS, x, y, r, blob(), 1);
    }
  };
  if (isOn()) start(); else stop();
})();
