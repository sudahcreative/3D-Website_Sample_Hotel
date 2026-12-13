import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import * as T from './textures.js';

export const ROOM = { x0: -7, x1: 7, z0: -5, z1: 5, h: 3.3, soffit: 3.0 };

export const ZONES = {
  living: { label: 'Living Lounge', focus: [-4.3, 0.7, 0.3], view: [-1.5, 1.6, 2.9], desc: 'A bouclé lounge arranged around a 2.4 m linear fireplace, wrapped in book-matched walnut.', facts: ['Seats 6', 'Linear fireplace', 'Bay-view corner'] },
  dining: { label: 'Dining & View', focus: [-1.0, 1.0, -3.4], view: [-3.0, 1.6, 0.9], desc: 'Floor-to-ceiling glass on two sides. Private dining for three with in-suite chef service.', facts: ['Private chef on request', '180° view', 'Sunset-facing'] },
  bedroom: { label: 'King Bedroom', focus: [2.6, 0.6, 1.8], view: [6.1, 1.65, -0.2], desc: 'A 2 × 2.2 m king bed faces the corner glass, screened by walnut slats for privacy.', facts: ['600TC Egyptian cotton', 'Pillow menu', 'Blackout sheers'] },
  bath: { label: 'Rain Bath', focus: [5.3, 0.55, -3.5], view: [2.6, 1.55, -1.0], desc: 'A freestanding stone tub set right against the glass — a private soak 140 m above the bay.', facts: ['Freestanding stone tub', 'Rain shower', 'Twin vanity'] },
  bar: { label: 'Private Bar', focus: [-5.1, 1.2, 4.5], view: [-2.4, 1.7, 2.6], desc: 'A marble-topped bar with curated spirits. Champagne is chilled before you arrive.', facts: ['Curated spirits', 'Champagne on arrival', 'Wine fridge'] },
};

