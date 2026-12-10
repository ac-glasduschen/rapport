/* Wassertropfen auf dem Glas – dezente Animation über der ganzen App, passend zum Logo.
   Vereinzelte Tropfen erscheinen, bleiben kurz hängen und laufen ruckweise nach unten.
   Dabei lassen sie kleine Perlen und eine feine nasse Spur zurück; kleine Kondensperlen sitzen verstreut auf dem Glas.
   - Berührungen gehen durch (pointer-events: none), Eingaben werden nie gestört.
   - Läuft nur, solange die App sichtbar ist und etwas in Bewegung ist (schont den Akku).
   - Ein/aus: Einstellungen › "Wassertropfen-Animation". Ist am iPad "Bewegung reduzieren" an, startet sie aus. */
(() => {
  const KEY = 'rapport-ac-fx';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const isOn = () => { const v = localStorage.getItem(KEY); return v == null ? !reduce.matches : v === '1'; };

  const cv = document.createElement('canvas');
  cv.id = 'drops'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, small = false;
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; small = Math.min(W, H) < 600;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size();

  const rnd = (a, b) => a + Math.random() * (b - a);
  const drops = [];   // laufende Tropfen
  const beads = [];   // kleine Perlen (Kondens und Spur-Perlen)
  const trails = [];  // nasse Spur je Tropfen: {pts:[{x,y,w,t}]}
  let now = 0;

  /* Form eines Tropfens: unten rund, oben spitz zulaufend, je schneller desto länger der Schweif */
  function path(x, y, r, tail) {
    ctx.beginPath();
    if (tail < 0.12) { ctx.ellipse(x, y, r, r * (0.93 + tail * 0.6), 0, 0, Math.PI * 2); return; }   // ruhender Tropfen: rund
    const top = y - r - r * tail;
    ctx.moveTo(x, top);
    ctx.bezierCurveTo(x + r * 0.5, top + r * 0.55 * (1 + tail), x + r, y - r * 0.4, x + r, y);
    ctx.arc(x, y, r, 0, Math.PI, false);
    ctx.bezierCurveTo(x - r, y - r * 0.4, x - r * 0.5, top + r * 0.55 * (1 + tail), x, top);
    ctx.closePath();
  }
  function drawDrop(x, y, r, tail, a) {
    if (r < 0.6 || a <= 0) return;
    ctx.save(); ctx.globalAlpha = Math.min(1, a);
    // weicher Schatten auf dem Glas
    path(x + r * 0.14, y + r * 0.22, r, tail); ctx.fillStyle = 'rgba(0,45,70,.09)'; ctx.fill();
    // Körper: innen klar, zum Rand hin dunkler (Lichtbrechung)
    path(x, y, r, tail);
    const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.3, r * 0.1, x, y, r * 1.2);
    g.addColorStop(0, 'rgba(255,255,255,.16)');
    g.addColorStop(0.55, 'rgba(200,230,242,.12)');
    g.addColorStop(1, 'rgba(14,80,112,.42)');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(0.6, r * 0.08); ctx.strokeStyle = 'rgba(8,55,80,.32)'; ctx.stroke();
    // heller Lichtfleck unten innen
    const lx = x + r * 0.08, ly = y + r * 0.42;
    const g2 = ctx.createRadialGradient(lx, ly, 0, lx, ly, r * 0.6);
    g2.addColorStop(0, 'rgba(255,255,255,.62)'); g2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath(); ctx.ellipse(lx, ly, r * 0.6, r * 0.3, 0, 0, Math.PI * 2); ctx.fillStyle = g2; ctx.fill();
    // Glanzpunkt oben links
    ctx.beginPath(); ctx.ellipse(x - r * 0.36, y - r * 0.42 - r * tail * 0.35, r * 0.24, r * 0.14, -0.7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill();
    ctx.restore();
  }
  function drawBead(b) {
    const a = b.a * (b.life ? Math.max(0, 1 - (now - b.t0) / b.life) : 1) * Math.min(1, (now - b.t0) / 0.6);
    if (a <= 0.01) return;
    if (b.r >= 2.2) { drawDrop(b.x, b.y, b.r, 0, a); return; }
    ctx.save(); ctx.globalAlpha = a;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(190,225,240,.25)'; ctx.fill();
    ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(8,55,80,.35)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, Math.max(0.4, b.r * 0.3), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
    ctx.restore();
  }

  function spawnDrop(first) {
    const r = rnd(7, 13.5) * (small ? 0.78 : 1), tr = { pts: [] };
    trails.push(tr);
    drops.push({ x: rnd(W * 0.06, W * 0.94), y: first ? rnd(H * 0.12, H * 0.3) : rnd(H * 0.02, H * 0.45), r, vy: 0, vt: 0,
      st: 'grow', t: 0, grow: 0.7, hold: rnd(0.8, 2.6), next: 0, travel: 0, ph: rnd(0, 6.28), tail: 0, a: 1, tr });
  }
  function spawnBead() {
    beads.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(1.4, 4.2) * (small ? 0.85 : 1), a: rnd(0.6, 1), t0: now, life: 0 });
  }

  function update(dt) {
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.t += dt;
      if (d.st === 'grow') { if (d.t >= d.grow) { d.st = 'hold'; d.t = 0; } }
      else if (d.st === 'hold') { if (d.t >= d.hold) { d.st = 'slide'; d.t = 0; d.vt = rnd(25, 60); d.next = rnd(0.3, 0.9); } }
      else {
        // ruckweises Gleiten: Geschwindigkeit wechselt immer wieder, manchmal bleibt der Tropfen kurz stehen
        d.next -= dt;
        if (d.next <= 0) { d.vt = Math.random() < 0.18 ? 0 : rnd(18, 150) * (d.r / 10); d.next = d.vt ? rnd(0.25, 0.9) : rnd(0.3, 1.2); }
        d.vy += (d.vt - d.vy) * Math.min(1, dt * 5);
        const dy = d.vy * dt; d.y += dy; d.travel += dy;
        d.x += Math.sin(d.y * 0.045 + d.ph) * 0.12;
        d.tail += (Math.min(1.3, d.vy / 110) - d.tail) * Math.min(1, dt * 6);
        if (dy > 0) {
          const lp = d.tr.pts[d.tr.pts.length - 1];
          if (!lp || d.y - d.r * 0.5 - lp.y > 2.5) d.tr.pts.push({ x: d.x, y: d.y - d.r * 0.5, w: d.r * 0.8, t: now });
          if (d.travel > d.r * 2.2) {
            d.travel = 0;
            if (Math.random() < 0.45 && d.r > 3.5) {   // kleine Perle bleibt zurück
              const br = d.r * rnd(0.16, 0.3);
              beads.push({ x: d.x + rnd(-d.r * 0.25, d.r * 0.25), y: d.y - d.r * 1.3, r: br, a: 0.9, t0: now - 0.6, life: rnd(4, 8) });
              d.r = Math.max(3, d.r - br * 0.12);
            }
          }
        }
        // Perlen auf dem Weg werden aufgenommen
        for (let j = beads.length - 1; j >= 0; j--) {
          const b = beads[j];
          if (b.life && now - b.t0 < 1.2) continue;
          if (Math.abs(b.x - d.x) < d.r * 0.9 && b.y > d.y - d.r && b.y < d.y + d.r) { d.r = Math.min(16, Math.hypot(d.r, b.r * 0.7)); beads.splice(j, 1); }
        }
        if (d.y - d.r * 3 > H) { d.tr.done = true; drops.splice(i, 1); }
      }
    }
    for (let j = beads.length - 1; j >= 0; j--) { const b = beads[j]; if (b.life && now - b.t0 > b.life) beads.splice(j, 1); }
    for (let k = trails.length - 1; k >= 0; k--) {
      const p = trails[k].pts; while (p.length && now - p[0].t > 2.6) p.shift();
      if (!p.length && trails[k].done) trails.splice(k, 1);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    // nasse Spur: sehr fein, verblasst nach gut 2 Sekunden
    ctx.lineCap = 'round';
    for (const tr of trails) {
      const pts = tr.pts;
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1], q = pts[i];
        const a = 0.13 * (1 - (now - q.t) / 2.6); if (a <= 0) continue;
        ctx.strokeStyle = `rgba(120,175,200,${a.toFixed(3)})`; ctx.lineWidth = q.w;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      }
    }
    for (const b of beads) drawBead(b);
    for (const d of drops) {
      const s = d.st === 'grow' ? 1 - Math.pow(1 - Math.min(1, d.t / d.grow), 3) : 1;
      drawDrop(d.x, d.y, d.r * s, d.tail, s);
    }
  }

  /* Ablauf: läuft nur, solange sich etwas bewegt oder verblasst */
  let raf = 0, last = 0, timer = 0, on = false;
  const busy = () => drops.length || trails.length || beads.some(b => b.life || now - b.t0 < 0.7);
  function frame(ts) {
    raf = 0;
    if (!on || document.visibilityState === 'hidden') return;
    if (last && ts - last < 30) { raf = requestAnimationFrame(frame); return; }   // etwa 30 Bilder pro Sekunde reichen
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016; last = ts; now += dt;
    update(dt); draw();
    if (busy()) raf = requestAnimationFrame(frame); else last = 0;
  }
  const kick = () => { if (!raf && on) raf = requestAnimationFrame(frame); };
  function plan(ms) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (on && document.visibilityState === 'visible') {
        if (drops.length < (small ? 2 : 3)) spawnDrop(false);
        if (beads.filter(b => !b.life).length < (small ? 7 : 12) && Math.random() < 0.5) spawnBead();
        kick();
      }
      plan(rnd(3500, 8000));
    }, ms);
  }
  function start() {
    if (on) return; on = true; cv.style.display = '';
    if (!beads.length) for (let i = 0; i < (small ? 5 : 9); i++) spawnBead();
    spawnDrop(true); kick(); plan(rnd(2500, 4500));
  }
  function stop() {
    on = false; clearTimeout(timer); if (raf) cancelAnimationFrame(raf); raf = 0; last = 0;
    drops.length = 0; trails.length = 0; ctx.clearRect(0, 0, W, H); cv.style.display = 'none';
  }

  addEventListener('resize', () => { size(); for (const b of beads) { if (b.x > W || b.y > H) { b.x = rnd(0, W); b.y = rnd(0, H); } } if (on) { draw(); kick(); } });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && on) { last = 0; draw(); kick(); } });

  window.rapportFx = { on: () => on, set: v => { localStorage.setItem(KEY, v ? '1' : '0'); v ? start() : stop(); },
    // nur zum Prüfen des Aussehens: Animation anhalten und feste Tropfen zeichnen [[x,y,r,tail],…]
    still: list => { stop(); cv.style.display = ''; for (const [x, y, r, t] of list) drawDrop(x, y, r, t || 0, 1); } };
  if (isOn()) start(); else stop();
})();
