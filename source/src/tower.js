import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { facade, waterNormals, rng } from './textures.js';

export const FLOOR_H = 3.6;

// Tower definition (floors are absolute floor indexes)
const SEGMENTS = [
  { f0: 4, f1: 30, w: 28, bays: 10 },
  { f0: 30, f1: 36, w: 23, bays: 8 },
  { f0: 36, f1: 41, w: 18, bays: 6 },
];
// The suite window we fly into: segment 3, local floor 2 (= level 38), bay 2 on the front (-z) face
const TARGET = { seg: 2, lf: 2, bay: 2 };

export function buildTower(onProgress = () => {}) {
  const scene = new THREE.Scene();
  const night = { value: 1 };

  // ---------------- sky ----------------
  const skyU = {
    uNight: night,
    uSun: { value: new THREE.Vector3(-0.35, 0.06, 1).normalize() },
    dTop: { value: new THREE.Color('#2a64b8') }, dMid: { value: new THREE.Color('#78aee8') }, dHor: { value: new THREE.Color('#dfeaf3') },
    nTop: { value: new THREE.Color('#050f2b') }, nMid: { value: new THREE.Color('#1f3f86') }, nHor: { value: new THREE.Color('#e7988a') },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(5000, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: skyU,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
      fragmentShader: `
        uniform float uNight; uniform vec3 uSun;
        uniform vec3 dTop,dMid,dHor,nTop,nMid,nHor;
        varying vec3 vDir;
        float hash(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        void main(){
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 day = mix(dHor, dMid, smoothstep(0.0, 0.22, h));
          day = mix(day, dTop, smoothstep(0.22, 0.85, h));
          vec3 nig = mix(nHor, nMid, smoothstep(0.0, 0.18, h));
          nig = mix(nig, nTop, smoothstep(0.18, 0.7, h));
          vec3 col = mix(day, nig, uNight);
          float s = max(dot(d, uSun), 0.0);
          col += mix(vec3(1.0,0.95,0.85)*0.35, vec3(1.0,0.55,0.35)*0.55, uNight) * pow(s, 6.0);
          col += mix(vec3(1.0), vec3(1.0,0.7,0.5), uNight) * pow(s, 400.0) * (1.0-uNight) * 4.0;
          // stars
          vec3 sp = floor(d*420.0);
          float st = step(0.9975, hash(sp)) * smoothstep(0.15, 0.6, h) * uNight;
          col += st * 0.9;
          if (h < 0.0) col = mix(day, nig, uNight) * 0.9;
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
  );
  scene.add(sky);

  const fogColorDay = new THREE.Color('#c9dbea');
  const fogColorNight = new THREE.Color('#33406e');
  scene.fog = new THREE.FogExp2(fogColorNight.clone(), 0.00042);

  // ---------------- lights ----------------
  const hemi = new THREE.HemisphereLight(0x8fb0ff, 0x1a1a22, 0.6);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffc8a0, 1.2);
  sun.position.set(-300, 120, -600);
  scene.add(sun);

  // ---------------- water ----------------
  const wn = waterNormals();
  const water = new Water(new THREE.PlaneGeometry(14000, 14000), {
    textureWidth: 1024, textureHeight: 1024,
    waterNormals: wn,
    sunDirection: new THREE.Vector3(-0.35, 0.2, -1).normalize(),
    sunColor: 0xffb090,
    waterColor: 0x061430,
    distortionScale: 2.2,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  water.material.uniforms.size.value = 6;
  scene.add(water);
  onProgress();

  // ---------------- land ----------------
  const land = new THREE.Mesh(
    new THREE.BoxGeometry(8000, 4, 4000),
    new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.95 })
  );
  land.position.set(0, -0.5, 1975);
  scene.add(land);
  // promenade lights
  const lampGeo = new THREE.SphereGeometry(0.35, 8, 6);
  const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.75, 0.45).multiplyScalar(6) });
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, 260);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 260; i++) {
    m4.makeTranslation(-1300 + i * 10, 4.5, -27);
    lamps.setMatrixAt(i, m4);
  }
  scene.add(lamps);

  // ---------------- city (procedural shader) ----------------
  const cityU = {
    uNight: night,
    uFogColor: { value: fogColorNight.clone() },
    uFogDensity: { value: 0.00042 },
  };
  const cityMat = new THREE.ShaderMaterial({
    uniforms: cityU,
    vertexShader: `
      varying vec3 vWorld; varying vec3 vN; varying float vSeed;
      void main(){
        mat4 m = modelMatrix * instanceMatrix;
        vec4 wp = m * vec4(position,1.0);
        vWorld = wp.xyz;
        vN = normalize(mat3(m) * normal);
        vSeed = instanceMatrix[3].x*0.131 + instanceMatrix[3].z*0.717;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uNight; uniform vec3 uFogColor; uniform float uFogDensity;
      varying vec3 vWorld; varying vec3 vN; varying float vSeed;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      void main(){
        vec3 n = normalize(vN);
        float top = step(0.5, n.y);
        vec2 fc = abs(n.x) > 0.5 ? vec2(vWorld.z, vWorld.y) : vec2(vWorld.x, vWorld.y);
        vec2 cell = fc / vec2(3.2, 3.6);
        vec2 id = floor(cell); vec2 f = fract(cell);
        float win = step(0.16,f.x)*step(f.x,0.84)*step(0.22,f.y)*step(f.y,0.82)*(1.0-top);
        float h = hash(id + vSeed);
        float band = step(0.5, hash(vec2(id.y, vSeed)));
        float lit = step(0.5 + band*0.2, h) * win;
        vec3 litCol = mix(vec3(1.0,0.72,0.42), vec3(0.75,0.86,1.0), step(0.92, h));
        float shade = 0.62 + 0.38*dot(n, normalize(vec3(-0.4,0.7,-0.6)));
        vec3 baseDay = mix(vec3(0.42,0.45,0.5), vec3(0.62,0.6,0.56), hash(vec2(vSeed))) * shade;
        baseDay = mix(baseDay, vec3(0.2,0.28,0.38)*shade*1.4, win*0.75);
        vec3 baseNight = vec3(0.025,0.032,0.06)*(0.6+0.4*shade) + win*vec3(0.01,0.02,0.04);
        vec3 col = mix(baseDay, baseNight, uNight);
        col += lit * litCol * uNight * (0.9 + 2.2*hash(id*1.7+vSeed));
        float d = length(vWorld - cameraPosition);
        float fogF = 1.0 - exp(-pow(d*uFogDensity, 2.0)*1.6);
        col = mix(col, uFogColor, clamp(fogF,0.0,1.0));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const r = rng(77);
  const COUNT = 1400;
  const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, 0.5, 0);
  const city = new THREE.InstancedMesh(bGeo, cityMat, COUNT);
  let k = 0;
  const q = new THREE.Quaternion();
  const sV = new THREE.Vector3(), pV = new THREE.Vector3();
  while (k < COUNT) {
    const x = (r() - 0.5) * 2600;
    const z = -10 + Math.pow(r(), 0.8) * 1800;
    const dCenter = Math.hypot(x, z - 40);
    if (dCenter < 60) continue;
    if (Math.abs(x) < 150 && z < 140) continue; // keep the waterfront plaza clear
    // keep a corridor so the tower reads clearly from the bay
    const w = 14 + r() * 26, dd = 14 + r() * 26;
    let hgt = 12 + Math.pow(r(), 2.4) * 120 * Math.max(0.35, 1 - dCenter / 1400);
    if (dCenter < 450) hgt = Math.min(hgt, 26 + dCenter * 0.1);
    sV.set(w, hgt, dd); pV.set(x, 1.5, z);
    m4.compose(pV, q, sV);
    city.setMatrixAt(k++, m4);
  }
  scene.add(city);
  onProgress();

  // ---------------- far shore skyline across the bay (left) ----------------
  const far = new THREE.InstancedMesh(bGeo, cityMat, 500);
  for (let i = 0; i < 500; i++) {
    const x = -2600 + r() * 1500, z = -1600 - r() * 900;
    const h = 8 + Math.pow(r(), 2.5) * 90;
    sV.set(18 + r() * 30, h, 18 + r() * 30); pV.set(x, 0, z);
    m4.compose(pV, q, sV); far.setMatrixAt(i, m4);
  }
  scene.add(far);
  const farLand = new THREE.Mesh(new THREE.BoxGeometry(2000, 2, 1200), land.material);
  farLand.position.set(-1850, 0, -2100);
  scene.add(farLand);

  // ---------------- bridge ----------------
  const bridge = new THREE.Group();
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x3a3f4a, roughness: 0.6, metalness: 0.3 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1400, 4, 22), bridgeMat);
  deck.position.y = 40; bridge.add(deck);
  const pylonGeo = new THREE.BoxGeometry(8, 150, 8);
  [-350, 350].forEach((px) => {
    [-11, 11].forEach((pz) => {
      const p = new THREE.Mesh(pylonGeo, bridgeMat); p.position.set(px, 75, pz); bridge.add(p);
    });
    const cross = new THREE.Mesh(new THREE.BoxGeometry(6, 6, 30), bridgeMat); cross.position.set(px, 140, 0); bridge.add(cross);
  });
  const cablePts = [];
  for (let i = 0; i <= 80; i++) {
    const x = -700 + (1400 * i) / 80;
    let y;
    if (x < -350) { const t = (x + 700) / 350; y = 44 + 106 * t * t; }
    else if (x < 350) { const t = (x + 350) / 700; y = 150 - 400 * t * (1 - t) * 0.5 - 0; y = Math.max(y, 48); }
    else { const t = (700 - x) / 350; y = 44 + 106 * t * t; }
    cablePts.push(new THREE.Vector3(x, y, 0));
  }
  const cableGeo = new THREE.BufferGeometry().setFromPoints(cablePts);
  const lightMatB = new THREE.LineBasicMaterial({ color: new THREE.Color(1.0, 0.8, 0.55).multiplyScalar(3) });
  [-11, 11].forEach((z) => { const l = new THREE.Line(cableGeo, lightMatB); l.position.z = z; bridge.add(l); });
  const bl = new THREE.InstancedMesh(new THREE.SphereGeometry(1.4, 6, 4), lampMat, 140);
  for (let i = 0; i < 140; i++) { m4.makeTranslation(-700 + i * 10, 43, i % 2 ? 11 : -11); bl.setMatrixAt(i, m4); }
  bridge.add(bl);
  bridge.position.set(-1250, 0, -900);
  bridge.rotation.y = 0.55;
  scene.add(bridge);

  // ---------------- the tower ----------------
  const tower = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0xbfb39f, roughness: 0.75, metalness: 0.05 });
  const stoneDark = new THREE.MeshStandardMaterial({ color: 0x8c8272, roughness: 0.8 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8b070, roughness: 0.35, metalness: 0.6, emissive: 0xffb860, emissiveIntensity: 1.2 });
  const facadeMats = [];

  // podium
  const pod = new THREE.Mesh(new THREE.BoxGeometry(46, 14.4, 46), stoneDark);
  pod.position.y = 7.2; tower.add(pod);
  // lobby glow band
  const lobbyMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.78, 0.5).multiplyScalar(2.2) });
  const lobby = new THREE.Mesh(new THREE.BoxGeometry(44, 3.2, 46.2), lobbyMat);
  lobby.position.y = 2.6; tower.add(lobby);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(18, 0.8, 8), stone);
  canopy.position.set(0, 6.4, -26); tower.add(canopy);

  let targetWin = null;
  SEGMENTS.forEach((sg, si) => {
    const floors = sg.f1 - sg.f0;
    const h = floors * FLOOR_H;
    const y0 = sg.f0 * FLOOR_H;
    const mats = [];
    for (let face = 0; face < 6; face++) {
      if (face === 2 || face === 3) { mats.push(stoneDark); continue; }
      const isFront = face === 5;
      const forced = isFront && si === TARGET.seg ? [[TARGET.lf, TARGET.bay]] : null;
      const fx = facade(floors, sg.bays, 100 + si * 10 + face, forced, si === 0 ? 2 : 4);
      const m = new THREE.MeshStandardMaterial({
        map: fx.map, emissiveMap: fx.emissive, emissive: 0xffffff, emissiveIntensity: 1.6,
        roughness: 0.5, metalness: 0.08,
      });
      facadeMats.push(m);
      mats.push(m);
    }
    const body = new THREE.Mesh(new THREE.BoxGeometry(sg.w, h, sg.w), mats);
    body.position.y = y0 + h / 2;
    tower.add(body);

    // vertical piers (relief)
    const bayW = sg.w / sg.bays;
    const pier = new THREE.BoxGeometry(0.55, h, 0.7);
    const piers = new THREE.InstancedMesh(pier, stone, (sg.bays + 1) * 4);
    let pi = 0;
    for (let side = 0; side < 4; side++) {
      for (let b = 0; b <= sg.bays; b++) {
        const t = -sg.w / 2 + b * bayW;
        const off = sg.w / 2 + 0.3;
        let x, z;
        if (side === 0) { x = t; z = -off; } else if (side === 1) { x = t; z = off; }
        else if (side === 2) { x = -off; z = t; } else { x = off; z = t; }
        const rot = side < 2 ? 0 : Math.PI / 2;
        m4.makeRotationY(rot).setPosition(x, y0 + h / 2, z);
        piers.setMatrixAt(pi++, m4);
      }
    }
    tower.add(piers);

    // cornice
    const cor = new THREE.Mesh(new THREE.BoxGeometry(sg.w + 1.6, 1.0, sg.w + 1.6), stone);
    cor.position.y = y0 + h + 0.5; tower.add(cor);
    const corGlow = new THREE.Mesh(new THREE.BoxGeometry(sg.w + 1.7, 0.18, sg.w + 1.7), gold);
    corGlow.position.y = y0 + h + 0.05; tower.add(corGlow);

    if (si === TARGET.seg) {
      const cw = 40, ch = 56;
      const u = (TARGET.bay + 0.5) / sg.bays;
      const x = sg.w / 2 - u * sg.w;
      const yv = y0 + (TARGET.lf + (ch - (8 + (ch - 18) / 2)) / ch) * FLOOR_H;
      targetWin = {
        pos: new THREE.Vector3(x, yv, -sg.w / 2),
        w: bayW * (cw - 14) / cw, h: FLOOR_H * (ch - 18) / ch,
      };
    }
  });

  // crown
  const topY = 41 * FLOOR_H + 1;
  const tiers = [[14, 6], [10.5, 6], [7, 7]];
  let y = topY;
  tiers.forEach(([w, h], i) => {
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), gold);
    t.position.y = y + h / 2; tower.add(t);
    // vertical fins on crown
    const finGeo = new THREE.BoxGeometry(0.5, h + 0.4, 0.5);
    const fins = new THREE.InstancedMesh(finGeo, stone, 16);
    let fi = 0;
    for (let s = 0; s < 4; s++) for (let j = 0; j < 4; j++) {
      const tt = -w / 2 + (j + 0.5) * (w / 4);
      const off = w / 2 + 0.2;
      const [fx, fz] = s === 0 ? [tt, -off] : s === 1 ? [tt, off] : s === 2 ? [-off, tt] : [off, tt];
      m4.makeTranslation(fx, y + h / 2, fz); fins.setMatrixAt(fi++, m4);
    }
    tower.add(fins);
    y += h;
  });
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 1.6, 34, 12), stone);
  spire.position.y = y + 17; tower.add(spire);
  const beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.1, 0.05).multiplyScalar(8) });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), beaconMat);
  beacon.position.y = y + 34.5; tower.add(beacon);

  // crown uplight halo
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false });
  const halo = new THREE.Mesh(new THREE.CylinderGeometry(9, 12, 22, 24, 1, true), haloMat);
  halo.position.y = topY + 10; tower.add(halo);

  scene.add(tower);

  // window that shows the real suite render
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(targetWin.w, targetWin.h), winMat);
  win.position.copy(targetWin.pos); win.position.z -= 0.03;
  win.rotation.y = Math.PI;
  scene.add(win);
  // soft glow around target window to draw the eye
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd6a0, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(targetWin.w * 2.2, targetWin.h * 1.8), glowMat);
  glow.position.copy(win.position); glow.position.z -= 0.05; glow.rotation.y = Math.PI;
  scene.add(glow);

  // env map from sky
  const envScene = new THREE.Scene();
  const envSky = sky.clone(); envSky.material = sky.material; envScene.add(envSky);

  let t = 0;
  function update(dt, n) {
    t += dt;
    night.value = n;
    water.material.uniforms.time.value += dt * 0.35;
    beaconMat.color.setRGB(1, 0.1, 0.05).multiplyScalar(Math.sin(t * 2.4) > 0.6 ? 10 : 0.6);
    const fc = fogColorDay.clone().lerp(fogColorNight, n);
    scene.fog.color.copy(fc);
    cityU.uFogColor.value.copy(fc);
    hemi.intensity = THREE.MathUtils.lerp(1.4, 0.45, n);
    hemi.color.set(n > 0.5 ? 0x8fb0ff : 0xcfe4ff);
    sun.intensity = THREE.MathUtils.lerp(3.2, 0.9, n);
    sun.color.set(0xffc8a0).lerp(new THREE.Color(0xfff4e6), 1 - n);
    facadeMats.forEach((m) => (m.emissiveIntensity = THREE.MathUtils.lerp(0.08, 1.7, n)));
    gold.emissiveIntensity = THREE.MathUtils.lerp(0.05, 1.3, n);
    lampMat.color.setRGB(1.0, 0.75, 0.45).multiplyScalar(THREE.MathUtils.lerp(0.4, 6, n));
    lobbyMat.color.setRGB(1.0, 0.78, 0.5).multiplyScalar(THREE.MathUtils.lerp(0.6, 1.1, n));
    haloMat.opacity = 0.18 * n;
    water.material.uniforms.waterColor.value.set(0x061430).lerp(new THREE.Color(0x1d4c7a), 1 - n);
    water.material.uniforms.sunColor.value.set(0xffb090).lerp(new THREE.Color(0xffffff), 1 - n);
    winMat.color.setScalar(THREE.MathUtils.lerp(0.95, 0.8, n));
  }

  return { scene, envScene, update, targetWin, win, winMat, glowMat, sky };
}
