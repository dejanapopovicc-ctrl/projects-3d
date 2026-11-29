const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s) => document.querySelector(s);
const GLOW = '#6fe6d8', LAMP = '#ffb347';
const rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const gs = () => window.gsap;


/* ---- sound: all synthesised in the browser, no audio files ---- */
const SND = (() => {
  let ac, out, send, noise, humO, humG, drG, on = true;
  try { on = localStorage.getItem('hk-snd') !== '0'; } catch (e) { /* storage blocked */ }
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return true; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    ac = new C(); out = ac.createGain(); out.gain.value = on ? 0.85 : 0;
    const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
    // cave echo: a delay that feeds back through a low-pass filter
    const dl = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter();
    dl.delayTime.value = 0.27; fb.gain.value = 0.42; lp.type = 'lowpass'; lp.frequency.value = 1700;
    send = ac.createGain(); send.gain.value = 1; send.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  const ready = () => on && init();
  function tone(f, o = {}) {
    if (!ready()) return;
    const t0 = ac.currentTime + (o.t || 0), dur = o.dur || 0.6, v = o.vol == null ? 0.2 : o.vol;
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + (o.att || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(out);
    if (o.echo !== 0) { const e = ac.createGain(); e.gain.value = o.echo == null ? 0.5 : o.echo; g.connect(e); e.connect(send); }
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  function hiss(o = {}) {
    if (!ready()) return;
    const t0 = ac.currentTime + (o.t || 0), dur = o.dur || 0.4, v = o.vol == null ? 0.1 : o.vol;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noise; src.loop = true; f.type = o.type || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.from || 2000, t0); f.frequency.exponentialRampToValueAtTime(o.to || o.from || 2000, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + (o.att || 0.02)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(out);
    if (o.echo) { const e = ac.createGain(); e.gain.value = o.echo; g.connect(e); e.connect(send); }
    src.start(t0, Math.random()); src.stop(t0 + dur + 0.05);
  }
  const REGION = [
    () => { tone(392, { dur: 2.4, vol: 0.2 }); tone(588, { dur: 1.6, vol: 0.06 }); tone(98, { dur: 0.5, vol: 0.3, echo: 0.2 }); },                       // Crossroads: stone bell and a footstep
    () => { hiss({ from: 2600, to: 5200, q: 1.4, dur: 0.55, vol: 0.12 }); tone(523, { t: 0.1, dur: 0.5, vol: 0.1, type: 'triangle' }); tone(659, { t: 0.26, dur: 0.6, vol: 0.09, type: 'triangle' }); }, // Greenpath: leaves and soft plucks
    () => { tone(170, { to: 560, dur: 0.32, vol: 0.26, echo: 0.2 }); tone(230, { t: 0.2, to: 700, dur: 0.3, vol: 0.18, echo: 0.2 }); hiss({ t: 0.5, from: 900, to: 300, dur: 0.15, vol: 0.12 }); }, // Fungal Wastes: bounce
    () => { [1319, 1568, 1976, 2349, 1760].forEach((f, i) => { tone(f, { t: i * 0.09, dur: 1.5, vol: 0.09 }); tone(f * 2.76, { t: i * 0.09, dur: 0.5, vol: 0.025 }); }); }, // Crystal Peak: glass chimes
    () => { tone(55, { dur: 2.2, vol: 0.32, att: 0.3, echo: 0.2 }); tone(82.4, { dur: 2, vol: 0.14, type: 'triangle', att: 0.4, echo: 0.2 }); for (let i = 0; i < 6; i++) hiss({ t: 0.25 + Math.random() * 1.2, type: 'highpass', from: 4200, dur: 0.035, vol: 0.08, att: 0.004 }); }, // Deepnest: drone and skittering
    () => { hiss({ from: 6500, to: 3800, q: 0.7, dur: 1.7, vol: 0.09, att: 0.25 }); tone(196, { t: 0.15, dur: 3, vol: 0.24 }); tone(470, { t: 0.15, dur: 1.8, vol: 0.06 }); }, // City of Tears: rain and a toll
  ];
  return {
    get on() { return on; },
    unlock() { if (on) init(); },
    toggle() {
      on = !on; try { localStorage.setItem('hk-snd', on ? '1' : '0'); } catch (e) { /* ignore */ }
      if (on && init()) { out.gain.setTargetAtTime(0.85, ac.currentTime, 0.05); tone(660, { dur: 0.25, vol: 0.12 }); }
      else if (ac) { out.gain.setTargetAtTime(0, ac.currentTime, 0.05); this.drone(false); this.hold(0); }
      return on;
    },
    region(i) { REGION[i] && REGION[i](); },
    start() { hiss({ from: 500, to: 3200, q: 0.9, dur: 0.4, vol: 0.1 }); tone(330, { to: 660, dur: 0.5, vol: 0.14 }); this.drone(true); },
    ping(near) { tone(700 + near * 500, { dur: 0.16, vol: 0.03 + near * 0.07, echo: 0.3 }); },
    hold(p) {
      if (!on || !ac) return;
      if (!humO) {
        humO = ac.createOscillator(); humG = ac.createGain(); humO.type = 'triangle'; humG.gain.value = 0;
        humO.connect(humG); humG.connect(out); humO.start();
      }
      humO.frequency.setTargetAtTime(220 + 440 * p, ac.currentTime, 0.05); humG.gain.setTargetAtTime(p > 0 ? 0.05 + 0.06 * p : 0, ac.currentTime, 0.06);
    },
    found() { [523, 659, 784, 1047].forEach((f, i) => tone(f, { t: i * 0.07, dur: 0.7, vol: 0.12 })); tone(262, { dur: 0.6, vol: 0.12, echo: 0.2 }); },
    win() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { t: i * 0.11, dur: 1.5, vol: 0.12, echo: 0.7 })); tone(196, { dur: 2, vol: 0.14 }); },
    lose() { tone(220, { to: 90, dur: 1.3, vol: 0.2, type: 'triangle' }); hiss({ type: 'lowpass', from: 900, to: 90, q: 0.7, dur: 0.9, vol: 0.14 }); },
    drone(go) {
      if (!ac) return;
      if (go && on && !drG) {
        drG = ac.createGain(); drG.gain.value = 0; drG.connect(out);
        [55, 82.6, 110.5].forEach((f, i) => { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = ac.createGain(); g.gain.value = [0.5, 0.35, 0.15][i]; o.connect(g); g.connect(drG); o.start(); });
        drG.gain.setTargetAtTime(0.07, ac.currentTime, 0.6);
      } else if (!go && drG) { const d = drG; drG = null; d.gain.setTargetAtTime(0, ac.currentTime, 0.3); setTimeout(() => d.disconnect(), 2500); }
    },
  };
})();
const sbtn = $('#snd');
function sndUi() { sbtn.setAttribute('aria-pressed', SND.on); sbtn.setAttribute('aria-label', SND.on ? 'Sound on. Turn off' : 'Sound off. Turn on'); sbtn.classList.toggle('off', !SND.on); }
sbtn.onclick = () => { SND.toggle(); sndUi(); }; sndUi();

