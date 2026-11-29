const $ = (s) => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gs = () => window.gsap;

/* ---- game rules (pure) ---- */
const COL = { meadow: '#9CCB6E', forest: '#2E6B47', grain: '#E7B84A', water: '#55A7CF', village: '#DDD6C2' };
const TYPES = ['meadow', 'forest', 'grain', 'water', 'village'];
const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
const GOAL = 22, STACK = 15, RADIUS = 3;
const K = (q, r) => q + ',' + r;
const DIST = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
function makeTile(rnd) {
  const n = rnd() < 0.35 ? 3 : 2, types = [];
  while (types.length < n) { const t = TYPES[Math.floor(rnd() * 5)]; if (!types.includes(t)) types.push(t); }
  const cuts = n === 2 ? [0, 1 + Math.floor(rnd() * 5)] : [0, 1 + Math.floor(rnd() * 2), 3 + Math.floor(rnd() * 2)];
  const e = [];
  for (let i = 0; i < 6; i++) { let g = 0; cuts.forEach((c, k) => { if (i >= c) g = k; }); e.push(types[g]); }
  const s = Math.floor(rnd() * 6);
  return e.map((_, i) => e[(i + s) % 6]);
}
const edgesOf = (t, rot) => Array.from({ length: 6 }, (_, i) => t[(i - rot + 6) % 6]);
function matches(placed, q, r, E) {
  let n = 0;
  DIRS.forEach(([dq, dr], i) => { const nb = placed.get(K(q + dq, r + dr)); if (nb && nb.e[(i + 3) % 6] === E[i]) n++; });
  return n;
}
function freeSlots(placed) {
  const s = new Map();
  placed.forEach((p) => DIRS.forEach(([dq, dr]) => { const q = p.q + dq, r = p.r + dr, k = K(q, r); if (!placed.has(k) && DIST(q, r) <= RADIUS) s.set(k, { q, r }); }));
  return [...s.values()].sort((a, b) => a.r - b.r || a.q - b.q);
}