export function buildSuite(onProgress = () => {}) {
  RectAreaLightUniformsLib.init();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b0f19');
  const inspectables = [];
  const shadowTex = T.contactShadow();

  // ---------- materials ----------
  const oak = T.oakFloor(); onProgress();
  oak.map.repeat.set(14 / 1.6, 10 / 1.6); oak.roughnessMap.repeat.copy(oak.map.repeat);
  const walnutTex = T.walnut(5); onProgress();
  const marbleTex = T.marble(2); onProgress();
  const neroTex = T.marble(9, [34, 33, 34], [190, 185, 178]); onProgress();
  const boucle = T.fabric('#ece7de', 3, 1.4);
  const linen = T.fabric('#f6f3ee', 5, 0.8);
  const sand = T.fabric('#b8a48b', 8, 1.0);
  const terracotta = T.fabric('#a85b3c', 9, 1.0);
  const sage = T.fabric('#8d9a84', 10, 1.0);
  const charcoal = T.fabric('#4a4744', 12, 1.0);
  onProgress();
  const plasterTex = T.plaster('#ece7df');
  const rugTex = T.rug('#d6ccbb', '#a8957a');
  const rug2Tex = T.rug('#bfb6aa', '#8d8172');
  onProgress();

  const M = {
    floor: new THREE.MeshStandardMaterial({ map: oak.map, roughnessMap: oak.roughnessMap, roughness: 0.75, metalness: 0, envMapIntensity: 0.8 }),
    walnut: new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.55, metalness: 0 }),
    walnutDark: new THREE.MeshStandardMaterial({ map: walnutTex, color: 0x9a8a80, roughness: 0.5 }),
    plaster: new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.92 }),
    ceiling: new THREE.MeshStandardMaterial({ color: 0xf4f1ec, roughness: 0.95, emissive: 0xffe2c0, emissiveMap: T.ceilingGlow(), emissiveIntensity: 0.6, side: THREE.FrontSide }),
    soffit: new THREE.MeshStandardMaterial({ color: 0xf1eee9, roughness: 0.95 }),
    cove: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.82, 0.62).multiplyScalar(3) }),
    downlight: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.9, 0.75).multiplyScalar(4) }),
    marble: new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.18, metalness: 0 }),
    nero: new THREE.MeshStandardMaterial({ map: neroTex, roughness: 0.2 }),
    boucle: new THREE.MeshStandardMaterial({ map: boucle.map, bumpMap: boucle.bump, bumpScale: 1.2, roughness: 1 }),
    linen: new THREE.MeshStandardMaterial({ map: linen.map, bumpMap: linen.bump, bumpScale: 0.6, roughness: 0.95 }),
    sand: new THREE.MeshStandardMaterial({ map: sand.map, bumpMap: sand.bump, bumpScale: 0.8, roughness: 1 }),
    terracotta: new THREE.MeshStandardMaterial({ map: terracotta.map, bumpMap: terracotta.bump, bumpScale: 0.8, roughness: 1 }),
    sage: new THREE.MeshStandardMaterial({ map: sage.map, bumpMap: sage.bump, bumpScale: 0.8, roughness: 1 }),
    charcoal: new THREE.MeshStandardMaterial({ map: charcoal.map, bumpMap: charcoal.bump, bumpScale: 0.8, roughness: 1 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x8b4f2c, roughness: 0.48, metalness: 0 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc49a5c, roughness: 0.28, metalness: 1 }),
    black: new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.4, metalness: 0.6 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x2b2622, roughness: 0.35, metalness: 0.8 }),
    ceramic: new THREE.MeshStandardMaterial({ color: 0xf6f4ef, roughness: 0.2, metalness: 0 }),
    ceramicMatte: new THREE.MeshStandardMaterial({ color: 0xe9e3d8, roughness: 0.6 }),
    stoneware: new THREE.MeshStandardMaterial({ color: 0x5b5148, roughness: 0.85 }),
    shade: new THREE.MeshStandardMaterial({ color: 0xf3e6d0, emissive: 0xffc98a, emissiveIntensity: 1.4, roughness: 0.9, side: THREE.DoubleSide }),
    bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.85, 0.6).multiplyScalar(6) }),
    glass: new THREE.MeshBasicMaterial({ color: 0xc8d6e2, transparent: true, opacity: 0.05, depthWrite: false }),
    leaf: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, side: THREE.DoubleSide }),
    leaf2: new THREE.MeshStandardMaterial({ color: 0x55663f, roughness: 0.75, flatShading: true }),
    bark: new THREE.MeshStandardMaterial({ color: 0x5e5246, roughness: 0.95 }),
    rug: new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 }),
    rug2: new THREE.MeshStandardMaterial({ map: rug2Tex, roughness: 1 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xd9d5cf, roughness: 0.9 }),
    water: new THREE.MeshPhysicalMaterial({ color: 0xbfd8e0, roughness: 0.15, transparent: true, opacity: 0.55, envMapIntensity: 1.5 }),
    art: new THREE.MeshStandardMaterial({ map: T.artwork(4), roughness: 0.85 }),
    shadow: new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.9, color: 0x000000, alphaMap: shadowTex }),
  };
  M.shadow = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false, alphaMap: shadowTex, opacity: 0.75 });
  [M.walnut, M.walnutDark].forEach((m) => { m.map = walnutTex; });
  onProgress();

  // ---------- helpers ----------
  const add = (parent, mesh, x = 0, y = 0, z = 0) => {
    mesh.position.set(x, y, z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (p, w, h, d, m, x, y, z) => add(p, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z);
  const rbox = (p, w, h, d, r, m, x, y, z, seg = 3) => add(p, new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) * 0.999), m), x, y, z);
  const cyl = (p, rt, rb, h, m, x, y, z, seg = 32) => add(p, new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m), x, y, z);
  const shadowDecal = (p, w, d, x, z, op = 0.75, y = 0.006) => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M.shadow.clone());
    s.material.opacity = op;
    s.rotation.x = -Math.PI / 2; s.position.set(x, y, z); s.renderOrder = 1;
    p.add(s); return s;
  };
  const group = (x = 0, y = 0, z = 0, ry = 0, info = null, zone = null) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    if (info) { g.userData.inspect = info; inspectables.push(g); }
    if (zone) g.userData.zone = zone;
    scene.add(g); return g;
  };
  const uvScale = (geo, sx, sy) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); return geo; };

  // ---------- shell ----------
  const shell = new THREE.Group(); scene.add(shell);
  const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), M.floor);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; shell.add(floor);
  // structural slab (visible in dollhouse)
  const slab = box(shell, W + 0.6, 0.45, D + 0.6, M.concrete, 0, -0.226, 0);
  slab.castShadow = false;

  // ceiling (central field + soffit band)
  const ceilGroup = new THREE.Group(); scene.add(ceilGroup);
  const inset = 0.75;
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W - inset * 2, D - inset * 2), M.ceiling);
  ceil.rotation.x = Math.PI / 2; ceil.position.y = ROOM.h; ceilGroup.add(ceil);
  const sH = ROOM.h - ROOM.soffit;
  const sy = ROOM.soffit + sH / 2;
  box(ceilGroup, W, sH, inset, M.soffit, 0, sy, ROOM.z0 + inset / 2);
  box(ceilGroup, W, sH, inset, M.soffit, 0, sy, ROOM.z1 - inset / 2);
  box(ceilGroup, inset, sH, D - inset * 2, M.soffit, ROOM.x0 + inset / 2, sy, 0);
  box(ceilGroup, inset, sH, D - inset * 2, M.soffit, ROOM.x1 - inset / 2, sy, 0);
  // cove LED strips on the soffit's inner lip
  const covT = 0.03;
  box(ceilGroup, W - inset * 2, covT, covT, M.cove, 0, ROOM.soffit + 0.005, ROOM.z0 + inset);
  box(ceilGroup, W - inset * 2, covT, covT, M.cove, 0, ROOM.soffit + 0.005, ROOM.z1 - inset);
  box(ceilGroup, covT, covT, D - inset * 2, M.cove, ROOM.x0 + inset, ROOM.soffit + 0.005, 0);
  box(ceilGroup, covT, covT, D - inset * 2, M.cove, ROOM.x1 - inset, ROOM.soffit + 0.005, 0);
  // downlights in soffit
  const dlGeo = new THREE.CircleGeometry(0.045, 16);
  for (let x = -6; x <= 6; x += 2) {
    [ROOM.z1 - inset / 2].forEach((z) => { const d = new THREE.Mesh(dlGeo, M.downlight); d.rotation.x = Math.PI / 2; d.position.set(x, ROOM.soffit - 0.002, z); ceilGroup.add(d); });
  }
  ceilGroup.traverse((o) => { o.castShadow = false; });

  // ---- glass walls (back z0 and right x1) ----
  const glassGroup = new THREE.Group(); scene.add(glassGroup);
  const gH = ROOM.h;
  const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(W, gH), M.glass);
  backGlass.position.set(0, gH / 2, ROOM.z0); glassGroup.add(backGlass);
  const rightGlass = new THREE.Mesh(new THREE.PlaneGeometry(D, gH), M.glass);
  rightGlass.rotation.y = -Math.PI / 2; rightGlass.position.set(ROOM.x1, gH / 2, 0); glassGroup.add(rightGlass);
  for (let i = 0; i <= 8; i++) {
    const x = ROOM.x0 + (W * i) / 8;
    box(glassGroup, 0.05, gH, 0.09, M.bronze, x, gH / 2, ROOM.z0);
  }
  for (let i = 0; i <= 5; i++) {
    const z = ROOM.z0 + (D * i) / 5;
    box(glassGroup, 0.09, gH, 0.05, M.bronze, ROOM.x1, gH / 2, z);
  }
  box(glassGroup, W, 0.05, 0.1, M.bronze, 0, 0.025, ROOM.z0);
  box(glassGroup, 0.1, 0.05, D, M.bronze, ROOM.x1, 0.025, 0);
  box(glassGroup, 0.22, gH, 0.22, M.bronze, ROOM.x1, gH / 2, ROOM.z0);
  glassGroup.traverse((o) => { o.castShadow = false; });

  // ---- solid walls: left (x0) and front (z1) — these drop away in dollhouse view ----
  const leftWall = new THREE.Group(); scene.add(leftWall);
  const frontWall = new THREE.Group(); scene.add(frontWall);
  box(leftWall, 0.2, ROOM.h, D, M.plaster, ROOM.x0 - 0.1, ROOM.h / 2, 0);
  box(frontWall, W + 0.4, ROOM.h, 0.2, M.plaster, 0, ROOM.h / 2, ROOM.z1 + 0.1);
  // walnut slat paneling on left wall
  const slatGeo = new THREE.BoxGeometry(0.05, ROOM.soffit, 0.07);
  uvScale(slatGeo, 0.2, 1);
  const nSlats = Math.floor(D / 0.1);
  const slats = new THREE.InstancedMesh(slatGeo, M.walnut, nSlats);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < nSlats; i++) { m4.makeTranslation(ROOM.x0 + 0.045, ROOM.soffit / 2, ROOM.z0 + 0.05 + i * 0.1); slats.setMatrixAt(i, m4); }
  slats.castShadow = false; slats.receiveShadow = true;
  leftWall.add(slats);
  box(leftWall, 0.02, ROOM.soffit, D, M.walnutDark, ROOM.x0 + 0.01, ROOM.soffit / 2, 0).material = new THREE.MeshStandardMaterial({ color: 0x1c140f, roughness: 0.9 });
  // artwork above fireplace
  const art = new THREE.Group(); leftWall.add(art);
  box(art, 0.05, 1.12, 1.72, M.bronze, ROOM.x0 + 0.13, 2.05, 0.3);
  const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), M.art);
  artPlane.rotation.y = Math.PI / 2; artPlane.position.set(ROOM.x0 + 0.16, 2.05, 0.3); art.add(artPlane);
  // door on front wall
  const door = new THREE.Group(); frontWall.add(door);
  box(door, 1.1, 2.7, 0.06, M.walnut, -0.8, 1.35, ROOM.z1 - 0.03);
  box(door, 1.2, 2.76, 0.03, M.bronze, -0.8, 1.38, ROOM.z1 - 0.005);
  cyl(door, 0.012, 0.012, 0.5, M.brass, -0.38, 1.1, ROOM.z1 - 0.1, 8);
  onProgress();

  // ---------- LIVING ----------
  // rug
  const rugL = new THREE.Mesh(new RoundedBoxGeometry(4.0, 0.015, 5.0, 2, 0.007), M.rug);
  rugL.position.set(-4.35, 0.008, 0.3); rugL.receiveShadow = true; scene.add(rugL);

  // fireplace
  const fp = group(ROOM.x0 + 0.25, 0, 0.3, 0, { title: 'Linear Fireplace', desc: '2.4 m bioethanol flame set in Nero Marquina marble. Real warmth, no smoke.' }, 'living');
  box(fp, 0.4, 1.0, 3.4, M.nero, 0, 0.5, 0);
  box(fp, 0.05, 0.36, 2.5, new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.6 }), 0.18, 0.5, 0);
  const flameMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uI: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
    fragmentShader: `
      varying vec2 vUv; uniform float uTime; uniform float uI;
      float h(float n){ return fract(sin(n)*43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.-2.*f);
        float a=h(i.x+i.y*57.), b=h(i.x+1.+i.y*57.), c=h(i.x+(i.y+1.)*57.), d=h(i.x+1.+(i.y+1.)*57.);
        return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
      void main(){
        vec2 p = vUv; float t = uTime;
        float n = noise(vec2(p.x*18.0, p.y*3.0 - t*3.0))*0.6 + noise(vec2(p.x*40.0, p.y*6.0 - t*5.0))*0.4;
        float shape = smoothstep(0.0, 0.15, p.y) * (1.0 - smoothstep(0.15, 0.95, p.y + n*0.45 - 0.1));
        vec3 col = mix(vec3(1.0,0.35,0.05), vec3(1.0,0.85,0.45), shape);
        float edge = smoothstep(0.0,0.04,p.x)*smoothstep(1.0,0.96,p.x);
        gl_FragColor = vec4(col*shape*edge*3.0*uI, shape*edge);
      }`,
  });
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.32), flameMat);
  flame.rotation.y = Math.PI / 2; flame.position.set(0.21, 0.5, 0); fp.add(flame);
  box(fp, 0.08, 0.04, 2.4, M.bronze, 0.2, 0.34, 0);
  const fireLight = new THREE.PointLight(0xff8a3c, 2.0, 7, 2);
  fireLight.position.set(ROOM.x0 + 0.9, 0.6, 0.3); scene.add(fireLight);
  // decor on mantle
  const vase = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.09, 0.01], [0.12, 0.12], [0.07, 0.3], [0.05, 0.36], [0.06, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)), 24), M.stoneware);
  add(fp, vase, 0, 1.0, -1.3);
  [0.1, 0.13, 0.08].forEach((h, i) => cyl(fp, 0.05 + i * 0.01, 0.06, h, i === 1 ? M.ceramicMatte : M.stoneware, 0, 1.0 + h / 2, 1.2 + i * 0.13, 16));

  // sofa (faces -x)
  const sofa = group(-2.55, 0, 0.3, -Math.PI / 2, { title: 'Bouclé Lounge Sofa', desc: 'A 3.2 m custom sofa upholstered in Italian bouclé, facing the fireplace.' }, 'living');
  rbox(sofa, 2.95, 0.1, 0.85, 0.02, M.black, 0, 0.05, 0);
  rbox(sofa, 3.2, 0.3, 1.0, 0.06, M.boucle, 0, 0.25, 0);
  for (let i = -1; i <= 1; i++) {
    const c = rbox(sofa, 0.92, 0.17, 0.78, 0.08, M.boucle, i * 0.94, 0.48, 0.08, 4);
    c.scale.y = 1;
  }
  rbox(sofa, 3.2, 0.48, 0.24, 0.1, M.boucle, 0, 0.62, -0.38);
  for (let i = -1; i <= 1; i++) {
    const b = rbox(sofa, 0.92, 0.46, 0.2, 0.1, M.boucle, i * 0.94, 0.8, -0.2, 4);
    b.rotation.x = -0.16;
  }
  rbox(sofa, 0.18, 0.6, 1.0, 0.08, M.boucle, -1.56, 0.4, 0);
  rbox(sofa, 0.18, 0.6, 1.0, 0.08, M.boucle, 1.56, 0.4, 0);
  const p1 = rbox(sofa, 0.46, 0.44, 0.14, 0.07, M.terracotta, -1.18, 0.78, -0.05, 4); p1.rotation.set(-0.25, 0.25, 0.05);
  const p2 = rbox(sofa, 0.42, 0.42, 0.13, 0.07, M.sage, 1.15, 0.77, -0.05, 4); p2.rotation.set(-0.25, -0.3, -0.06);
  const throwB = rbox(sofa, 0.5, 0.03, 0.9, 0.015, M.charcoal, 1.05, 0.57, 0.12); throwB.rotation.z = 0.05;
  shadowDecal(scene, 1.4, 3.6, -2.55, 0.3, 0.8);

  // coffee tables
  const ct = group(-4.4, 0, 0.3, 0, { title: 'Travertine Coffee Tables', desc: 'Nested sculptural tables in honed marble, styled with art books.' }, 'living');
  cyl(ct, 0.42, 0.42, 0.32, M.marble, 0, 0.16, -0.35, 48);
  cyl(ct, 0.58, 0.58, 0.05, M.marble, 0, 0.345, -0.35, 48);
  cyl(ct, 0.3, 0.3, 0.24, M.marble, 0.15, 0.12, 0.65, 40);
  cyl(ct, 0.38, 0.38, 0.04, M.marble, 0.15, 0.26, 0.65, 40);
  box(ct, 0.3, 0.04, 0.22, M.terracotta, 0.1, 0.39, -0.45).rotation.y = 0.3;
  box(ct, 0.26, 0.035, 0.2, M.ceramicMatte, 0.1, 0.43, -0.45).rotation.y = 0.15;
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.stoneware);
  bowl.rotation.x = Math.PI; add(ct, bowl, -0.15, 0.5, -0.2);
  shadowDecal(scene, 1.6, 2.2, -4.4, 0.4, 0.6);

  // lounge chairs
  const chair = (x, z, ry) => {
    const g = group(x, 0, z, ry, { title: 'Cognac Leather Lounge Chair', desc: 'Hand-stitched saddle leather on a brushed bronze frame.' }, 'living');
    rbox(g, 0.82, 0.16, 0.78, 0.07, M.leather, 0, 0.36, 0.02, 4);
    const bk = rbox(g, 0.82, 0.6, 0.14, 0.07, M.leather, 0, 0.66, -0.34, 4); bk.rotation.x = -0.22;
    rbox(g, 0.07, 0.24, 0.72, 0.03, M.bronze, -0.42, 0.52, 0);
    rbox(g, 0.07, 0.24, 0.72, 0.03, M.bronze, 0.42, 0.52, 0);
    [[-0.38, -0.32], [0.38, -0.32], [-0.38, 0.34], [0.38, 0.34]].forEach(([lx, lz]) => cyl(g, 0.018, 0.014, 0.3, M.bronze, lx, 0.15, lz, 8));
    shadowDecal(scene, 1.1, 1.1, x, z, 0.7);
    return g;
  };
  chair(-4.4, -1.85, 0);
  chair(-4.4, 2.45, Math.PI);

  // arc floor lamp
  const lampLights = [];
  const arc = group(-1.9, 0, -1.45, 0, { title: 'Arc Floor Lamp', desc: 'Brass arc with a hand-spun shade, dimmable from the bedside panel.' }, 'living');
  cyl(arc, 0.22, 0.24, 0.06, M.nero, 0, 0.03, 0, 32);
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.05, 0), new THREE.Vector3(0.1, 2.6, 0), new THREE.Vector3(-1.15, 2.05, 0.95));
  add(arc, new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.014, 8), M.brass));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc49a5c, metalness: 1, roughness: 0.3, side: THREE.DoubleSide }));
  add(arc, dome, -1.15, 1.92, 0.95);
  add(arc, new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), M.bulb), -1.15, 1.9, 0.95);
  const arcLight = new THREE.PointLight(0xffc98a, 1.8, 5, 2);
  arcLight.position.set(-1.9 - 1.15, 1.75, -1.45 + 0.95); scene.add(arcLight); lampLights.push(arcLight);

  // olive tree
  const tree = (x, z, s = 1, info = true) => {
    const g = group(x, 0, z, Math.random() * 6, info ? { title: 'Olive Tree', desc: 'Living Mediterranean olive in a hand-thrown stoneware planter.' } : null, 'living');
    const pot = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.26, 0], [0.34, 0.1], [0.36, 0.5], [0.33, 0.55], [0, 0.5]].map(([a, b]) => new THREE.Vector2(a * s, b * s)), 32), M.stoneware);
    add(g, pot);
    const trunkC = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.45 * s, 0), new THREE.Vector3(0.08 * s, 0.9 * s, 0.03), new THREE.Vector3(-0.05 * s, 1.35 * s, -0.04), new THREE.Vector3(0.02 * s, 1.7 * s, 0.02)]);
    add(g, new THREE.Mesh(new THREE.TubeGeometry(trunkC, 20, 0.045 * s, 8), M.bark));
    const rr = T.rng(Math.floor(Math.abs(x * 100 + z * 7)) + 3);
    // branches + olive leaf clusters (instanced)
    const tips = [];
    for (let b = 0; b < 7; b++) {
      const a = (b / 7) * Math.PI * 2 + rr() * 0.6;
      const start = new THREE.Vector3(0.02 * s, (1.25 + rr() * 0.35) * s, 0);
      const end = new THREE.Vector3(Math.cos(a) * (0.35 + rr() * 0.25) * s, (1.7 + rr() * 0.55) * s, Math.sin(a) * (0.35 + rr() * 0.25) * s);
      const mid = start.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 0.08 * s, 0));
      add(g, new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(start, mid, end), 8, 0.014 * s, 5), M.bark));
      tips.push(end, start.clone().lerp(end, 0.6));
    }
    const leafGeo = new THREE.SphereGeometry(1, 5, 3);
    const NL = 900;
    const leaves = new THREE.InstancedMesh(leafGeo, M.leaf, NL);
    const dm = new THREE.Object3D(); const col = new THREE.Color();
    for (let i = 0; i < NL; i++) {
      const tip = tips[Math.floor(rr() * tips.length)];
      const rad = (0.05 + Math.pow(rr(), 0.7) * 0.26) * s;
      const th = rr() * Math.PI * 2, ph = Math.acos(2 * rr() - 1);
      dm.position.set(tip.x + Math.sin(ph) * Math.cos(th) * rad, tip.y + Math.cos(ph) * rad * 0.7, tip.z + Math.sin(ph) * Math.sin(th) * rad);
      dm.rotation.set(rr() * 3, rr() * 3, rr() * 3);
      dm.scale.set(0.055 * s, 0.009 * s, 0.016 * s);
      dm.updateMatrix(); leaves.setMatrixAt(i, dm.matrix);
      col.setHSL(0.2 + rr() * 0.05, 0.18 + rr() * 0.15, 0.3 + rr() * 0.22);
      leaves.setColorAt(i, col);
    }
    leaves.castShadow = true; leaves.receiveShadow = true;
    g.add(leaves);
    shadowDecal(scene, 1.0 * s, 1.0 * s, x, z, 0.7);
    return g;
  };
  tree(-6.3, -4.3, 1.05);
  onProgress();

  // ---------- DINING ----------
  const dn = group(-1.0, 0, -3.4, 0, { title: 'Private Dining', desc: 'Marble dining for three by the glass. In-suite chef service available on request.' }, 'dining');
  cyl(dn, 0.62, 0.62, 0.04, M.marble, 0, 0.74, 0, 48);
  cyl(dn, 0.08, 0.12, 0.7, M.bronze, 0, 0.37, 0, 16);
  cyl(dn, 0.34, 0.36, 0.03, M.bronze, 0, 0.015, 0, 32);
  // table setting
  cyl(dn, 0.1, 0.1, 0.01, M.ceramic, 0.3, 0.765, 0.15, 24);
  cyl(dn, 0.1, 0.1, 0.01, M.ceramic, -0.32, 0.765, 0.12, 24);
  const vase2 = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.08, 0.08], [0.03, 0.2], [0.035, 0.24]].map(([a, b]) => new THREE.Vector2(a, b)), 20), M.ceramicMatte);
  add(dn, vase2, 0, 0.76, -0.1);
  const branch = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.95, -0.1), new THREE.Vector3(0.05, 1.15, -0.12), new THREE.Vector3(0.14, 1.35, -0.08)]);
  add(dn, new THREE.Mesh(new THREE.TubeGeometry(branch, 10, 0.006, 4), M.bark));
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
    const g = new THREE.Group(); g.position.set(Math.cos(a) * 0.78, 0, Math.sin(a) * 0.78); g.rotation.y = -a - Math.PI / 2; dn.add(g);
    rbox(g, 0.48, 0.08, 0.46, 0.035, M.sand, 0, 0.47, 0, 3);
    const bk = rbox(g, 0.46, 0.4, 0.06, 0.03, M.sand, 0, 0.74, -0.22, 3); bk.rotation.x = -0.12;
    [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([lx, lz]) => cyl(g, 0.016, 0.013, 0.44, M.walnut, lx, 0.22, lz, 8));
  }
  shadowDecal(scene, 2.4, 2.4, -1.0, -3.4, 0.6);
  // pendant
  const pend = new THREE.Group(); pend.position.set(-1.0, 0, -3.4); scene.add(pend);
  cyl(pend, 0.004, 0.004, ROOM.h - 2.3, M.black, 0, 2.3 + (ROOM.h - 2.3) / 2, 0, 4);
  const globeMat = new THREE.MeshStandardMaterial({ color: 0xfff6ea, emissive: 0xffd6a0, emissiveIntensity: 2.2, roughness: 0.2, transparent: true, opacity: 0.95 });
  add(pend, new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 16), globeMat), 0, 2.12, 0).castShadow = false;
  const pendLight = new THREE.PointLight(0xffcf96, 2.5, 5, 2); pendLight.position.set(-1.0, 1.85, -3.4); scene.add(pendLight); lampLights.push(pendLight);

  // ---------- BAR ----------
  const bar = group(-5.1, 0, 4.55, 0, { title: 'Private Bar', desc: 'Curated spirits, a wine fridge and Champagne chilled before you arrive.' }, 'bar');
  box(bar, 3.0, 0.98, 0.62, M.walnut, 0, 0.49, 0);
  box(bar, 3.08, 0.04, 0.68, M.marble, 0, 1.0, -0.02);
  box(bar, 2.9, 0.06, 0.02, new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.8, 0.55).multiplyScalar(2) }), 0, 0.06, -0.3);
  const barWall = new THREE.Group(); frontWall.add(barWall);
  box(barWall, 3.0, 1.7, 0.03, M.nero, -5.1, 1.95, ROOM.z1 - 0.015);
  const shelfGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.8, 0.55).multiplyScalar(2.5) });
  const bottleCols = [0x7a4a1c, 0x2f4a2a, 0xd9e4e8, 0x5a2a1a, 0xb8862e, 0x223040];
  const rb = T.rng(31);
  [1.5, 1.95, 2.4].forEach((yy) => {
    box(barWall, 2.8, 0.04, 0.26, M.walnut, -5.1, yy, ROOM.z1 - 0.15);
    box(barWall, 2.7, 0.01, 0.02, shelfGlow, -5.1, yy - 0.025, ROOM.z1 - 0.06);
    for (let x = -6.4; x < -3.8; x += 0.16 + rb() * 0.12) {
      if (rb() < 0.25) continue;
      const h = 0.22 + rb() * 0.1;
      const mat = new THREE.MeshPhysicalMaterial({ color: bottleCols[Math.floor(rb() * bottleCols.length)], roughness: 0.18, transparent: true, opacity: 0.85 });
      cyl(barWall, 0.035, 0.038, h, mat, x, yy + 0.02 + h / 2, ROOM.z1 - 0.14, 12);
      cyl(barWall, 0.012, 0.016, 0.07, mat, x, yy + 0.02 + h + 0.035, ROOM.z1 - 0.14, 8);
    }
  });
  const stool = (x) => {
    const g = new THREE.Group(); g.position.set(x, 0, 3.95); bar.parent.add(g); g.userData.zone = 'bar';
    cyl(g, 0.2, 0.2, 0.07, M.leather, 0, 0.76, 0, 24);
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + Math.PI / 4; const l = cyl(g, 0.012, 0.012, 0.76, M.brass, Math.cos(a) * 0.15, 0.37, Math.sin(a) * 0.15, 6); l.rotation.set(Math.sin(a) * -0.08, 0, Math.cos(a) * 0.08); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.008, 6, 24), M.brass); ring.rotation.x = Math.PI / 2; add(g, ring, 0, 0.28, 0);
    shadowDecal(scene, 0.6, 0.6, x, 3.95, 0.6);
  };
  stool(-5.75); stool(-4.55);
  shadowDecal(scene, 3.4, 1.0, -5.1, 4.55, 0.7);
  onProgress();

  // ---------- PARTITION ----------
  const PX = 1.2, pz0 = -0.6, pz1 = ROOM.z1;
  const part = group(0, 0, 0, 0, { title: 'Walnut Slat Screen', desc: 'Floor-to-soffit walnut fins give the bedroom privacy while light passes through.' }, 'bedroom');
  const pSlatGeo = new THREE.BoxGeometry(0.12, ROOM.soffit, 0.045); uvScale(pSlatGeo, 0.3, 1);
  const nP = Math.floor((pz1 - pz0) / 0.09);
  const pSlats = new THREE.InstancedMesh(pSlatGeo, M.walnut, nP);
  for (let i = 0; i < nP; i++) { m4.makeTranslation(PX, ROOM.soffit / 2, pz0 + 0.03 + i * 0.09); pSlats.setMatrixAt(i, m4); }
  pSlats.castShadow = true; pSlats.receiveShadow = true; part.add(pSlats);
  box(part, 0.16, 0.04, pz1 - pz0, M.bronze, PX, 0.02, (pz0 + pz1) / 2);

  // ---------- BEDROOM ----------
  const rugB = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.015, 3.6, 2, 0.007), M.rug2);
  rugB.position.set(2.95, 0.008, 1.8); rugB.receiveShadow = true; scene.add(rugB);
  const bed = group(2.55, 0, 1.8, 0, { title: 'King Bed', desc: '2 × 2.2 m bed dressed in 600-thread-count Egyptian cotton, with a pillow menu.' }, 'bedroom');
  // headboard (channel tufted)
  for (let i = 0; i < 9; i++) {
    rbox(bed, 0.12, 1.25, 0.37, 0.05, M.sand, -1.22, 0.92, -1.48 + i * 0.37, 3);
  }
  rbox(bed, 2.3, 0.22, 2.12, 0.03, M.walnut, 0, 0.16, 0);
  rbox(bed, 2.2, 0.12, 2.0, 0.02, M.black, 0, 0.04, 0).scale.set(0.95, 1, 0.95);
  rbox(bed, 2.14, 0.24, 1.98, 0.08, M.linen, 0.02, 0.38, 0, 4);
  // duvet with drapes
  rbox(bed, 1.62, 0.08, 2.08, 0.04, M.linen, 0.3, 0.53, 0, 4);
  rbox(bed, 1.62, 0.28, 0.04, 0.02, M.linen, 0.3, 0.4, 1.03);
  rbox(bed, 1.62, 0.28, 0.04, 0.02, M.linen, 0.3, 0.4, -1.03);
  rbox(bed, 0.04, 0.28, 2.08, 0.02, M.linen, 1.1, 0.4, 0);
  rbox(bed, 0.36, 0.12, 2.06, 0.05, M.linen, -0.45, 0.58, 0, 4);
  // throw
  rbox(bed, 0.55, 0.035, 2.12, 0.015, M.terracotta, 0.78, 0.585, 0);
  rbox(bed, 0.55, 0.22, 0.03, 0.012, M.terracotta, 0.78, 0.47, 1.07);
  rbox(bed, 0.55, 0.22, 0.03, 0.012, M.terracotta, 0.78, 0.47, -1.07);
  // pillows
  [-0.45, 0.45].forEach((z) => {
    const p = rbox(bed, 0.2, 0.62, 0.86, 0.1, M.linen, -0.98, 0.8, z, 5); p.rotation.z = -0.25;
    const q = rbox(bed, 0.42, 0.18, 0.74, 0.09, M.linen, -0.72, 0.62, z, 5); q.rotation.z = -0.35;
  });
  const lum = rbox(bed, 0.16, 0.3, 0.7, 0.08, M.terracotta, -0.55, 0.66, 0, 5); lum.rotation.z = -0.3;
  shadowDecal(scene, 2.8, 2.6, 2.55, 1.8, 0.75);

  // nightstands & lamps
  const night = (z) => {
    const g = group(1.65, 0, z, 0, { title: 'Bedside Lamp', desc: 'Ceramic table lamp on a floating walnut nightstand with wireless charging.' }, 'bedroom');
    rbox(g, 0.5, 0.36, 0.46, 0.02, M.walnut, 0.05, 0.42, 0);
    box(g, 0.44, 0.005, 0.005, M.bronze, 0.05, 0.42, 0.232);
    const base = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.08, 0], [0.12, 0.08], [0.11, 0.2], [0.04, 0.3], [0.02, 0.34]].map(([a, b]) => new THREE.Vector2(a, b)), 24), M.ceramicMatte);
    add(g, base, 0.05, 0.6, 0);
    const shadeM = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.24, 32, 1, true), M.shade);
    add(g, shadeM, 0.05, 1.05, 0).castShadow = false;
    add(g, new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), M.bulb), 0.05, 1.0, 0);
    const L = new THREE.PointLight(0xffc98a, 2.4, 4.5, 2); L.position.set(1.7, 1.0, z); scene.add(L); lampLights.push(L);
    shadowDecal(scene, 0.8, 0.8, 1.7, z, 0.4);
  };
  night(0.35); night(3.25);

  // bench
  const bench = group(4.05, 0, 1.8, 0, { title: 'Leather Bench', desc: 'Saddle-leather bench at the foot of the bed.' }, 'bedroom');
  rbox(bench, 0.46, 0.12, 1.5, 0.05, M.leather, 0, 0.42, 0, 4);
  [[-0.18, -0.68], [0.18, -0.68], [-0.18, 0.68], [0.18, 0.68]].forEach(([lx, lz]) => cyl(bench, 0.015, 0.015, 0.36, M.bronze, lx, 0.18, lz, 8));
  shadowDecal(scene, 0.8, 1.9, 4.05, 1.8, 0.5);

  // reading corner
  const rc = group(6.0, 0, 3.75, -2.3, { title: 'Reading Corner', desc: 'A wingback in bouclé beside the glass — the best seat for sunrise.' }, 'bedroom');
  rbox(rc, 0.85, 0.42, 0.85, 0.08, M.boucle, 0, 0.21, 0, 4);
  rbox(rc, 0.75, 0.14, 0.7, 0.06, M.boucle, 0, 0.48, 0.06, 4);
  rbox(rc, 0.85, 0.75, 0.18, 0.08, M.boucle, 0, 0.75, -0.35, 4);
  rbox(rc, 0.14, 0.32, 0.8, 0.06, M.boucle, -0.38, 0.55, 0, 4);
  rbox(rc, 0.14, 0.32, 0.8, 0.06, M.boucle, 0.38, 0.55, 0, 4);
  shadowDecal(scene, 1.2, 1.2, 6.0, 3.75, 0.6);
  const fl = group(6.55, 0, 4.5, 0);
  cyl(fl, 0.15, 0.15, 0.03, M.black, 0, 0.015, 0, 24);
  cyl(fl, 0.01, 0.01, 1.5, M.black, 0, 0.76, 0, 6);
  add(fl, new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.3, 32, 1, true), M.shade), 0, 1.55, 0).castShadow = false;
  const flL = new THREE.PointLight(0xffc98a, 2.0, 4, 2); flL.position.set(6.55, 1.45, 4.5); scene.add(flL); lampLights.push(flL);

  // vanity on front wall
  const van = group(4.9, 0, ROOM.z1 - 0.3, 0, { title: 'Twin Vanity', desc: 'Floating walnut vanity with stone vessel basins and back-lit mirrors.' }, 'bath');
  rbox(van, 2.1, 0.32, 0.5, 0.02, M.walnut, 0, 0.7, 0);
  box(van, 2.14, 0.03, 0.54, M.marble, 0, 0.875, 0);
  [-0.5, 0.5].forEach((x) => {
    const basin = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.18, 0.06], [0.2, 0.13], [0.18, 0.13], [0.15, 0.07], [0, 0.05]].map(([a, b]) => new THREE.Vector2(a, b)), 32), M.ceramic);
    add(van, basin, x, 0.89, -0.02);
    const tap = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0.89, 0.2), new THREE.Vector3(x, 1.12, 0.2), new THREE.Vector3(x, 1.15, 0.08)]);
    add(van, new THREE.Mesh(new THREE.TubeGeometry(tap, 12, 0.012, 8), M.brass));
  });
  const mirrors = new THREE.Group(); frontWall.add(mirrors);
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xc3c9cc, metalness: 0.1, roughness: 0.22, envMapIntensity: 1.2 });
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.85, 0.65).multiplyScalar(2.5) });
  [-0.5, 0.5].forEach((x) => {
    const ring = new THREE.Mesh(new THREE.CircleGeometry(0.43, 48), ringMat); ring.position.set(4.9 + x, 1.6, ROOM.z1 - 0.02); ring.rotation.y = Math.PI; mirrors.add(ring);
    const mir = new THREE.Mesh(new THREE.CircleGeometry(0.4, 48), mirrorMat); mir.position.set(4.9 + x, 1.6, ROOM.z1 - 0.04); mir.rotation.y = Math.PI; mirrors.add(mir);
  });
  shadowDecal(scene, 2.4, 0.8, 4.9, ROOM.z1 - 0.35, 0.35);

  // ---------- BATH ----------
  const bath = group(5.3, 0, -3.55, 0, { title: 'Freestanding Stone Bath', desc: 'Soak above the bay, 140 m up. Bath menu and candlelight turndown included.' }, 'bath');
  box(bath, 3.0, 0.1, 2.0, M.marble, 0.2, 0.05, -0.05);
  const tubProfile = [[0, 0.02], [0.62, 0.02], [0.8, 0.12], [0.88, 0.4], [0.9, 0.58], [0.86, 0.6], [0.8, 0.56], [0.72, 0.24], [0.5, 0.14], [0, 0.12]].map(([a, b]) => new THREE.Vector2(a, b));
  const tub = add(bath, new THREE.Mesh(new THREE.LatheGeometry(tubProfile, 64), M.ceramic), 0, 0.1, 0);
  tub.scale.set(1.0, 1, 0.47);
  const waterSurf = new THREE.Mesh(new THREE.CircleGeometry(0.78, 48), M.water);
  waterSurf.rotation.x = -Math.PI / 2; waterSurf.scale.set(1, 0.46, 1); add(bath, waterSurf, 0, 0.55, 0).castShadow = false;
  const ftap = new THREE.CatmullRomCurve3([new THREE.Vector3(1.15, 0.1, 0), new THREE.Vector3(1.15, 0.95, 0), new THREE.Vector3(1.1, 1.05, 0), new THREE.Vector3(0.88, 1.02, 0)]);
  add(bath, new THREE.Mesh(new THREE.TubeGeometry(ftap, 24, 0.018, 8), M.brass));
  // stool w/ towels and candles
  const st = new THREE.Group(); st.position.set(-1.05, 0.1, 0.45); bath.add(st);
  box(st, 0.4, 0.04, 0.4, M.walnut, 0, 0.42, 0);
  [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]].forEach(([lx, lz]) => box(st, 0.04, 0.42, 0.04, M.walnut, lx, 0.21, lz));
  rbox(st, 0.32, 0.07, 0.24, 0.03, M.linen, 0, 0.475, 0, 3);
  rbox(st, 0.3, 0.07, 0.22, 0.03, M.linen, 0, 0.545, 0, 3);
  const candleMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.75, 0.4).multiplyScalar(5) });
  const candles = [];
  [[1.35, 0.6], [1.45, 0.75], [1.3, 0.85]].forEach(([cx, cz], i) => {
    cyl(bath, 0.04, 0.04, 0.08 + i * 0.03, M.ceramicMatte, cx, 0.14 + i * 0.015, cz, 16);
    const fl = add(bath, new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), candleMat), cx, 0.2 + i * 0.03, cz);
    fl.scale.y = 2; fl.castShadow = false; candles.push(fl);
  });
  const candleL = new THREE.PointLight(0xffa860, 0.8, 2.5, 2); candleL.position.set(5.3 + 1.4, 0.4, -3.55 + 0.7); scene.add(candleL);
  shadowDecal(scene, 2.2, 1.2, 5.3, -3.55, 0.7, 0.106);
  tree(6.55, -1.6, 0.7, false);

  // curtains (sheer linen bunches)
  const curtainMat = new THREE.MeshStandardMaterial({ color: 0xf0ebe2, roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
  const curtain = (x, z, ry, width) => {
    const geo = new THREE.PlaneGeometry(width, ROOM.soffit - 0.02, 48, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / width) * Math.PI * 14) * 0.06);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, curtainMat);
    m.position.set(x, (ROOM.soffit - 0.02) / 2, z); m.rotation.y = ry; m.castShadow = true;
    scene.add(m); return m;
  };
  curtain(-6.45, ROOM.z0 + 0.25, 0, 0.9);
  curtain(ROOM.x1 - 0.25, 4.35, -Math.PI / 2, 0.9);
  curtain(ROOM.x1 - 0.25, -0.15, -Math.PI / 2, 0.6);
  onProgress();

  // ---------- outside view (equirect panorama) ----------
  const panoDay = T.panorama(false); onProgress();
  const panoNight = T.panorama(true); onProgress();
  const panoU = { tDay: { value: panoDay }, tNight: { value: panoNight }, uMix: { value: 1 }, uI: { value: 1.6 }, uFade: { value: 0 }, uBg: { value: new THREE.Color('#0b0f19') } };
  const pano = new THREE.Mesh(
    new THREE.SphereGeometry(160, 64, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: panoU,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
      fragmentShader: `uniform sampler2D tDay, tNight; uniform float uMix, uI, uFade; uniform vec3 uBg; varying vec2 vUv;
        void main(){ vec3 c = mix(texture2D(tDay, vUv).rgb, texture2D(tNight, vUv).rgb, uMix) * uI; gl_FragColor = vec4(mix(c, uBg, uFade), 1.0); }`,
    })
  );
  pano.position.y = 1.6;
  pano.rotation.y = -0.9;
  pano.renderOrder = -1;
  scene.add(pano);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x8a6e55, 0.5);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe2c0, 3);
  sun.position.set(9, 7.5, -11);
  sun.target.position.set(0, 0, 0.5);
  scene.add(sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -10; sun.shadow.camera.right = 10; sun.shadow.camera.top = 9; sun.shadow.camera.bottom = -9;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  scene.add(sun);
  const cove1 = new THREE.RectAreaLight(0xffd9b0, 1.2, W - 2, D - 2);
  cove1.position.set(0, ROOM.h - 0.05, 0); cove1.lookAt(0, 0, 0); scene.add(cove1);
  const windowFill = new THREE.RectAreaLight(0xbcd2ff, 1.0, W, ROOM.h);
  windowFill.position.set(0, ROOM.h / 2, ROOM.z0 - 0.1); windowFill.lookAt(0, ROOM.h / 2, 5); scene.add(windowFill);
  const windowFill2 = new THREE.RectAreaLight(0xbcd2ff, 0.8, D, ROOM.h);
  windowFill2.position.set(ROOM.x1 + 0.1, ROOM.h / 2, 0); windowFill2.lookAt(-5, ROOM.h / 2, 0); scene.add(windowFill2);
  onProgress();

  // ---------- day / night ----------
  const L = THREE.MathUtils.lerp;
  function setNight(n) {
    panoU.uMix.value = n;
    panoU.uI.value = L(1.15, 1.25, n);
    sun.intensity = L(2.4, 0.0, n);
    sun.castShadow = n < 0.9;
    hemi.intensity = L(0.35, 0.05, n);
    cove1.intensity = L(0.12, 0.55, n);
    windowFill.intensity = L(0.9, 0.12, n); windowFill2.intensity = L(0.7, 0.1, n);
    windowFill.color.set(0xcfe0ff).lerp(new THREE.Color(0x7d95d6), n);
    lampLights.forEach((l) => (l.intensity = L(0.25, l.userData.base || (l.userData.base = l.intensity), n)));
    M.shade.emissiveIntensity = L(0.4, 1.6, n);
    globeMat.emissiveIntensity = L(0.4, 1.1, n);
    M.ceiling.emissiveIntensity = L(0.1, 0.38, n);
    M.cove.color.setRGB(1.0, 0.82, 0.62).multiplyScalar(L(1.2, 3.2, n));
    M.bulb.color.setRGB(1, 0.85, 0.6).multiplyScalar(L(1.5, 3.5, n));
    scene.userData.envIntensity = L(0.45, 0.16, n);
    scene.environmentIntensity = scene.userData.envIntensity;
  }
  lampLights.forEach((l) => (l.userData.base = l.intensity));

  // ---------- cutaway (dollhouse) ----------
  const cutObjs = { leftWall, frontWall, ceilGroup };
  function setCut(c) {
    const s = THREE.MathUtils.lerp(1, 0.035, c);
    leftWall.scale.y = s; frontWall.scale.y = s;
    art.visible = door.visible = barWall.visible = mirrors.visible = c < 0.5;
    ceilGroup.visible = c < 0.02;
    panoU.uFade.value = THREE.MathUtils.smoothstep(c, 0.0, 0.6);
    pano.visible = c < 0.999;
    curtainMat.opacity = 0.92 * (1 - c * 0.6);
  }

  let time = 0;
  function update(dt) {
    time += dt;
    flameMat.uniforms.uTime.value = time;
    fireLight.intensity = 1.8 + Math.sin(time * 13) * 0.25 + Math.sin(time * 7.3) * 0.25;
    candles.forEach((c, i) => (c.scale.y = 1.8 + Math.sin(time * 9 + i * 2) * 0.4));
    candleL.intensity = 0.7 + Math.sin(time * 11) * 0.1;
  }

  scene.traverse((o) => { if (o.isMesh && o.material === M.glass) { o.castShadow = false; o.receiveShadow = false; } });
  backGlass.renderOrder = 2; rightGlass.renderOrder = 2;

  return { scene, update, setNight, setCut, inspectables, cutObjs, pano };
}