/* ---- canvas helpers ---- */
const stages = [];
function stage(canvas, build) {
  const st = { canvas, visible: false, w: 1, h: 1 };
  const fit = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    st.w = canvas.clientWidth || 300; st.h = canvas.clientHeight || 200;
    canvas.width = st.w * d; canvas.height = st.h * d;
    st.x = canvas.getContext('2d'); st.x.setTransform(d, 0, 0, d, 0, 0);
    build(st);
  };
  new ResizeObserver(fit).observe(canvas); fit();
  new IntersectionObserver((e) => { st.visible = e[0].isIntersecting; }, { rootMargin: '60px' }).observe(canvas);
  stages.push(st); return st;
}
let last = performance.now();
(function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  for (const s of stages) if (s.visible && s.draw) s.draw(dt, now / 1000);
  requestAnimationFrame(loop);
})(last);

/* ---- cave scene ---- */
function ridge(r, n, lo, hi) { return Array.from({ length: n }, () => lo + r() * (hi - lo)); }
function makeCave(st, seed) {
  const r = rng(seed), n = Math.ceil(st.w / 38) + 6;
  st.layers = [0, 1, 2].map((i) => ({ top: ridge(r, n, 0.04 + i * 0.03, 0.2 + i * 0.07), bot: ridge(r, n, 0.04 + i * 0.03, 0.16 + i * 0.06), c: ['#12212c', '#1a2f40', '#264460'][i] }));
  st.spores = Array.from({ length: 36 }, () => ({ x: r() * st.w, y: r() * st.h, s: 0.6 + r() * 1.8, p: r() * 6 }));
}
function drawCave(st, t, px) {
  const { x, w, h } = st;
  const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#12202c'); bg.addColorStop(1, '#16303a');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  st.layers.forEach((L, i) => {
    const ox = (px - 0.5) * 36 * (i + 1) - 20, step = 38, k = i + 1;
    x.fillStyle = L.c; x.beginPath(); x.moveTo(-60, 0);
    L.top.forEach((v, j) => x.lineTo(j * step + ox + (j % 2 ? 0 : 10), v * h * (0.7 + 0.3 * Math.sin(j * 1.7))));
    x.lineTo(w + 80, 0); x.fill();
    x.beginPath(); x.moveTo(-60, h);
    L.bot.forEach((v, j) => x.lineTo(j * step + ox + (j % 2 ? 10 : 0), h - v * h * (0.7 + 0.3 * Math.cos(j * 1.3))));
    x.lineTo(w + 80, h); x.fill();
    void k;
  });
  x.fillStyle = GLOW;
  st.spores.forEach((s) => {
    const a = 0.25 + 0.35 * Math.sin(t * 1.2 + s.p);
    const yy = reduce ? s.y : (s.y - t * 6 * s.s + h * 10) % h;
    x.globalAlpha = a; x.beginPath(); x.arc(s.x + (reduce ? 0 : Math.sin(t * 0.5 + s.p) * 10), yy, s.s, 0, 6.3); x.fill();
  });
  x.globalAlpha = 1;
}
function glyph(x, type, cx, cy, s, color, alpha, lw = 2.4) {
  x.save(); x.translate(cx, cy); x.strokeStyle = color; x.lineWidth = lw; x.lineCap = 'round'; x.globalAlpha = alpha; x.beginPath();
  if (type === 0) { for (let a = 0; a < 12.5; a += 0.2) { const rr = (a / 12.5) * s; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } }
  else if (type === 1) { x.moveTo(-s, 0); x.quadraticCurveTo(0, -s * 0.9, s, 0); x.quadraticCurveTo(0, s * 0.9, -s, 0); x.moveTo(s * 0.28, 0); x.arc(0, 0, s * 0.28, 0, 6.3); }
  else if (type === 2) { x.arc(0, 0, s, Math.PI, 0); x.lineTo(-s, 0); x.moveTo(0, 0); x.lineTo(0, s); }
  else if (type === 3) { x.moveTo(-s, s * 0.6); x.quadraticCurveTo(-s * 0.2, -s, s, -s * 0.6); x.quadraticCurveTo(s * 0.4, s, -s, s * 0.6); }
  else if (type === 4) { x.arc(0, 0, s, 0, 6.3); x.moveTo(s * 0.55, 0); x.arc(0, 0, s * 0.55, 0, 6.3); }
  else if (type === 5) { x.moveTo(0, s); x.lineTo(0, -s); x.moveTo(0, 0); x.lineTo(-s * 0.8, -s * 0.8); x.moveTo(0, 0); x.lineTo(s * 0.8, -s * 0.8); }
  else { x.moveTo(-s, 0); x.lineTo(s, 0); x.moveTo(0, -s); x.lineTo(0, s); x.moveTo(-s * 0.7, -s * 0.7); x.lineTo(s * 0.7, s * 0.7); }
  x.stroke(); x.restore();
}
function darkness(st, lx, ly, r) {
  const { x, w, h } = st;
  const warm = x.createRadialGradient(lx, ly, 0, lx, ly, r); warm.addColorStop(0, 'rgba(255,179,71,.16)'); warm.addColorStop(1, 'rgba(255,179,71,0)');
  x.fillStyle = warm; x.fillRect(0, 0, w, h);
  const g = x.createRadialGradient(lx, ly, r * 0.12, lx, ly, r);
  g.addColorStop(0, 'rgba(4,6,9,0)'); g.addColorStop(0.55, 'rgba(4,6,9,.38)'); g.addColorStop(1, 'rgba(4,6,9,.93)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
}
function lamp(x, lx, ly) {
  x.fillStyle = LAMP; x.globalAlpha = 0.95; x.beginPath(); x.arc(lx, ly, 5, 0, 6.3); x.fill();
  x.globalAlpha = 0.3; x.beginPath(); x.arc(lx, ly, 12, 0, 6.3); x.fill(); x.globalAlpha = 1;
}
function pointer(canvas, st, lift = 0) {
  const p = { x: null, y: null, nx: 0.5 };
  const mv = (e) => { const b = canvas.getBoundingClientRect(); p.x = e.clientX - b.left; p.y = e.clientY - b.top - (e.pointerType === 'touch' ? lift : 0); p.nx = p.x / b.width; };
  canvas.addEventListener('pointermove', mv); canvas.addEventListener('pointerdown', mv);
  canvas.addEventListener('pointerleave', () => { p.x = null; });
  return p;
}

/* ---- hero ---- */
const heroC = $('#c-hero'); let hg = [];
const hero = stage(heroC, (st) => {
  makeCave(st, 7); const r = rng(11);
  hg = Array.from({ length: 6 }, (_, i) => ({ x: (0.3 + r() * 0.65) * st.w, y: (0.28 + r() * 0.44) * st.h, t: i % 7, s: 18 + r() * 14 }));
  st.lx = st.w * 0.7; st.ly = st.h * 0.45;
});
const hp = pointer(heroC, hero);
hero.draw = (dt, t) => {
  const { x, w, h } = hero, wide = innerWidth >= 900;
  const tx = hp.x != null ? hp.x : w * (wide ? 0.72 : 0.5) + (reduce ? 0 : Math.sin(t * 0.5) * w * 0.16);
  const ty = hp.y != null ? hp.y : h * 0.45 + (reduce ? 0 : Math.cos(t * 0.35) * h * 0.14);
  hero.lx += (tx - hero.lx) * 0.12; hero.ly += (ty - hero.ly) * 0.12;
  const r = Math.min(w, h * 1.4) * 0.56;
  drawCave(hero, t, hp.x != null ? hp.nx : 0.5 + (reduce ? 0 : Math.sin(t * 0.5) * 0.15));
  hg.forEach((g) => { const d = Math.hypot(g.x - hero.lx, g.y - hero.ly); glyph(x, g.t, g.x, g.y, g.s, GLOW, Math.max(0, 1 - d / (r * 0.95)) * 0.9); });
  darkness(hero, hero.lx, hero.ly, r); lamp(x, hero.lx, hero.ly);
};

/* ---- lantern hunt game ---- */
const hc = $('#c-hunt'); let pulse = 0, items = [], run = false, found = 0, left = 50, lx = 0, ly = 0, over = false;
const keys = {};
const hunt = stage(hc, (st) => { makeCave(st, 23); lx = lx || st.w / 2; ly = ly || st.h / 2; if (!run) placeGlyphs(st); });
const gp = pointer(hc, hunt, 64);
function placeGlyphs(st) {
  const r = rng(Math.floor(Math.random() * 99999) + 1), m = 50;
  items = Array.from({ length: 7 }, (_, i) => ({ x: m + r() * (st.w - 2 * m), y: m + r() * (st.h - 2 * m), t: i, hold: 0, on: false, s: 20 }));
}
function hud() { $('#fd').textContent = found; $('#tm').textContent = Math.ceil(left); }
function finish(win) {
  run = false; SND.drone(false); SND.hold(0); win ? SND.win() : SND.lose(); hc.classList.remove('playing'); $('#ot').textContent = win ? 'You found the way' : 'The light went out';
  $('#op').textContent = win ? 'All seven carvings found with ' + Math.ceil(left) + ' seconds to spare. The real caverns are far bigger.' : 'You found ' + found + ' of 7. The dark is patient, so try again.';
  $('#go').textContent = 'Go again'; $('#ov').hidden = false;
}
$('#go').onclick = () => { SND.unlock(); SND.start(); pulse = 0; placeGlyphs(hunt); found = 0; left = 50; run = true; hc.classList.add('playing'); $('#ov').hidden = true; hud(); hc.focus({ preventScroll: true }); };
addEventListener('keydown', (e) => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && document.activeElement === hc) { keys[e.key] = 1; e.preventDefault(); } });
addEventListener('keyup', (e) => { delete keys[e.key]; });
hunt.draw = (dt, t) => {
  const { x, w, h } = hunt;
  if (Object.keys(keys).length) { lx += ((keys.ArrowRight || 0) - (keys.ArrowLeft || 0)) * 320 * dt; ly += ((keys.ArrowDown || 0) - (keys.ArrowUp || 0)) * 320 * dt; lx = Math.max(0, Math.min(w, lx)); ly = Math.max(0, Math.min(h, ly)); }
  else if (gp.x != null) { lx += (gp.x - lx) * 0.25; ly += (gp.y - ly) * 0.25; }
  if (run) { left -= dt; if (left <= 0) { left = 0; hud(); finish(false); } }
  const r = run ? 80 + 150 * (left / 50) : 220;
  drawCave(hunt, t, lx / w);
  items.forEach((g) => {
    const d = Math.hypot(g.x - lx, g.y - ly);
    if (run && !g.on) { if (d < 40) { g.hold += dt; if (g.hold > 0.45) { g.on = true; found++; hud(); if (gs() && !reduce) gs().fromTo('#fd', { scale: 1.8 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' }); if (found === 7) finish(true); else SND.found(); } } else g.hold = Math.max(0, g.hold - dt); }
    const vis = g.on ? 1 : Math.max(0, 1 - d / (r * 0.85)) * 0.55;
    glyph(x, g.t, g.x, g.y, g.s, g.on ? LAMP : GLOW, vis, g.on ? 3.4 : 2.4);
    if (!g.on && g.hold > 0) { x.strokeStyle = LAMP; x.lineWidth = 3; x.globalAlpha = 0.9; x.beginPath(); x.arc(g.x, g.y, 30, -1.57, -1.57 + 6.28 * (g.hold / 0.45)); x.stroke(); x.globalAlpha = 1; }
  });
  if (run) {
    let near = 1e9, prog = 0;
    items.forEach((g) => { if (g.on) return; near = Math.min(near, Math.hypot(g.x - lx, g.y - ly)); if (g.hold > prog) prog = g.hold; });
    SND.hold(prog / 0.45);
    pulse -= dt;
    if (near < 280 && pulse <= 0) { const k = 1 - near / 280; SND.ping(k); pulse = 0.2 + (1 - k) * 0.9; }
  }
  darkness(hunt, lx, ly, r); lamp(x, lx, ly);
};

/* ---- sketchbook ---- */
const CR = [
  { n: 'Forgotten Crossroads', d: 'Candlelit blue stone with paths running off in every direction. Most journeys begin here, and many end up passing back through.', svg: '<path d="M10 70V40a50 40 0 0 1 100 0v30z" fill="#1a2f40"/><path d="M34 70V46a26 24 0 0 1 52 0v24z" fill="#0a1118"/><circle cx="60" cy="30" r="4" fill="#ffb347"/>' },
  { n: 'Greenpath', d: 'A lush cavern of green walls, mossy valleys and broad lakes of acid. The leaves here have a way of biting back.', svg: '<path d="M20 64C30 30 60 18 100 20 96 56 62 70 20 64z" fill="#3f8f5a"/><path d="M24 62C46 46 66 34 94 24" stroke="#0a1118" stroke-width="3" fill="none"/>' },
  { n: 'Fungal Wastes', d: 'Damp, dark and thick with mushrooms. Some of the caps make good trampolines, if you can read the bounce.', svg: '<path d="M20 48a40 30 0 0 1 80 0z" fill="#c8895a"/><circle cx="46" cy="38" r="4" fill="#ece6d3"/><circle cx="72" cy="34" r="5" fill="#ece6d3"/><rect x="52" y="48" width="16" height="22" rx="7" fill="#ece6d3"/>' },
  { n: 'Crystal Peak', d: 'Pink gems line the walls of this mine. Watch where the beams point, because the crystals do more than sparkle.', svg: '<path d="M30 70L46 24l16 46zM58 70l18-52 18 52zM12 70l12-28 12 28z" fill="#d779c4"/><path d="M46 24l8 46M76 18l8 52" stroke="#f3b6e6" stroke-width="2"/>' },
  { n: 'Deepnest', d: 'A pitch-black maze far below. Your lantern is the only thing between you and whatever is watching from the web.', svg: '<circle cx="60" cy="40" r="26" fill="none" stroke="#ece6d3" stroke-width="2"/><circle cx="60" cy="40" r="14" fill="none" stroke="#ece6d3" stroke-width="2"/><path d="M60 14v52M34 40h52M42 22l36 36M78 22L42 58" stroke="#ece6d3" stroke-width="2"/>' },
  { n: 'City of Tears', d: 'The capital of the kingdom, soaked by endless rain. Its sewers, the Royal Waterways, run underneath.', svg: '<path d="M16 70V36l12-10 12 10v34zM48 70V22l12-12 12 12v48zM80 70V40l12-8 10 8v30z" fill="#1a2f40"/><path d="M30 8v8M60 4v8M92 12v8M20 14v8M76 6v8" stroke="#6fe6d8" stroke-width="2" stroke-linecap="round"/>' },
];
const box = $('#crits');
CR.forEach((c, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'crit'; b.setAttribute('aria-pressed', 'false');
  b.innerHTML = '<svg viewBox="0 0 120 80" aria-hidden="true">' + c.svg + '</svg>' + c.n;
  b.onclick = () => {
    SND.region(i);
    [...box.children].forEach((x) => x.setAttribute('aria-pressed', x === b));
    $('#nn').textContent = c.n; $('#nd').textContent = c.d;
    if (gs() && !reduce) gs().fromTo('#note', { y: 10, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.3 });
  };
  box.appendChild(b);
});
