import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import Lenis from 'lenis';
import gsap from 'gsap';
import { buildTower, FLOOR_H } from './tower.js';
import { buildSuite, ZONES, ROOM } from './suite.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const V = (a) => new THREE.Vector3(...a);
const clamp = THREE.MathUtils.clamp;
const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);

const TRANSITION = 3.35; // scroll position (in screens) where we pass through the glass
const DOLL = { p: [-9.5, 13.5, 12.5], t: [0.3, 0, 0.3] };

const state = {
  mode: 'scroll', // 'scroll' | 'explore'
  s: 0,
  night: 1,
  flying: false,
  zone: null,
  forceSuite: false,
  mouse: new THREE.Vector2(),
  pm: new THREE.Vector2(),
};

const bar = $('#loader .bar i');
let prog = 0;
const tick = () => { prog = Math.min(prog + 1, 24); bar.style.width = `${(prog / 24) * 100}%`; };
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

gsap.ticker.lagSmoothing(0);

async function init() {
  await nextFrame();
  // ---------- renderer ----------
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(dpr);
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.5, 9000);

  const rt = new THREE.WebGLRenderTarget(innerWidth * dpr, innerHeight * dpr, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  const renderPass = new RenderPass(new THREE.Scene(), camera);
  composer.addPass(renderPass);
  // clamp HDR (and kill NaN/Inf) so tiny specular spikes can't flood the bloom
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); c.rgb = clamp(c.rgb, 0.0, 6.0); if (any(isnan(c.rgb))) c.rgb = vec3(0.0); gl_FragColor = c; }',
  }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.25, 0.3, 1.6);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---------- scenes ----------
  await nextFrame();
  const tower = buildTower(tick);
  await nextFrame();
  const suite = buildSuite(tick);
  await nextFrame();

  const pmrem = new THREE.PMREMGenerator(renderer);
  suite.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  let towerEnv = null;
  const refreshTowerEnv = () => {
    if (towerEnv) towerEnv.dispose();
    towerEnv = pmrem.fromScene(tower.envScene, 0, 1, 12000);
    tower.scene.environment = towerEnv.texture;
  };

  // the lit window on the tower shows a live render of the suite
  const winRT = new THREE.WebGLRenderTarget(720, 900, { type: THREE.HalfFloatType, samples: 4 });
  tower.winMat.map = winRT.texture; tower.winMat.needsUpdate = true;
  const winCam = new THREE.PerspectiveCamera(58, 720 / 900, 0.05, 400);
  winCam.position.set(0.875, 1.65, -8.2); winCam.lookAt(0.6, 1.45, 0);
  const renderWindow = () => {
    suite.setCut(0);
    renderer.setRenderTarget(winRT);
    renderer.render(suite.scene, winCam);
    renderer.setRenderTarget(null);
  };

  const applyNight = (n) => {
    suite.setNight(n);
    tower.update(0, n);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(0.95, 0.9, n);
    $$('.toggle button').forEach((b) => b.classList.toggle('on', (b.dataset.t === 'night') === (state.night > 0.5)));
    document.body.classList.toggle('is-day', n < 0.5);
  };
  applyNight(state.night);
  refreshTowerEnv();
  renderWindow();
  tick();

  // warm up shaders
  renderer.compile(tower.scene, camera);
  renderer.compile(suite.scene, camera);
  await nextFrame();

  // ---------- camera timeline ----------
  const tw = tower.targetWin.pos;
  const towerKeys = [
    { s: 0.0, p: [-62, 9, -300], t: [0, 84, 0] },
    { s: 0.7, p: [-52, 14, -272], t: [0, 86, 0] },
    { s: 1.6, p: [-30, 60, -140], t: [0, 102, 0] },
    { s: 2.45, p: [-9, 120, -52], t: [0, 134, 0] },
    { s: 3.0, p: [tw.x, tw.y, tw.z - 7.5], t: [tw.x, tw.y, tw.z] },
    { s: TRANSITION, p: [tw.x, tw.y, tw.z - 2.6], t: [tw.x, tw.y, tw.z] },
  ];
  const suiteKeys = [
    { s: TRANSITION, p: [0.875, 1.65, -8.2], t: [0.6, 1.45, 0] },
    { s: 3.8, p: [0.6, 1.65, -4.3], t: [-0.8, 1.35, 2.0] },
    { s: 4.45, p: [0.7, 1.6, 3.55], t: [-4.6, 0.85, -1.0] },
    { s: 5.35, p: [-2.5, 1.65, 4.0], t: [0.9, 1.2, -5.0] },
    { s: 5.9, p: [0.5, 1.6, -1.8], t: [4.5, 1.0, -0.6] },
    { s: 6.45, p: [6.3, 1.55, -0.55], t: [2.0, 0.75, 2.0] },
    { s: 7.35, p: [2.5, 1.5, -0.95], t: [5.6, 0.6, -3.6] },
    { s: 7.9, p: [1.8, 4.8, -1.8], t: [0.5, 0.3, 0.2] },
    { s: 8.55, p: DOLL.p, t: DOLL.t },
    { s: 9.7, p: [-13.5, 12, 7], t: [0.3, 0, 0.3] },
    { s: 11.2, p: [-14, 10.5, -5], t: [0.3, 0, 0.3] },
  ];
  const mkCurve = (keys, f) => new THREE.CatmullRomCurve3(keys.map((k) => V(k[f])), false, 'centripetal', 0.5);
  const tC = { p: mkCurve(towerKeys, 'p'), t: mkCurve(towerKeys, 't') };
  const sC = { p: mkCurve(suiteKeys, 'p'), t: mkCurve(suiteKeys, 't') };
  const ease = (x) => x * x * (3 - 2 * x);
  function sample(keys, curves, s, outP, outT) {
    let i = 0;
    while (i < keys.length - 2 && s > keys[i + 1].s) i++;
    const a = keys[i], b = keys[i + 1];
    const f = ease(clamp((s - a.s) / (b.s - a.s), 0, 1));
    const u = (i + f) / (keys.length - 1);
    curves.p.getPoint(u, outP); curves.t.getPoint(u, outT);
  }
  const poseAt = (s, p, t) => (s < TRANSITION ? sample(towerKeys, tC, s, p, t) : sample(suiteKeys, sC, s, p, t));

  // ---------- scroll ----------
  const lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.85, smoothWheel: true });
  const screens = () => innerHeight;

  // ---------- controls (explore) ----------
  const controls = new OrbitControls(camera, canvas);
  controls.enabled = false;
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.enablePan = false; controls.rotateSpeed = 0.55; controls.zoomSpeed = 0.7;

  const setRoomLimits = () => { controls.minDistance = 0.6; controls.maxDistance = 6; controls.minPolarAngle = Math.PI * 0.12; controls.maxPolarAngle = Math.PI * 0.64; };
  const setDollLimits = () => { controls.minDistance = 8; controls.maxDistance = 32; controls.minPolarAngle = Math.PI * 0.08; controls.maxPolarAngle = Math.PI * 0.43; };

  // ---------- UI refs ----------
  const caps = $$('.cap');
  const floorEl = $('#floor .num');
  const floorWrap = $('#floor');
  const fade = $('#fade');
  const info = $('#info');
  const tip = $('#tip');
  const chapters = $$('#chapters button');

  // hotspots
  const hotWrap = $('#hotspots');
  const hotspots = Object.entries(ZONES).map(([key, z]) => {
    const el = document.createElement('button');
    el.className = 'hot';
    el.innerHTML = `<span class="dot"></span><span class="lbl">${z.label}</span>`;
    el.addEventListener('click', (e) => { e.stopPropagation(); goZone(key); });
    hotWrap.appendChild(el);
    return { key, el, pos: V(z.focus).add(new THREE.Vector3(0, 0.75, 0)) };
  });

  // ---------- scene switching ----------
  let active = 'tower';
  function useScene(which) {
    if (active === which) return;
    active = which;
    const portrait = innerWidth < innerHeight ? 1.3 : 1;
    if (which === 'tower') { camera.fov = 36 * portrait; camera.near = 0.5; camera.far = 9000; }
    else { camera.fov = 56 * portrait; camera.near = 0.05; camera.far = 500; }
    camera.updateProjectionMatrix();
    renderPass.scene = which === 'tower' ? tower.scene : suite.scene;
  }
  renderPass.scene = tower.scene; active = 'tower';

  // ---------- flying ----------
  const PART = { x: 1.2, z0: -0.6 };
  function flyTo(pos, tgt, { dur = 1.7, room = true, onDone } = {}) {
    state.flying = true;
    controls.enabled = false;
    const fromP = camera.position.clone();
    const fromT = curTarget.clone();
    // pick a control point so we never cut through the walnut screen
    const mid = fromP.clone().add(pos).multiplyScalar(0.5);
    const crosses = (fromP.x - PART.x) * (pos.x - PART.x) < 0 && Math.max(fromP.z, pos.z) > PART.z0 && Math.max(fromP.y, pos.y) < 3.2;
    if (crosses) mid.set(PART.x, 2.2, -4.0);
    if (Math.max(fromP.y, pos.y) > 4) mid.y = Math.max(fromP.y, pos.y) + 2;
    const o = { k: 0 };
    const p = new THREE.Vector3();
    gsap.to(o, {
      k: 1, duration: dur, ease: 'power3.inOut',
      onUpdate: () => {
        const k = o.k, a = (1 - k) * (1 - k), b = 2 * (1 - k) * k, c = k * k;
        p.set(0, 0, 0).addScaledVector(fromP, a).addScaledVector(mid, b).addScaledVector(pos, c);
        camera.position.copy(p);
        curTarget.lerpVectors(fromT, tgt, k);
        camera.lookAt(curTarget);
      },
      onComplete: () => {
        state.flying = false;
        controls.target.copy(tgt);
        room ? setRoomLimits() : setDollLimits();
        if (state.mode === 'explore') controls.enabled = true;
        controls.update();
        onDone && onDone();
      },
    });
  }
  const curTarget = new THREE.Vector3();

  function flash(cb) {
    gsap.to(fade, { opacity: 1, duration: 0.45, ease: 'power2.in', onComplete: () => { cb(); gsap.to(fade, { opacity: 0, duration: 0.7, delay: 0.05, ease: 'power2.out' }); } });
  }

  function enterExplore(after) {
    if (state.mode === 'explore') { after && after(); return; }
    state.mode = 'explore';
    lenis.stop();
    document.body.classList.add('exploring');
    if (active === 'tower') {
      flash(() => {
        useScene('suite');
        camera.position.set(...DOLL.p); curTarget.set(...DOLL.t); camera.lookAt(curTarget);
        controls.target.copy(curTarget);
        after && after();
      });
    } else {
      controls.target.copy(curTarget);
      after && after();
    }
  }

  function exitExplore() {
    if (state.mode !== 'explore') return;
    hideInfo();
    const p = new THREE.Vector3(), t = new THREE.Vector3();
    const s = state.s;
    const done = () => {
      state.mode = 'scroll';
      controls.enabled = false;
      document.body.classList.remove('exploring');
      lenis.start();
    };
    if (s < TRANSITION) {
      flyTo(V([0.875, 1.65, -8.2]), V([0.6, 1.45, 0]), { dur: 1.4, onDone: () => flash(() => { useScene('tower'); done(); }) });
    } else {
      poseAt(s, p, t);
      flyTo(p, t, { dur: 1.5, room: p.y < 3, onDone: done });
    }
    state.zone = null;
    $$('.dock .chip').forEach((c) => c.classList.remove('on'));
  }

  function goZone(key) {
    enterExplore(() => {
      state.zone = key;
      $$('.dock .chip').forEach((c) => c.classList.toggle('on', c.dataset.z === key));
      if (key === 'doll') { hideInfo(); flyTo(V(DOLL.p), V(DOLL.t), { room: false }); return; }
      const z = ZONES[key];
      flyTo(V(z.view), V(z.focus), { room: true });
      showInfo(z.label, z.desc, z.facts, 'Space');
    });
  }

  const roomClamp = (p) => {
    p.x = clamp(p.x, ROOM.x0 + 0.3, ROOM.x1 - 0.3);
    p.z = clamp(p.z, ROOM.z0 + 0.3, ROOM.z1 - 0.3);
    p.y = clamp(p.y, 0.4, 2.8);
    return p;
  };

  function crossesPartition(a, b) {
    if ((a.x - PART.x) * (b.x - PART.x) >= 0) return false;
    const t = (PART.x - a.x) / (b.x - a.x);
    return a.z + t * (b.z - a.z) > PART.z0;
  }

  function inspect(g) {
    enterExplore(() => {
      const box = new THREE.Box3().setFromObject(g);
      const c = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const z = ZONES[g.userData.zone] || ZONES.living;
      const zoneDir = V(z.view).sub(V(z.focus));
      const camDir = camera.position.clone().sub(c);
      const dist = clamp(Math.max(size.x, size.z) * 0.75 + size.y * 0.35 + 0.9, 1.3, 3.6);
      const place = (d) => {
        d = d.clone(); d.y = 0; if (d.lengthSq() < 1e-4) d.set(1, 0, 1);
        d.normalize();
        const p = c.clone().addScaledVector(d, dist);
        p.y = clamp(c.y + 0.7 + size.y * 0.3, 1.15, 2.2);
        return roomClamp(p);
      };
      let pos = place(camDir);
      if (camera.position.y > 3.2 || camDir.length() > 4.5 || crossesPartition(pos, c)) pos = place(zoneDir);
      roomClamp(pos);
      state.zone = g.userData.zone;
      $$('.dock .chip').forEach((ch) => ch.classList.toggle('on', ch.dataset.z === state.zone));
      flyTo(pos, c, { room: true, dur: 1.5 });
      showInfo(g.userData.inspect.title, g.userData.inspect.desc, null, ZONES[g.userData.zone]?.label || 'Detail');
    });
  }

  function showInfo(title, desc, facts, eyebrow) {
    info.querySelector('.eyebrow').textContent = eyebrow;
    info.querySelector('h3').textContent = title;
    info.querySelector('p').textContent = desc;
    info.querySelector('.facts').innerHTML = (facts || []).map((f) => `<span>${f}</span>`).join('');
    info.classList.add('show');
  }
  function hideInfo() { info.classList.remove('show'); }

  // ---------- events ----------
  $$('.toggle button').forEach((b) => b.addEventListener('click', () => {
    const target = b.dataset.t === 'night' ? 1 : 0;
    if (target === state.night) return;
    gsap.to(state, {
      night: target, duration: 1.8, ease: 'power2.inOut',
      onUpdate: () => applyNight(state.night),
      onComplete: () => { refreshTowerEnv(); renderWindow(); },
    });
  }));
  $('#btn-explore').addEventListener('click', () => goZone(state.s > 8 ? 'doll' : 'living'));
  $('#cta-explore').addEventListener('click', () => goZone('doll'));
  $('#btn-reserve').addEventListener('click', () => { if (state.mode === 'explore') exitExplore(); setTimeout(() => lenis.scrollTo('#reserve', { duration: 2.4 }), 50); });
  $('#exit').addEventListener('click', exitExplore);
  $('#info .close').addEventListener('click', hideInfo);
  $$('.dock .chip').forEach((c) => c.addEventListener('click', () => goZone(c.dataset.z)));
  chapters.forEach((c) => c.addEventListener('click', () => lenis.scrollTo(Number(c.dataset.s) * screens(), { duration: 2.2 })));
  $('#check').addEventListener('click', (e) => { e.preventDefault(); toast('Demo concept — the hotel’s booking engine connects here.'); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') exitExplore(); });

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 3200);
  }

  // picking
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pickTargets = suite.inspectables;
  const canPick = () => active === 'suite' && !state.flying && (state.mode === 'explore' || (state.s > 8.3 && state.s < 10.4));
  function pick(cx, cy) {
    ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(pickTargets, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.inspect) o = o.parent;
      if (o && o.visible !== false) return o;
    }
    return null;
  }
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 6 || !canPick()) return;
    const g = pick(e.clientX, e.clientY);
    if (g) inspect(g);
  });
  let lastHover = 0;
  window.addEventListener('pointermove', (e) => {
    state.mouse.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    const now = performance.now();
    if (now - lastHover < 70) return;
    lastHover = now;
    if (e.target !== canvas || !canPick()) { tip.classList.remove('show'); canvas.style.cursor = ''; return; }
    const g = pick(e.clientX, e.clientY);
    if (g) {
      tip.textContent = `${g.userData.inspect.title}  ·  click to inspect`;
      tip.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 14}px)`;
      tip.classList.add('show'); canvas.style.cursor = 'pointer';
    } else { tip.classList.remove('show'); canvas.style.cursor = state.mode === 'explore' ? 'grab' : ''; }
  });

  // ---------- resize ----------
  function resize() {
    const a = active; active = null; useScene(a);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    composer.setPixelRatio(dpr);
    composer.setSize(innerWidth, innerHeight);
  }
  window.addEventListener('resize', resize);

  // ---------- loop ----------
  const clock = new THREE.Clock();
  const pTmp = new THREE.Vector3(), tTmp = new THREE.Vector3();
  const right = new THREE.Vector3(), up = new THREE.Vector3();
  const proj = new THREE.Vector3();
  let frames = 0, acc = 0, tuned = 0;

  function frame(time) {
    const dt = Math.min(clock.getDelta(), 0.05);
    lenis.raf(time);
    if (state.mode === 'scroll') state.s = lenis.scroll / screens();
    const s = state.s;
    state.pm.lerp(state.mouse, 0.05);

    if (state.mode === 'scroll') {
      useScene(s < TRANSITION ? 'tower' : 'suite');
      poseAt(s, pTmp, tTmp);
      // gentle parallax for a hand-held, 3D feel
      const k = active === 'tower' ? 4 * (1 - smooth(s, 2.6, 3.2)) : (camera.position.y > 4 ? 0.9 : 0.28);
      camera.position.copy(pTmp);
      camera.lookAt(tTmp);
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      up.setFromMatrixColumn(camera.matrixWorld, 1);
      tTmp.addScaledVector(right, state.pm.x * k).addScaledVector(up, -state.pm.y * k * 0.5);
      curTarget.copy(tTmp);
      camera.lookAt(curTarget);
    } else if (!state.flying) {
      controls.update();
      if (controls.maxDistance < 10) roomClamp(camera.position);
      curTarget.copy(controls.target);
    }

    // cutaway follows the camera height
    if (active === 'suite') suite.setCut(smooth(camera.position.y, 3.0, 5.5));

    // overlays driven by scroll
    if (state.mode === 'scroll') {
      const f = s < TRANSITION ? smooth(s, 3.08, TRANSITION) : 1 - smooth(s, TRANSITION, TRANSITION + 0.32);
      fade.style.opacity = f;
      tower.glowMat.opacity = 0.35 * smooth(s, 2.3, 2.9) * (1 - smooth(s, 3.05, 3.3));
      caps.forEach((c) => {
        const a = +c.dataset.in, b = +c.dataset.out;
        const o = smooth(s, a - 0.18, a) * (1 - smooth(s, b, b + 0.18));
        c.style.opacity = o;
        c.style.transform = `translateY(${(1 - o) * 24}px)`;
        c.style.pointerEvents = o > 0.5 ? 'auto' : 'none';
      });
      const fl = clamp(Math.round(camera.position.y / FLOOR_H), 1, 41);
      floorEl.textContent = String(fl).padStart(2, '0');
      floorWrap.style.opacity = 1 - smooth(s, 2.9, 3.15);
      const chapter = s < TRANSITION ? 0 : s < 8.2 ? 1 : s < 10.2 ? 2 : 3;
      chapters.forEach((c, i) => c.classList.toggle('on', i === chapter));
      document.body.classList.toggle('in-reserve', s > 10.1);
    }

    // hotspots
    const showHot = active === 'suite' && (state.mode === 'explore' || (s > 8.35 && s < 10.2));
    hotWrap.classList.toggle('show', showHot);
    if (showHot) {
      hotspots.forEach((h) => {
        proj.copy(h.pos).project(camera);
        const vis = proj.z < 1 && Math.abs(proj.x) < 1.1 && Math.abs(proj.y) < 1.1;
        const d = camera.position.distanceTo(h.pos);
        const near = state.mode === 'explore' && (d < 2.2 || state.zone === h.key);
        h.el.style.opacity = vis && !near ? 1 : 0;
        h.el.style.pointerEvents = vis && !near ? 'auto' : 'none';
        h.el.style.transform = `translate(${(proj.x * 0.5 + 0.5) * innerWidth}px, ${(-proj.y * 0.5 + 0.5) * innerHeight}px)`;
      });
    }

    if (active === 'tower') tower.update(dt, state.night);
    else suite.update(dt);

    composer.render(dt);

    // adaptive quality for integrated GPUs
    if (tuned < 2 && !location.hash.includes('noadapt')) {
      frames++; acc += dt;
      if (frames === 90) {
        const avg = acc / frames;
        if (avg > 0.034 && dpr > 1) { dpr = 1; renderer.setPixelRatio(1); resize(); tuned++; }
        else if (avg > 0.034) { bloom.enabled = false; tuned = 2; }
        else tuned = 2;
        frames = 0; acc = 0;
      }
    }
    requestAnimationFrame(frame);
  }

  // ---------- reveal ----------
  bar.style.width = '100%';
  await new Promise((r) => setTimeout(r, 350));
  requestAnimationFrame(frame);
  document.body.classList.add('ready');
  gsap.to('#loader', { opacity: 0, duration: 1.1, delay: 0.2, ease: 'power2.out', onComplete: () => $('#loader').remove() });
  gsap.from('.cap.hero > *', { y: 30, opacity: 0, duration: 1.4, stagger: 0.12, delay: 0.5, ease: 'power3.out' });

  // debug hook for automated screenshots
  window.__demo = { renderer, bloom, suite, lenis, goZone, exitExplore, state, inspect: (title) => { const g = suite.inspectables.find((x) => x.userData.inspect.title === title); g && inspect(g); }, setNight: (n) => { state.night = n; applyNight(n); refreshTowerEnv(); renderWindow(); } };
}

init().catch((e) => {
  console.error(e);
  const l = document.querySelector('#loader .msg');
  if (l) l.textContent = 'WebGL error — please open in a recent Chrome or Edge.';
});
