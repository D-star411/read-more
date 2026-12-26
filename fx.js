/* One canvas for petals, sparks, steam and fireworks. */
const FX = (() => {
  const c = document.getElementById('fx'), g = c.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let W = 0, H = 0, D = 1, petals = [], sparks = [], rockets = [], steam = [], flash = 0, last = 0, amb = null, ambT = 0, slow = 0, wind = 0, blank = false;
  let q = Math.min(navigator.hardwareConcurrency || 8, (navigator.deviceMemory || 8) * 2) <= 4 ? .6 : 1, low = false;   // q = quality, drops by itself on slow phones
  const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  const size = () => { const r = c.getBoundingClientRect(); D = Math.min(devicePixelRatio || 1, low ? 1 : 1.5); W = r.width; H = r.height; c.width = W * D; c.height = H * D; };
  addEventListener('resize', size);

  // pre-drawn petals and glow dots keep the frame rate up
  const SETS = { rose: ['#c3132f', '#8f0b22', '#e0415a'], marigold: ['#f59a16', '#e8720c', '#ffc23d'], ivory: ['#fffaf0', '#f3e4cc', '#ffffff'], jacaranda: ['#8f6fd6', '#7452bd', '#b79cf0'], blush: ['#f6c9cf', '#e9a5b0', '#fff0ee'] };
  const sprite = {};
  for (const k in SETS) sprite[k] = SETS[k].map((col, i) => {
    const s = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d');
    x.translate(32, 32); const gr = x.createRadialGradient(-6, 14, 2, 0, 0, 34); gr.addColorStop(0, SETS[k][(i + 2) % 3]); gr.addColorStop(1, col); x.fillStyle = gr;
    x.beginPath(); x.moveTo(0, 28); x.bezierCurveTo(-30, 12, -26, -24, -5, -25); x.quadraticCurveTo(0, -18, 5, -25); x.bezierCurveTo(26, -24, 30, 12, 0, 28); x.fill();
    x.strokeStyle = '#ffffff44'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, 24); x.quadraticCurveTo(5, 0, 0, -16); x.stroke(); return s;
  });
  const glow = {};
  const dot = col => glow[col] || (glow[col] = (() => {
    const s = document.createElement('canvas'); s.width = s.height = 32; const x = s.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, '#fff'); gr.addColorStop(.22, col); gr.addColorStop(1, col + '00'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return s;
  })());
  const embers = {};                             // like dot, but coloured to the centre, so the names stay gold and rose
  const ember = col => embers[col] || (embers[col] = (() => {
    const s = document.createElement('canvas'); s.width = s.height = 16; const x = s.getContext('2d'), gr = x.createRadialGradient(8, 8, 0, 8, 8, 8);
    gr.addColorStop(0, col); gr.addColorStop(.45, col); gr.addColorStop(1, col + '00'); x.fillStyle = gr; x.fillRect(0, 0, 16, 16); return s;
  })());
  const FIRE = ['#ffcf5c', '#ff5470', '#4fe0a4', '#ff9a3d', '#a58bff', '#ffe9b8', '#46c8ff'];

  function petal(kind, x, y, vx, vy, s) { petals.push({ i: pick(sprite[kind]), x, y, vx, vy, s: s || R(.16, .34) * W / 390, r: R(0, 6.3), vr: R(-1.6, 1.6), f: R(0, 6.3), vf: R(1.5, 4), t: R(0, 9) }); }
  function shower(kind, n = 60) { if (calm) n = n / 4 | 0; for (let i = 0; i < n; i++) petal(kind, R(0, W), R(-H * .7, -20), R(-15, 15), R(70, 150)); }
  function burst(kind, x, y, n = 24, p = 260) { if (calm) n = n / 3 | 0; for (let i = 0; i < n; i++) { const a = R(0, 6.3), v = R(.25, 1) * p; petal(kind, x, y, Math.cos(a) * v, Math.sin(a) * v - p * .55); } }
  function spark(x, y, vx, vy, col, life, sz = 1, o) { sparks.push(Object.assign({ x, y, vx, vy, col, life, t: 0, sz, g: 70, d: .985 }, o)); }
  function sweep() { petals.forEach(p => { p.o = p.o || 1; }); }
  function glitter(x, y, n = 3, v = 1) { for (let i = 0; i < n; i++) spark(x + R(-8, 8), y + R(-8, 8), R(-25, 25) * v, R(-30, 20) * v, pick(['#ffe2a0', '#ffffff', '#ffc4cf']), R(.5, 1.2), R(.5, 1.1), { g: 45, tw: 1 }); }
  function puff(x, y) { for (let i = 0; i < 7; i++) steam.push({ x: x + R(-2, 2), y, vx: R(-4, 4), vy: R(-34, -20), r: R(1.5, 3.5), t: -i * .1, life: R(.9, 1.5) }); }
  function wipe() { petals.length = 0; }

  function explode(x, y, kind, col, k = 1) {
    const S = Math.min(W, H * .56) / 390 * k, n = calm ? 26 : 96 * q | 0; flash = Math.max(flash, .06 * k); spark(x, y, 0, 0, '#fff3cf', .3, 9 * k, { g: 0 });
    if (kind === 'heart') for (let i = 0; i < n; i++) { const a = i / n * 6.283, hx = 16 * Math.sin(a) ** 3, hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); spark(x, y, hx * 9.5 * S, hy * 9.5 * S, i % 3 ? '#ff5470' : '#ffd0d6', R(1.5, 1.9), 1.15, { g: 26, d: .975, tw: 1 }); }
    else if (kind === 'ring') { for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283; spark(x, y, Math.cos(a) * 190 * S, Math.sin(a) * 190 * S * .5, col, 1.4, 1, { d: .975 }); } for (let i = 0; i < 26; i++) { const a = R(0, 6.3), v = R(20, 90) * S; spark(x, y, Math.cos(a) * v, Math.sin(a) * v, '#ffe9b8', 1.3, .8, { tw: 1 }); } }
    else if (kind === 'willow') for (let i = 0; i < n; i++) { const a = R(0, 6.3), v = R(60, 190) * S; spark(x, y, Math.cos(a) * v, Math.sin(a) * v - 30, i % 4 ? '#ffcf5c' : '#fff3cf', R(1.9, 2.9), .8, { g: 85, d: .97, trail: 1 }); }
    else { const col2 = pick(FIRE); for (let i = 0; i < n; i++) { const a = R(0, 6.3), v = Math.sqrt(R(.12, 1)) * 215 * S; spark(x, y, Math.cos(a) * v, Math.sin(a) * v, i % 5 ? col : col2, R(1.1, 1.9), .85, { d: .974, tw: i % 4 === 0 }); } }
  }
  function firework(x, y, o = {}) {
    const col = o.col || pick(FIRE), kind = o.kind || pick(['peony', 'peony', 'willow', 'ring', 'heart']), T = o.rise || .5;
    rockets.push({ x0: x + R(-40, 40), x, y0: o.from || H * .72, y, t: -(o.delay || 0), T, col, kind, k: o.k || 1, cb: o.cb });
  }
  /* sparks fly out and settle into a word written in the sky */
  const words = {};
  function letters(text) {                       // read once, ahead of time, so the show never pauses
    if (words[text]) return words[text];
    const s = document.createElement('canvas'); s.width = 700; s.height = 420; const x = s.getContext('2d', { willReadFrequently: true });
    const [w, path] = URDU[text], z = Math.min(.3, 640 / w); x.translate(350 - w * z / 2, 260); x.scale(z, z); x.fillStyle = '#fff'; x.fill(new Path2D(path));
    const d = x.getImageData(0, 0, 700, 420).data, pts = []; let a = 700, b = 0, t = 420, e = 0;
    for (let j = 0; j < 420; j += 5) for (let i = 0; i < 700; i += 5) if (d[(j * 700 + i) * 4 + 3] > 120) { pts.push([i + R(-2.4, 2.4), j + R(-2.4, 2.4)]); a = Math.min(a, i); b = Math.max(b, i); t = Math.min(t, j); e = Math.max(e, j); }
    return words[text] = { pts, a, b, t, e };
  }
  /* some sparks fly in, then the finished word glows from four ready-made pictures that twinkle in turn.
     Thousands of loose sparks would stutter on a phone; four pictures never do */
  let signs = [], made = {}, soon = [];
  function plan(text, cx, cy, maxW, maxH, col) { // the four pictures are painted while she reads the question
    const id = [text, W, H].join(); if (made[id]) return made[id];
    const { pts, a, b, t, e } = letters(text);
    const z = Math.min(maxW / (b - a), maxH / (e - t)), at = ([i, j]) => [cx + (i - (a + b) / 2) * z, cy + (j - (t + e) / 2) * z];
    const s = made[id] = { pts: pts.map(at), x: cx - maxW / 2 - 12, y: cy - maxH / 2 - 12, w: maxW + 24, h: maxH + 24, col, pics: [] };
    for (let i = 0; i < 4; i++) soon.push(s); return s;
  }
  function word(text, cx, cy, maxW, maxH, col, stay = 5) {
    const s = plan(text, cx, cy, maxW, maxH, col), pts = s.pts;
    const fly = Math.min(1, 420 * (.5 + q / 2) / pts.length);
    for (const p of pts) { if (Math.random() > fly) continue; const an = R(0, 6.3), v = R(80, 300), [x, y] = p; spark(cx, cy, Math.cos(an) * v, Math.sin(an) * v, Math.random() < .2 ? '#ffffff' : col, 2.1, .62, { hx: x, hy: y, stay: 9, tw: 1 }); }
    signs.push(Object.assign({}, s, { t: 0, stay }));
    return pts.length;
  }
  function bake(s) {                             // one picture per frame, so the work is never felt
    const k = s.pics.length, c = document.createElement('canvas'), S = 1.5; c.width = s.w * S; c.height = s.h * S; const x = c.getContext('2d'); x.scale(S, S);
    for (let i = k; i < s.pts.length; i += 4) { const [px, py] = s.pts[i], star = i % 11 === 0, z = star ? 5.5 : 4.4; x.globalAlpha = star ? .9 : .62; x.drawImage(star ? dot('#ffffff') : ember(s.col), px - s.x - z / 2, py - s.y - z / 2, z, z); }
    s.pics.push(c); g.globalAlpha = .01; g.drawImage(c, 0, 0, 2, 2); g.globalAlpha = 1;
  }
  function drawSigns(dt) {
    if (soon.length) bake(soon.shift());
    signs = signs.filter(s => {
      s.t += dt;
      const left = s.stay + .9 - s.t; if (left < 0) return 0;
      if (left < .9 && !s.fell) { s.fell = 1; for (let i = 0; i < 70; i++) { const [x, y] = pick(s.pts); spark(x, y, R(-20, 20), R(-10, 40), s.col, R(.8, 1.5), .7, { tw: 1 }); } }
      const al = Math.min(1, Math.max(0, (s.t - 1.15) / .6)) * Math.min(1, left / .9);
      if (al > 0) s.pics.forEach((c, i) => { g.globalAlpha = al * (.76 + .24 * Math.sin(s.t * 7 + i * 1.57)); g.drawImage(c, s.x, s.y, s.w, s.h); });
      return 1;
    }); g.globalAlpha = 1;
  }
  function hideWords() { signs.forEach(s => { s.stay = Math.min(s.stay, s.t); }); }
  function ambient(kind) { amb = kind; }
  function clear() { rockets = []; hideWords(); sparks.forEach(s => { s.life = Math.min(s.life, s.t + .3); }); }

  function tick(ms) {
    const gap = ms - last, dt = Math.min(.1, gap / 1000 || .016); last = ms;
    slow = slow * .94 + Math.min(gap, 120) * .06; if (sparks.length > 60) q = slow > 30 ? Math.max(.3, q - .01) : Math.min(1, q + .003);
    if (q < .55 && !low) { low = true; size(); }                  // a weak phone gets a lighter canvas, once
    const idle = !petals.length && !sparks.length && !rockets.length && !steam.length && !signs.length && !soon.length && flash <= .005;
    if (idle && blank && !amb) return requestAnimationFrame(tick);   // nothing in the air: save her battery
    blank = idle; const drag = {}, damp = d => drag[d] || (drag[d] = d ** (dt * 60)), settle = .02 ** dt;
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    if (amb && !calm && (ambT -= dt) < 0) { ambT = R(.25, .7); petal(amb, R(-20, W), -20, R(-10, 22), R(28, 60)); }
    if (flash > .005) { g.fillStyle = `rgba(255,226,170,${flash})`; g.fillRect(0, 0, W, H); flash *= .86; }
    steam = steam.filter(p => { p.t += dt; if (p.t < 0) return 1; const k = p.t / p.life; if (k > 1) return 0; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = .2 * Math.sin(k * 3.14); g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x, p.y, p.r * (1 + k * 1.6), 0, 6.3); g.fill(); return 1; });
    g.globalAlpha = 1;
    petals = petals.filter(p => {
      p.t += dt; p.vx += (Math.sin(p.t * 1.7) * 26 + wind - p.vx) * dt * 1.4; p.vy += (62 - p.vy) * dt * 1.5; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.f += p.vf * dt;
      if (p.y > H + 30) return 0; if (p.o && (p.o -= dt * 2.4) <= 0) return 0; g.globalAlpha = p.o || 1;
      const co = Math.cos(p.r), si = Math.sin(p.r), fl = .25 + .75 * Math.abs(Math.cos(p.f)); g.setTransform(D * co * p.s, D * si * p.s, -D * si * p.s * fl, D * co * p.s * fl, p.x * D, p.y * D); g.drawImage(p.i, -32, -32); return 1;
    }); g.globalAlpha = 1;
    g.setTransform(D, 0, 0, D, 0, 0); g.globalCompositeOperation = 'lighter';
    rockets = rockets.filter(r => {
      r.t += dt; if (r.t < 0) return 1; const k = Math.min(1, r.t / r.T), e = 1 - (1 - k) ** 2, x = r.x0 + (r.x - r.x0) * e, y = r.y0 + (r.y - r.y0) * e;
      for (let i = 0; i < 2; i++) spark(x, y, R(-10, 10), R(20, 60), '#ffcf5c', R(.2, .45), .5);
      if (k >= 1) { explode(r.x, r.y, r.kind, r.col, r.k); r.cb && r.cb(); return 0; } return 1;
    });
    drawSigns(dt); const lines = {};
    sparks = sparks.filter(p => {
      p.t += dt; const k = p.t / p.life; if (k >= 1) return 0;
      let al = k < .6 ? 1 : (1 - k) / .4;
      if (p.hx && p.t < p.stay) { p.vx *= settle; p.vy *= settle; const pull = 1 - Math.exp(-dt * 7 * Math.max(0, p.t - .35)); p.x += (p.hx - p.x) * pull; p.y += (p.hy - p.y) * pull; al = 1; }   // same speed on any phone
      else { const f = damp(p.d); p.vx *= f; p.vy = p.vy * f + p.g * dt; }
      const ox = p.x, oy = p.y; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.tw) al *= .6 + .4 * Math.sin(p.t * 26 + ox);
      if (!p.hx && al > .25 && !low) { const l = lines[p.col] || (lines[p.col] = new Path2D()); l.moveTo(p.x - p.vx * (p.trail ? .24 : .13), p.y - p.vy * (p.trail ? .24 : .13)); l.lineTo(p.x, p.y); }
      const s = 8.5 * p.sz * (p.hx ? 1.05 : 1); g.globalAlpha = Math.max(0, al); g.drawImage(dot(p.col), p.x - s / 2, p.y - s / 2, s, s); return 1;
    });
    g.globalAlpha = .5; g.lineWidth = 1.2; for (const c in lines) { g.strokeStyle = c; g.stroke(lines[c]); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; requestAnimationFrame(tick);
  }
  size(); requestAnimationFrame(tick);
  return { shower, burst, sweep, glitter, puff, wipe, firework, word, plan, hideWords, ambient, clear, calm, set wind(v) { wind = v; }, get quality() { return q; }, get W() { return W; }, get H() { return H; }, get n() { return sparks.length + petals.length; } };
})();