/* ---- sound: synthesised in the browser, no audio files ---- */
const SND = (() => {
  let ac, out, send, noise, on = true;
  try { on = localStorage.getItem('dk-snd') !== '0'; } catch (e) { /* storage blocked */ }
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return true; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    ac = new C(); out = ac.createGain(); out.gain.value = on ? 0.8 : 0;
    const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
    const dl = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter();
    dl.delayTime.value = 0.18; fb.gain.value = 0.3; lp.type = 'lowpass'; lp.frequency.value = 2400;
    send = ac.createGain(); send.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  const ready = () => on && init();
  function tone(f, o = {}) {
    if (!ready()) return;
    const t0 = ac.currentTime + (o.t || 0), dur = o.dur || 0.4, v = o.vol == null ? 0.18 : o.vol;
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(out);
    const e = ac.createGain(); e.gain.value = o.echo == null ? 0.35 : o.echo; g.connect(e); e.connect(send);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  function tap(t = 0) {
    if (!ready()) return;
    const t0 = ac.currentTime + t, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noise; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.2;
    g.gain.setValueAtTime(0.22, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
    src.connect(f); f.connect(g); g.connect(out); src.start(t0, Math.random()); src.stop(t0 + 0.1);
  }
  const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  return {
    get on() { return on; },
    unlock() { if (on) init(); },
    toggle() {
      on = !on; try { localStorage.setItem('dk-snd', on ? '1' : '0'); } catch (e) { /* ignore */ }
      if (on && init()) { out.gain.setTargetAtTime(0.8, ac.currentTime, 0.05); tone(660, { dur: 0.2, vol: 0.1 }); }
      else if (ac) out.gain.setTargetAtTime(0, ac.currentTime, 0.05);
      return on;
    },
    turn() { tone(420, { to: 520, dur: 0.09, vol: 0.07, type: 'triangle', echo: 0.1 }); },
    place() { tap(); tone(180, { to: 120, dur: 0.16, vol: 0.2, type: 'triangle', echo: 0.15 }); },
    match(n) { for (let i = 0; i < Math.min(n, 4); i++) tone(NOTES[(i * 2 + n) % NOTES.length], { t: 0.08 + i * 0.09, dur: 0.6, vol: 0.1 }); },
    finish(win) {
      if (win) [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, { t: i * 0.12, dur: 1.4, vol: 0.12, echo: 0.5 }));
      else [392, 329.6].forEach((f, i) => tone(f, { t: i * 0.2, dur: 1.1, vol: 0.12, echo: 0.4 }));
    },
  };
})();
const sbtn = $('#snd');
function sndUi() { sbtn.setAttribute('aria-pressed', SND.on); sbtn.setAttribute('aria-label', SND.on ? 'Sound on. Turn off' : 'Sound off. Turn on'); sbtn.classList.toggle('off', !SND.on); }
sbtn.onclick = () => { SND.toggle(); sndUi(); }; sndUi();

/* ---- drawing ---- */
function hrand(a, b) { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
const rad = (d) => d * Math.PI / 180;
function deco(x, type, px, py, R, seed) {
  const rr = (j) => hrand(seed, j);
  x.save(); x.lineCap = 'round';
  if (type === 'forest') {
    for (let k = 0; k < 3; k++) {
      const ox = px + (rr(k) - 0.5) * R * 0.42, oy = py + (rr(k + 9) - 0.5) * R * 0.3;
      x.fillStyle = '#1F4F33'; x.beginPath(); x.arc(ox, oy, R * 0.13, 0, 7); x.fill();
      x.fillStyle = '#3C8A5A'; x.beginPath(); x.arc(ox - R * 0.03, oy - R * 0.035, R * 0.06, 0, 7); x.fill();
    }
  } else if (type === 'grain') {
    x.strokeStyle = '#B98A1E'; x.lineWidth = Math.max(1.5, R * 0.05);
    for (let k = -1; k <= 1; k++) { x.beginPath(); x.moveTo(px - R * 0.2, py + k * R * 0.1); x.quadraticCurveTo(px, py + k * R * 0.1 - R * 0.07, px + R * 0.2, py + k * R * 0.1); x.stroke(); }
  } else if (type === 'water') {
    x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = Math.max(1.5, R * 0.045);
    [[-0.05, -0.06], [0.07, 0.07]].forEach(([a, b]) => { x.beginPath(); x.arc(px + a * R, py + b * R, R * 0.12, rad(200), rad(340)); x.stroke(); });
  } else if (type === 'village') {
    [[-0.1, 0.02, 0.17], [0.1, -0.06, 0.13]].forEach(([a, b, w]) => {
      const hx = px + a * R, hy = py + b * R;
      x.fillStyle = '#F4EEDC'; x.fillRect(hx - w * R / 2, hy, w * R, w * R * 0.75);
      x.fillStyle = '#C9503C'; x.beginPath(); x.moveTo(hx - w * R * 0.62, hy); x.lineTo(hx, hy - w * R * 0.6); x.lineTo(hx + w * R * 0.62, hy); x.fill();
    });
  } else {
    for (let k = 0; k < 3; k++) { x.fillStyle = k === 1 ? '#F7E27A' : '#fff'; x.beginPath(); x.arc(px + (rr(k + 3) - 0.5) * R * 0.4, py + (rr(k + 7) - 0.5) * R * 0.3, R * 0.04, 0, 7); x.fill(); }
  }
  x.restore();
}
function hexPath(x, cx, cy, R) { x.beginPath(); for (let k = 0; k < 6; k++) { const a = rad(60 * k - 30); x[k ? 'lineTo' : 'moveTo'](cx + R * Math.cos(a), cy + R * Math.sin(a)); } x.closePath(); }
function drawTile(x, cx, cy, R, E, seed, alpha = 1) {
  x.save(); x.globalAlpha = alpha; x.lineJoin = 'round';
  for (let i = 0; i < 6; i++) {
    const th = 60 * i;
    x.fillStyle = COL[E[i]]; x.strokeStyle = COL[E[i]]; x.lineWidth = 1;
    x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + R * Math.cos(rad(th - 30)), cy + R * Math.sin(rad(th - 30))); x.lineTo(cx + R * Math.cos(rad(th + 30)), cy + R * Math.sin(rad(th + 30))); x.closePath(); x.fill(); x.stroke();
  }
  for (let i = 0; i < 6; i++) deco(x, E[i], cx + R * 0.55 * Math.cos(rad(60 * i)), cy + R * 0.55 * Math.sin(rad(60 * i)), R, seed * 7 + i);
  hexPath(x, cx, cy, R); x.strokeStyle = 'rgba(14,42,32,.4)'; x.lineWidth = Math.max(1.2, R * 0.04); x.stroke();
  x.restore();
}

/* ---- the board toy ---- */
const cv = $('#c-board'), cx = cv.getContext('2d'), nv = $('#c-next'), nx = nv.getContext('2d');
let G, W = 1, H = 1, R = 30, OX = 0, OY = 0, dpr = 1, lastType = 'mouse', raf = 0;
const pix = (q, r) => [OX + R * Math.sqrt(3) * (q + r / 2), OY + R * 1.5 * r];
function newGame() {
  const placed = new Map(), start = ['meadow', 'meadow', 'meadow', 'forest', 'forest', 'water'];
  placed.set('0,0', { q: 0, r: 0, e: start, id: 1, t: -1e9 });
  G = { placed, stack: Array.from({ length: STACK }, () => makeTile(Math.random)), rot: 0, score: 0, sel: null, pops: [], over: false, n: 2 };
  $('#res').hidden = true; hud(); draw();
}
function hud() { $('#left').textContent = G.stack.length; $('#score').textContent = G.score; $('#rot').disabled = G.over; }
function size() {
  dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  fit(true);
}
function fit(now) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const add = (q, r) => { const ux = Math.sqrt(3) * (q + r / 2), uy = 1.5 * r; x0 = Math.min(x0, ux); x1 = Math.max(x1, ux); y0 = Math.min(y0, uy); y1 = Math.max(y1, uy); };
  G && G.placed.forEach((p) => add(p.q, p.r)); G && freeSlots(G.placed).forEach((s) => add(s.q, s.r));
  if (x0 > x1) { x0 = x1 = y0 = y1 = 0; }
  const tR = Math.max(W / 12.6, Math.min(W / 6.2, H / 5.2, W / (x1 - x0 + 2.6), H / (y1 - y0 + 3)));
  
  if (now) { R = tR; OX = W / 2 + R * -(x0 + x1) / 2; OY = H / 2 + R * -(y0 + y1) / 2; return false; }
  const tX = W / 2 - tR * (x0 + x1) / 2, tY = H / 2 - tR * (y0 + y1) / 2;
  if (Math.abs(R - tR) + Math.abs(OX - tX) + Math.abs(OY - tY) < 0.4) { R = tR; OX = tX; OY = tY; return false; }
  const k = reduce ? 1 : 0.16; R += (tR - R) * k; OX += (tX - OX) * k; OY += (tY - OY) * k; return true;
}
function slotAt(ex, ey) {
  const b = cv.getBoundingClientRect(), x = (ex - b.left) * (W / b.width) - OX, y = (ey - b.top) * (H / b.height) - OY;
  let q = (Math.sqrt(3) / 3 * x - y / 3) / R, r = (2 / 3 * y) / R, s = -q - r;
  let rq = Math.round(q), rr = Math.round(r), rs = Math.round(s);
  const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
  if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs;
  return freeSlots(G.placed).find((s2) => s2.q === rq && s2.r === rr) || null;
}
const ease = (t) => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function draw() {
  const now = performance.now(); let busy = fit(false);
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
  const Rt = R * 0.97;
  G.placed.forEach((p) => {
    const [x, y] = pix(p.q, p.r), k = reduce ? 1 : Math.min(1, (now - p.t) / 320);
    if (k < 1) busy = true;
    drawTile(cx, x, y, Rt * (0.6 + 0.4 * ease(k)), p.e, p.id, Math.min(1, 0.3 + k));
  });
  if (!G.over) {
    freeSlots(G.placed).forEach((s) => {
      const [x, y] = pix(s.q, s.r); hexPath(cx, x, y, Rt * 0.9);
      cx.fillStyle = 'rgba(255,255,255,.22)'; cx.fill(); cx.setLineDash([4, 5]); cx.strokeStyle = 'rgba(31,92,58,.55)'; cx.lineWidth = 1.5; cx.stroke(); cx.setLineDash([]);
    });
    if (G.sel && G.stack.length) {
      const E = edgesOf(G.stack[0], G.rot), [x, y] = pix(G.sel.q, G.sel.r), m = matches(G.placed, G.sel.q, G.sel.r, E);
      drawTile(cx, x, y, Rt, E, 99, 0.82);
      const f = Math.round(R * 0.5); cx.font = '600 ' + f + 'px Fredoka,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      const w = f * 1.9; cx.fillStyle = '#16302B'; cx.beginPath(); cx.roundRect(x - w / 2, y - f * 0.62, w, f * 1.24, f * 0.62); cx.fill();
      cx.fillStyle = '#fff'; cx.fillText('+' + m, x, y + 1);
    }
  }
  G.pops = G.pops.filter((p) => now - p.t < 900);
  G.pops.forEach((p) => {
    const k = (now - p.t) / 900, f = Math.round(R * 0.7); busy = true;
    cx.globalAlpha = 1 - k; cx.font = '700 ' + f + 'px Fredoka,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.lineWidth = 5; cx.strokeStyle = '#fff'; cx.strokeText(p.txt, p.x, p.y - k * R); cx.fillStyle = '#16302B'; cx.fillText(p.txt, p.x, p.y - k * R); cx.globalAlpha = 1;
  });
  nx.setTransform(1, 0, 0, 1, 0, 0); nx.clearRect(0, 0, 132, 132);
  if (G.stack.length) drawTile(nx, 66, 66, 58, edgesOf(G.stack[0], G.rot), 55);
  if (busy && !raf) raf = requestAnimationFrame(() => { raf = 0; draw(); });
}
function turn() { if (G.over) return; G.rot = (G.rot + 1) % 6; SND.turn(); draw(); }
function place(s) {
  if (G.over || !s) return;
  SND.unlock();
  const E = edgesOf(G.stack[0], G.rot), m = matches(G.placed, s.q, s.r, E), [x, y] = pix(s.q, s.r);
  G.placed.set(K(s.q, s.r), { q: s.q, r: s.r, e: E, id: G.n++, t: performance.now() });
  G.stack.shift(); G.rot = 0; G.sel = null; G.score += m;
  SND.place(); if (m) { SND.match(m); G.pops.push({ x, y, t: performance.now(), txt: '+' + m }); }
  if (gs() && !reduce) gs().fromTo('#score', { scale: 1.5 }, { scale: 1, duration: 0.35, ease: 'back.out(3)' });
  if (!G.stack.length) finish();
  hud(); draw();
}
function finish() {
  G.over = true; const s = G.score, win = s >= GOAL;
  $('#rt').textContent = win ? 'An idyllic village' : s >= 16 ? 'A pretty valley' : 'A quiet start';
  $('#rp').textContent = win ? 'You scored ' + s + ' with fifteen tiles. In the real game, quests earn you more tiles, so a village can keep growing.'
    : s >= 16 ? 'You scored ' + s + '. Reach ' + GOAL + ' by putting forests beside forests and water beside water.'
    : 'You scored ' + s + '. Turn each tile before you place it. The right way round is worth a few points every time.';
  $('#res').hidden = false; $('#res').setAttribute('role', 'status'); SND.finish(win);
}
cv.addEventListener('pointerdown', (e) => { lastType = e.pointerType; });
cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || G.over) return; const s = slotAt(e.clientX, e.clientY); if ((s && s.q) !== (G.sel && G.sel.q) || (s && s.r) !== (G.sel && G.sel.r)) { G.sel = s; draw(); } });
cv.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && G.sel) { G.sel = null; draw(); } });
cv.addEventListener('click', (e) => {
  if (G.over) return;
  const s = slotAt(e.clientX, e.clientY);
  if (!s) { if (lastType !== 'mouse') { G.sel = null; draw(); } return; }
  if (lastType === 'mouse' || (G.sel && G.sel.q === s.q && G.sel.r === s.r)) place(s); else { G.sel = s; draw(); }
});
cv.addEventListener('keydown', (e) => {
  if (G.over) return;
  const sl = freeSlots(G.placed), i = G.sel ? sl.findIndex((s) => s.q === G.sel.q && s.r === G.sel.r) : -1;
  if (e.key === 'r' || e.key === 'R' || e.key === ' ') { turn(); e.preventDefault(); }
  else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { G.sel = sl[(i + 1) % sl.length]; draw(); e.preventDefault(); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { G.sel = sl[(i - 1 + sl.length) % sl.length]; draw(); e.preventDefault(); }
  else if (e.key === 'Enter' && G.sel) { place(G.sel); e.preventDefault(); }
});
$('#rot').onclick = turn; $('#nx').onclick = turn; $('#again').onclick = () => { newGame(); SND.unlock(); };
new ResizeObserver(() => { size(); if (G) draw(); }).observe(cv);
size(); newGame();

/* ---- modes ---- */
const MODES = [
  { n: 'Quick', d: 'A short, relaxed session. Good for a few quiet minutes.' },
  { n: 'Hard', d: 'For players who want to master the game and chase a better score.' },
  { n: 'Custom', d: 'Create your own rulesets and share them with other players.' },
  { n: 'Monthly', d: 'A new challenge every month.' },
  { n: 'Creative', d: 'Build without limits. The landscape is yours to shape.' },
];
const tabs = $('#tabs');
function pick(i, focus) {
  [...tabs.children].forEach((b, j) => { b.setAttribute('aria-selected', j === i); b.tabIndex = j === i ? 0 : -1; });
  $('#mn').textContent = MODES[i].n; $('#mp').textContent = MODES[i].d;
  if (focus) tabs.children[i].focus();
  if (gs() && !reduce) gs().fromTo('#pan', { y: 8, opacity: 0.5 }, { y: 0, opacity: 1, duration: 0.25 });
}
MODES.forEach((m, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'tab'; b.setAttribute('role', 'tab'); b.textContent = m.n;
  b.onclick = () => pick(i, false);
  b.onkeydown = (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { pick((i + 1) % 5, true); e.preventDefault(); } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { pick((i + 4) % 5, true); e.preventDefault(); } };
  tabs.appendChild(b);
});
pick(0, false);
