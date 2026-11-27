import * as THREE from 'three';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s) => document.querySelector(s);
const INK = 0x14212b;

/* ---------- smooth scroll (Lenis) + scroll animation (GSAP) ---------- */
const gs = window.gsap, ST = window.ScrollTrigger;
if (gs && ST) gs.registerPlugin(ST);
if (window.Lenis && gs && ST && !reduce) {
  const lenis = new window.Lenis({ lerp: 0.1 });
  lenis.on('scroll', ST.update);
  gs.ticker.add((t) => lenis.raf(t * 1000));
  gs.ticker.lagSmoothing(0);
}
if (gs && ST && !reduce) {
  gs.utils.toArray('.sec h2, .lead, .fl li, .cg > *').forEach((el) =>
    gs.from(el, { y: 28, opacity: 0, duration: 0.5, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } }));
}

/* ---------- toon look ---------- */
const grad = (() => { const t = new THREE.DataTexture(new Uint8Array([100, 175, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (c) => new THREE.MeshToonMaterial({ color: c, gradientMap: grad });
const outMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
function M(geo, color, o = 0.05) {
  const m = new THREE.Mesh(geo, typeof color === 'object' && color.isMaterial ? color : toon(color));
  if (o) { const ol = new THREE.Mesh(geo, outMat); ol.scale.setScalar(1 + o); m.add(ol); }
  return m;
}
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

/* ---------- the crab ---------- */
function makeCrab(shellColor = 0xe2553a) {
  const g = new THREE.Group();
  const shell = toon(shellColor), shell2 = toon(shellColor);
  const lighten = (c) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.28);
  shell2.color.copy(lighten(shellColor));
  const body = M(new THREE.SphereGeometry(1, 28, 18), shell, 0.035); body.scale.set(1.9, 0.8, 1.5); body.position.y = 1.3; g.add(body);
  for (let i = 0; i < 5; i++) { const sp = M(new THREE.ConeGeometry(0.16, 0.45, 8), shell2, 0.12); at(sp, -1 + i * 0.5, 2.05 - Math.abs(i - 2) * 0.12, -0.75); sp.rotation.x = -0.5; g.add(sp); }
  [-1, 1].forEach((s) => {
    const st = M(new THREE.CylinderGeometry(0.07, 0.07, 0.55, 8), 0x5a3a2a); at(st, s * 0.6, 1.95, 1.15); g.add(st);
    const e = M(new THREE.SphereGeometry(0.24, 14, 12), 0xffffff, 0.08); at(e, s * 0.6, 2.3, 1.15); g.add(e);
    const p = M(new THREE.SphereGeometry(0.11, 10, 8), INK, 0); at(p, s * 0.6, 2.3, 1.36); g.add(p);
    const arm = M(new THREE.CylinderGeometry(0.17, 0.2, 1.1, 10), shell2); at(arm, s * 2.0, 1.25, 1.35); arm.rotation.set(Math.PI / 2.4, 0, s * 0.35); g.add(arm);
    const c1 = M(new THREE.SphereGeometry(0.55, 14, 12), shell2, 0.06); c1.scale.set(0.7, 0.55, 1.1); at(c1, s * 2.25, 1.35, 2.25); g.add(c1);
    const c2 = M(new THREE.SphereGeometry(0.45, 14, 12), shell2, 0.06); c2.scale.set(0.55, 0.4, 1); at(c2, s * 1.95, 1.0, 2.35); g.add(c2);
  });
  const legs = [];
  [-1, 1].forEach((s) => [-0.9, -0.3, 0.3, 0.9].forEach((z, i) => {
    const pv = new THREE.Group(); pv.position.set(s * 1.55, 1.1, z * 1.05);
    const a = 0.3, la = 1.3;
    const th = M(new THREE.CylinderGeometry(0.1, 0.13, la, 8), shell2, 0.12); th.rotation.z = -s * (Math.PI / 2 - a); th.position.set(s * Math.cos(a) * la / 2, Math.sin(a) * la / 2, 0); pv.add(th);
    const kn = new THREE.Group(); kn.position.set(s * Math.cos(a) * la, Math.sin(a) * la, 0); pv.add(kn);
    const t = 0.35, lb = 1.7;
    const lo = M(new THREE.CylinderGeometry(0.08, 0.1, lb, 8), shell2, 0.12); lo.rotation.z = s * t; lo.position.set(s * Math.sin(t) * lb / 2, -Math.cos(t) * lb / 2, 0); kn.add(lo);
    pv.userData.ph = (i % 2 ? 0 : Math.PI) + (s > 0 ? 0 : Math.PI / 2) + i * 0.4;
    g.add(pv); legs.push(pv);
  }));
  const deck = M(new THREE.BoxGeometry(2.5, 0.16, 1.7), 0x9b6b3f, 0.03); at(deck, 0, 2.05, -0.1); g.add(deck);
  [-0.7, 0, 0.7].forEach((x) => {
    const c = M(new THREE.CylinderGeometry(0.17, 0.2, 1.15, 12), 0x2b2b33, 0.08); c.rotation.x = Math.PI / 2; at(c, x, 2.4, 0.35); g.add(c);
    const b = M(new THREE.SphereGeometry(0.26, 10, 8), 0x3b3b45, 0.06); at(b, x, 2.3, -0.2); g.add(b);
  });
  const mast = M(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 8), 0x5a3a2a); at(mast, -1.0, 2.95, -0.55); g.add(mast);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshBasicMaterial({ color: 0xffc83d, side: THREE.DoubleSide })); at(flag, -0.6, 3.5, -0.55); g.add(flag);
  const hatMat = toon(0x7a1f2b);
  const hat = new THREE.Group();
  hat.add(M(new THREE.CylinderGeometry(0.55, 0.6, 0.07, 18), hatMat, 0.06), at(M(new THREE.CylinderGeometry(0.3, 0.34, 0.34, 16), hatMat, 0.06), 0, 0.2, 0));
  at(hat, 0, 2.0, 1.05); hat.rotation.x = -0.35; hat.visible = false; g.add(hat);
  g.userData = {
    shell, shell2, hat, hatMat, flag, legs,
    paint(c) { shell.color.set(c); shell2.color.copy(lighten(c)); },
    update(t, speed = 1) {
      legs.forEach((l) => { const s = Math.sin(t * 5 * speed + l.userData.ph); l.rotation.y = s * 0.32; l.position.y = 1.1 + Math.max(0, s) * 0.12; });
      body.position.y = 1.3 + Math.sin(t * 10 * speed) * 0.03; flag.rotation.y = Math.sin(t * 6) * 0.35;
    },
  };
  return g;
}

/* ---------- crew and jar-head ---------- */
const CREW = [
  { id: 'pilot', name: 'The Pilot', desc: 'Keeps the crab steady and the crew alive. Goggles stay on at all times.', coat: 0x2f7fb8, skin: 0xe8b98a },
  { id: 'gunner', name: 'The Gunner', desc: 'Loves a loud cannon and a clean shot. Slightly deaf, completely cheerful.', coat: 0xc0392b, skin: 0xb9855c },
  { id: 'scout', name: 'The Scout', desc: 'Hops off the crab to explore caves and outposts, then comes back with stories.', coat: 0x3f8f5a, skin: 0xf0c9a3 },
  { id: 'tinkerer', name: 'The Tinkerer', desc: 'Bolts spikes onto the legs and never stops talking about torpedoes.', coat: 0x8e5bd1, skin: 0x8d5a3b },
];
function makeCrew(sp) {
  const g = new THREE.Group();
  const body = M(new THREE.CapsuleGeometry(0.5, 0.75, 6, 14), sp.coat, 0.05); at(body, 0, 1.1, 0); g.add(body);
  const belt = M(new THREE.TorusGeometry(0.5, 0.07, 8, 20), 0x4a2f1c, 0.1); belt.rotation.x = Math.PI / 2; at(belt, 0, 0.95, 0); g.add(belt);
  const head = M(new THREE.SphereGeometry(0.52, 20, 16), sp.skin, 0.05); at(head, 0, 2.2, 0); g.add(head);
  [-1, 1].forEach((s) => {
    g.add(at(M(new THREE.SphereGeometry(0.07, 8, 8), INK, 0), s * 0.18, 2.2, 0.47));
    g.add(at(M(new THREE.CapsuleGeometry(0.14, 0.5, 4, 8), sp.coat, 0.08), s * 0.68, 1.25, 0.05));
    g.add(at(M(new THREE.SphereGeometry(0.2, 10, 8), 0x3a2a1e, 0.08), s * 0.26, 0.15, 0.12));
  });
  const goggle = (y, z, r = 0.17) => [-1, 1].forEach((s) => { const t = M(new THREE.TorusGeometry(r, 0.05, 8, 16), 0x2b2b33, 0.1); at(t, s * 0.2, y, z); g.add(t); g.add(at(M(new THREE.CircleGeometry(r * 0.9, 14), 0x9fe3ff, 0), s * 0.2, y, z)); });
  if (sp.id === 'pilot') { goggle(2.5, 0.4); const cap = M(new THREE.SphereGeometry(0.56, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x7a4a2a, 0.04); at(cap, 0, 2.28, 0); g.add(cap); }
  if (sp.id === 'gunner') { const b = M(new THREE.SphereGeometry(0.56, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.2), 0xfff3d6, 0.04); at(b, 0, 2.3, 0); g.add(b); const k = M(new THREE.SphereGeometry(0.13, 8, 8), 0xfff3d6, 0.06); at(k, 0.45, 2.3, -0.3); g.add(k); g.add(at(M(new THREE.SphereGeometry(0.3, 12, 10), 0x2b2b33, 0.06), 0.9, 1.0, 0.45)); }
  if (sp.id === 'scout') { g.add(at(M(new THREE.CylinderGeometry(0.95, 0.95, 0.06, 20), 0xc9a15a, 0.06), 0, 2.55, 0)); g.add(at(M(new THREE.ConeGeometry(0.5, 0.65, 16), 0xc9a15a, 0.05), 0, 2.9, 0)); const sg = M(new THREE.CylinderGeometry(0.09, 0.12, 0.8, 10), 0x9b6b3f, 0.08); sg.rotation.x = Math.PI / 2.5; at(sg, 0.8, 1.2, 0.5); g.add(sg); }
  if (sp.id === 'tinkerer') { goggle(2.3, 0.42, 0.22); [-1, 0, 1].forEach((i) => g.add(at(M(new THREE.SphereGeometry(0.2, 10, 8), 0x2b1a12, 0.05), i * 0.28, 2.7, -0.05))); const w = M(new THREE.BoxGeometry(0.16, 1.1, 0.12), 0x9aa4ab, 0.08); at(w, -0.2, 1.3, -0.62); w.rotation.z = 0.5; g.add(w); }
  return g;
}
function makeJar() {
  const g = new THREE.Group();
  const jar = M(new THREE.LatheGeometry([[0, 0], [0.5, 0.1], [0.75, 0.7], [0.55, 1.25], [0.32, 1.4], [0.4, 1.55], [0.32, 1.7], [0, 1.7]].map((p) => new THREE.Vector2(p[0], p[1])), 18), 0xd9b77e, 0.05);
  at(jar, 0, 1.0, 0); g.add(jar);
  [-1, 1].forEach((s) => g.add(at(M(new THREE.BoxGeometry(0.22, 0.09, 0.05), INK, 0), s * 0.2, 1.95, 0.6)));
  g.add(at(M(new THREE.CylinderGeometry(0.4, 0.5, 0.8, 12), 0x7a4a3a, 0.05), 0, 0.4, 0));
  [-1, 1].forEach((s) => g.add(at(M(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 8), 0x3a2a1e, 0.1), s * 0.25, 0.0, 0)));
  return g;
}

/* ---------- stages (one canvas each, drawn only when visible) ---------- */
const stages = [];
function stage(canvas, fov = 40) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 300);
  scene.add(new THREE.HemisphereLight(0xfff1d0, 0x6b8f9c, 1.6));
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.4); sun.position.set(5, 9, 6); scene.add(sun);
  const st = { renderer, scene, camera, canvas, visible: false, tick: null, aspect: 1 };
  const fit = () => { const w = canvas.clientWidth || 300, h = canvas.clientHeight || 200; renderer.setSize(w, h, false); st.aspect = w / h; camera.aspect = st.aspect; camera.updateProjectionMatrix(); if (st.onfit) st.onfit(); };
  new ResizeObserver(fit).observe(canvas); fit();
  new IntersectionObserver((e) => { st.visible = e[0].isIntersecting; }, { rootMargin: '80px' }).observe(canvas);
  stages.push(st); return st;
}
const clock = new THREE.Clock();
(function loop() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  for (const s of stages) if (s.visible && s.tick) { s.tick(dt, t); s.renderer.render(s.scene, s.camera); }
  requestAnimationFrame(loop);
})();
function drag(canvas, state) {
  let down = false, lx = 0;
  canvas.addEventListener('pointerdown', (e) => { down = true; lx = e.clientX; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
  canvas.addEventListener('pointermove', (e) => { if (!down) return; state.vel = (e.clientX - lx) * 0.012; state.yaw += state.vel; lx = e.clientX; });
  const up = () => { down = false; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
}
function ground(scene, color = 0xf0cf94) {
  const p = new THREE.Mesh(new THREE.CircleGeometry(120, 48), toon(color)); p.rotation.x = -Math.PI / 2; scene.add(p);
  const mounds = [];
  for (let i = 0; i < 16; i++) {
    const d = M(new THREE.SphereGeometry(1, 14, 10), 0xe6bd7c, 0); d.scale.set(3 + Math.random() * 4, 0.7 + Math.random() * 1.1, 3 + Math.random() * 3);
    d.position.set((Math.random() < 0.5 ? -1 : 1) * (7 + Math.random() * 30), 0, -20 + Math.random() * 90); scene.add(d); mounds.push(d);
  }
  return mounds;
}

try {
  /* hero */
  const h = stage($('#c-hero'), 38); h.scene.fog = new THREE.Fog(0xf3dfb7, 25, 90);
  const hm = ground(h.scene), hc = makeCrab(); h.scene.add(hc);
  const hs = { yaw: -0.6, vel: 0, rot: 0, zoom: 0 }; drag($('#c-hero'), hs);
  h.onfit = () => { hc.position.x = h.aspect > 1.25 ? 2.8 : 0; hc.position.z = h.aspect > 1.25 ? 0 : -1.5; };
  h.onfit();
  h.tick = (dt, t) => {
    hs.vel *= 0.94; if (Math.abs(hs.vel) > 0.0005) hs.yaw += hs.vel; else if (!reduce) hs.yaw += dt * 0.12;
    hc.rotation.y = hs.yaw + hs.rot; hc.userData.update(reduce ? 0 : t);
    const k = 1 + hs.zoom * 0.5; h.camera.position.set(0.5 * k, (3.4 + hs.zoom * 1.5) * 1, 10.5 * k); h.camera.lookAt(hc.position.x * 0.6, 1.5, 0);
    if (!reduce) hm.forEach((m) => { m.position.z -= dt * 3.5; if (m.position.z < -30) m.position.z = 60; });
  };
  if (gs && ST && !reduce) gs.to(hs, { rot: 2.4, zoom: 1, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* crew */
  const cs = stage($('#c-crew'), 34); cs.camera.position.set(0, 2.6, 8.2); cs.camera.lookAt(0, 1.7, 0);
  cs.scene.add(at(M(new THREE.CylinderGeometry(1.5, 1.7, 0.25, 32), 0xd6a860, 0.03), 0, -0.1, 0));
  const csState = { yaw: 0.3, vel: 0 }; drag($('#c-crew'), csState);
  let cur = null; const tabs = $('#tabs');
  function pick(i) {
    if (cur) cs.scene.remove(cur); cur = makeCrew(CREW[i]); cs.scene.add(cur);
    $('#cn').textContent = CREW[i].name; $('#cd').textContent = CREW[i].desc;
    [...tabs.children].forEach((b, j) => b.setAttribute('aria-selected', j === i));
    if (gs && !reduce) gs.from(cur.scale, { x: 0.6, y: 0.6, z: 0.6, duration: 0.4, ease: 'back.out(2)' });
  }
  CREW.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.role = 'tab'; b.textContent = c.name.replace('The ', ''); b.onclick = () => pick(i); tabs.appendChild(b); });
  pick(0);
  cs.tick = (dt, t) => { csState.vel *= 0.94; csState.yaw += Math.abs(csState.vel) > 0.0005 ? csState.vel : (reduce ? 0 : dt * 0.5); cur.rotation.y = csState.yaw; cur.position.y = reduce ? 0 : Math.sin(t * 2) * 0.04; };

  /* paint */
  const ps = stage($('#c-paint'), 40); ps.camera.position.set(6.5, 3.6, 9); ps.camera.lookAt(0, 1.4, 0);
  ps.scene.add(at(M(new THREE.CylinderGeometry(4, 4.3, 0.25, 40), 0xd6a860, 0.02), 0, -0.1, 0));
  const pc = makeCrab(0x2bb3a3); pc.userData.hat.visible = true; pc.userData.hatMat.color.set(0x7a1f2b); ps.scene.add(pc);
  const pst = { yaw: -0.5, vel: 0 }; drag($('#c-paint'), pst);
  ps.tick = (dt, t) => { pst.vel *= 0.94; pst.yaw += Math.abs(pst.vel) > 0.0005 ? pst.vel : (reduce ? 0 : dt * 0.25); pc.rotation.y = pst.yaw; pc.userData.update(t, 0.35); };
  const swatches = [['Coral', '#e2553a'], ['Teal', '#2bb3a3'], ['Violet', '#7c4dff'], ['Gold', '#ffc83d'], ['Green', '#6fbf3b'], ['Pink', '#ff7eb6']];
  const sw = $('#sw');
  swatches.forEach(([n, c], i) => { const b = document.createElement('button'); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', n); b.setAttribute('aria-pressed', i === 1); b.onclick = () => { [...sw.children].forEach((x) => x.setAttribute('aria-pressed', x === b)); pc.userData.paint(c); }; sw.appendChild(b); });
  const hats = [['No hat', null], ['Captain', '#7a1f2b'], ['Sunny', '#ffc83d'], ['Sailor', '#f5f0e6']], hb = $('#hats');
  hats.forEach(([n, c], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', i === 1); b.onclick = () => { [...hb.children].forEach((x) => x.setAttribute('aria-pressed', x === b)); pc.userData.hat.visible = !!c; if (c) pc.userData.hatMat.color.set(c); }; hb.appendChild(b); });

  /* game */
  const gc = $('#c-game'), gst = stage(gc, 50);
  gst.scene.background = new THREE.Color(0xf2c07a); gst.scene.fog = new THREE.Fog(0xf2c07a, 30, 80);
  const gm = ground(gst.scene, 0xf0cf94), crab = makeCrab(0xe2553a); crab.scale.setScalar(0.8); gst.scene.add(crab);
  gst.camera.position.set(0, 8, -11); gst.camera.lookAt(0, 0.5, 8);
  const enemies = [], balls = [], keys = { l: 0, r: 0 };
  let run = false, score = 0, hp = 3, time = 40, spawn = 0, cool = 0, over = 0;
  const hud = { sc: $('#sc'), hp: $('#hp'), tm: $('#tm') }, ov = $('#ov');
  const clear = () => { enemies.concat(balls).forEach((o) => gst.scene.remove(o.m)); enemies.length = balls.length = 0; };
  function start() { clear(); score = 0; hp = 3; time = 40; spawn = 0; cool = 0; crab.position.x = 0; run = true; ov.hidden = true; paintHud(); gc.focus({ preventScroll: true }); }
  function end(msg) { run = false; $('#ot').textContent = msg; $('#op').textContent = 'You smashed ' + score + ' jars. The free demo has the first level of the real thing.'; $('#go').textContent = 'Play again'; ov.hidden = false; }
  function paintHud() { hud.sc.textContent = score; hud.hp.textContent = hp; hud.tm.textContent = Math.ceil(time); }
  function fire() { if (!run || cool > 0) return; cool = 0.32; const m = M(new THREE.SphereGeometry(0.3, 10, 8), 0x2b2b33, 0.1); m.position.set(crab.position.x, 2.2, 1.6); gst.scene.add(m); balls.push({ m }); }
  $('#go').onclick = start;
  window.addEventListener('keydown', (e) => { if (!run) return; if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.l = 1; if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.r = 1; if (e.code === 'Space') { fire(); } if (['Space', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); });
  window.addEventListener('keyup', (e) => { if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.l = 0; if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.r = 0; });
  const hold = (id, k) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); keys[k] = 1; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => { keys[k] = 0; })); };
  hold('#bl', 'l'); hold('#br', 'r'); $('#bf').addEventListener('pointerdown', (e) => { e.preventDefault(); fire(); });
  gc.addEventListener('pointerdown', () => fire());
  gst.tick = (dt, t) => {
    crab.userData.update(t, run ? 1.4 : 0.4);
    if (!reduce) gm.forEach((m) => { m.position.z -= dt * (run ? 9 : 2); if (m.position.z < -30) m.position.z = 60; });
    if (!run) return;
    time -= dt; cool -= dt; if (time <= 0) { time = 0; paintHud(); return end('Time is up!'); }
    crab.position.x = Math.max(-9, Math.min(9, crab.position.x + (keys.r - keys.l) * 13 * dt * -1)); crab.rotation.z = (keys.r - keys.l) * 0.06;
    spawn -= dt; if (spawn <= 0) { spawn = Math.max(0.45, 1.0 - score * 0.02); const m = makeJar(); m.position.set((Math.random() * 2 - 1) * 9, 0, 48); gst.scene.add(m); enemies.push({ m, v: 6 + Math.min(score * 0.15, 6), ph: Math.random() * 6 }); }
    balls.forEach((b) => { b.m.position.z += 38 * dt; });
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i]; e.m.position.z -= e.v * dt; e.m.rotation.z = Math.sin(t * 8 + e.ph) * 0.12; e.m.position.y = Math.abs(Math.sin(t * 8 + e.ph)) * 0.25;
      let dead = false;
      for (let j = balls.length - 1; j >= 0; j--) { const b = balls[j]; if (Math.abs(b.m.position.z - e.m.position.z) < 1.4 && Math.abs(b.m.position.x - e.m.position.x) < 1.3) { gst.scene.remove(b.m); balls.splice(j, 1); dead = true; score++; break; } }
      if (!dead && e.m.position.z < 2.4 && Math.abs(e.m.position.x - crab.position.x) < 2.4) { dead = true; hp--; }
      if (dead || e.m.position.z < -8) { gst.scene.remove(e.m); enemies.splice(i, 1); paintHud(); if (hp <= 0) return end('Shell cracked!'); }
    }
    for (let j = balls.length - 1; j >= 0; j--) if (balls[j].m.position.z > 60) { gst.scene.remove(balls[j].m); balls.splice(j, 1); }
    paintHud();
  };
} catch (err) {
  document.querySelectorAll('canvas').forEach((c) => { c.style.display = 'none'; });
  const n = document.createElement('p'); n.className = 'wrap'; n.textContent = 'Your browser could not start 3D graphics, so the interactive parts are hidden.'; $('main').prepend(n);
  console.error(err);
}
