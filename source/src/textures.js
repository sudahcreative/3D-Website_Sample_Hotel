import * as THREE from 'three';

// ---------- noise helpers ----------
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeNoise(seed = 7) {
  const r = rng(seed);
  const P = new Uint8Array(512);
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  const V = new Float32Array(256).map(() => r());
  const fade = (t) => t * t * (3 - 2 * t);
  const n2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const X = xi & 255, Y = yi & 255;
    const a = V[P[P[X] + Y]], b = V[P[P[X + 1] + Y]];
    const c = V[P[P[X] + Y + 1]], d = V[P[P[X + 1] + Y + 1]];
    const u = fade(xf), v = fade(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, oct = 4) => {
    let s = 0, amp = 0.5, f = 1;
    for (let i = 0; i < oct; i++) { s += amp * n2(x * f, y * f); f *= 2; amp *= 0.5; }
    return s;
  };
  return { n2, fbm };
}

const N = makeNoise(11);

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function tex(c, { repeat = [1, 1], srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function hexToRgb(h) {
  const n = parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// ---------- light oak plank floor ----------
export function oakFloor() {
  const W = 1024, H = 1024;
  const c = canvas(W, H), ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  const rough = canvas(W, H), rctx = rough.getContext('2d');
  const rimg = rctx.createImageData(W, H);
  const r = rng(3);
  const plankH = 128; // 8 planks per tile
  const rows = H / plankH;
  const offsets = [], tints = [], joints = [];
  for (let i = 0; i < rows; i++) {
    offsets.push(r() * W);
    tints.push(0.88 + r() * 0.2);
    joints.push(r() * W);
  }
  const base = [196, 160, 118];
  for (let y = 0; y < H; y++) {
    const row = Math.floor(y / plankH);
    const yy = y % plankH;
    const t = tints[row];
    for (let x = 0; x < W; x++) {
      const xx = (x + offsets[row]) % W;
      const g = N.fbm(xx * 0.003, (y + row * 97) * 0.06, 3);
      const grain = Math.sin((y + row * 31) * 0.55 + g * 18) * 0.5 + 0.5;
      const fine = N.n2(xx * 0.5, y * 0.08);
      let k = t * (0.9 + grain * 0.1 - fine * 0.06 + (N.fbm(xx * 0.01, y * 0.02, 2) - 0.5) * 0.18);
      // seams
      if (yy < 2) k *= 0.55;
      const jx = (x - joints[row] + W) % (W / 2);
      if (jx < 2) k *= 0.6;
      const i = (y * W + x) * 4;
      img.data[i] = Math.min(255, base[0] * k);
      img.data[i + 1] = Math.min(255, base[1] * k);
      img.data[i + 2] = Math.min(255, base[2] * k);
      img.data[i + 3] = 255;
      const rv = 120 + grain * 40 + (yy < 2 ? 80 : 0);
      rimg.data[i] = rimg.data[i + 1] = rimg.data[i + 2] = rv; rimg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  rctx.putImageData(rimg, 0, 0);
  return { map: tex(c), roughnessMap: tex(rough, { srgb: false }) };
}

// ---------- walnut (vertical grain) ----------
export function walnut(seed = 5, base = [92, 60, 40]) {
  const W = 512, H = 1024;
  const c = canvas(W, H), ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const g = N.fbm(x * 0.01 + seed, y * 0.002, 4);
      const grain = Math.sin(x * 0.35 + g * 22) * 0.5 + 0.5;
      const fine = N.n2(x * 0.3, y * 0.6 + seed * 10);
      const k = 0.78 + grain * 0.3 - fine * 0.08 + (N.fbm(x * 0.004, y * 0.003 + seed, 2) - 0.5) * 0.3;
      const i = (y * W + x) * 4;
      img.data[i] = base[0] * k; img.data[i + 1] = base[1] * k; img.data[i + 2] = base[2] * k; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return tex(c);
}

// ---------- marble ----------
export function marble(seed = 2, tint = [238, 235, 230], vein = [120, 112, 105]) {
  const W = 1024, H = 1024;
  const c = canvas(W, H), ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const f = N.fbm(x * 0.004 + seed, y * 0.004, 5);
      const v = Math.abs(Math.sin((x * 0.6 + y) * 0.006 + f * 9));
      const vv = Math.abs(Math.sin((x - y * 0.4) * 0.011 + f * 14 + 3));
      let veinK = Math.max(0, 1 - v / 0.05) * 0.85 + Math.max(0, 1 - vv / 0.025) * 0.35;
      const cloud = (N.fbm(x * 0.01, y * 0.01 + seed, 3) - 0.5) * 0.12;
      const i = (y * W + x) * 4;
      for (let k = 0; k < 3; k++) {
        const b = tint[k] * (1 + cloud);
        img.data[i + k] = b + (vein[k] - b) * Math.min(1, veinK);
      }
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return tex(c);
}

// ---------- fabric (boucle / linen) ----------
export function fabric(hex = '#e8e2d8', seed = 1, scale = 1) {
  const W = 512, H = 512;
  const c = canvas(W, H), ctx = c.getContext('2d');
  const b = canvas(W, H), bctx = b.getContext('2d');
  const img = ctx.createImageData(W, H), bimg = bctx.createImageData(W, H);
  const base = hexToRgb(hex);
  const r = rng(seed);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const n = N.n2(x * 0.45 * scale + seed * 13, y * 0.45 * scale);
      const weave = (Math.sin(x * 1.6) * Math.sin(y * 1.6)) * 0.5 + 0.5;
      const speck = r() * 0.08;
      const k = 0.9 + n * 0.12 + weave * 0.03 - speck;
      const i = (y * W + x) * 4;
      img.data[i] = Math.min(255, base[0] * k);
      img.data[i + 1] = Math.min(255, base[1] * k);
      img.data[i + 2] = Math.min(255, base[2] * k);
      img.data[i + 3] = 255;
      const bv = (n * 0.7 + weave * 0.3) * 255;
      bimg.data[i] = bimg.data[i + 1] = bimg.data[i + 2] = bv; bimg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0); bctx.putImageData(bimg, 0, 0);
  return { map: tex(c), bump: tex(b, { srgb: false }) };
}

// ---------- plaster wall ----------
export function plaster(hex = '#e9e4dc') {
  const W = 512, H = 512;
  const c = canvas(W, H), ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  const base = hexToRgb(hex);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = 0.95 + (N.fbm(x * 0.012, y * 0.012, 4) - 0.5) * 0.1 + (N.n2(x * 0.3, y * 0.3) - 0.5) * 0.02;
    const i = (y * W + x) * 4;
    img.data[i] = base[0] * k; img.data[i + 1] = base[1] * k; img.data[i + 2] = base[2] * k; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return tex(c);
}

// ---------- rug ----------
export function rug(hex = '#cfc4b2', border = '#9c8b74') {
  const W = 1024, H = 1024;
  const c = canvas(W, H), ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  const base = hexToRgb(hex), bd = hexToRgb(border);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = N.n2(x * 0.7, y * 0.7) * 0.1 + (N.fbm(x * 0.008, y * 0.008, 3) - 0.5) * 0.12;
    const edge = Math.min(x, y, W - x, H - y);
    const inBorder = edge > 40 && edge < 56;
    const col = inBorder ? bd : base;
    const k = 0.94 + n;
    const i = (y * W + x) * 4;
    img.data[i] = col[0] * k; img.data[i + 1] = col[1] * k; img.data[i + 2] = col[2] * k; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// ---------- soft contact shadow ----------
export function contactShadow() {
  const S = 256;
  const c = canvas(S, S), ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(0,0,0,0.55)');
  g.addColorStop(0.5, 'rgba(0,0,0,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c);
  return t;
}

// ---------- abstract artwork ----------
export function artwork(seed = 4) {
  const W = 1024, H = 640;
  const c = canvas(W, H), ctx = c.getContext('2d');
  const r = rng(seed);
  ctx.fillStyle = '#e9e1d3'; ctx.fillRect(0, 0, W, H);
  const cols = ['#c9895b', '#2f3b4a', '#d8b98a', '#8a9a8f', '#b4553a', '#efe7da'];
  for (let i = 0; i < 7; i++) {
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    const cx = r() * W, cy = r() * H, rad = 80 + r() * 260;
    if (i % 2) ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    else ctx.ellipse(cx, cy, rad * 1.4, rad * 0.6, r() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#1e1e1e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(W * 0.1, H * 0.8); ctx.bezierCurveTo(W * 0.4, H * 0.1, W * 0.6, H * 0.95, W * 0.92, H * 0.25); ctx.stroke();
  // paper grain
  const img = ctx.getImageData(0, 0, W, H);
  for (let i = 0; i < img.data.length; i += 4) {
    const k = 0.94 + Math.random() * 0.06;
    img.data[i] *= k; img.data[i + 1] *= k; img.data[i + 2] *= k;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- ceiling with cove glow ----------
export function ceilingGlow() {
  const W = 512, H = 512;
  const c = canvas(W, H), ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  const img = ctx.getImageData(0, 0, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const e = Math.min(x, y, W - 1 - x, H - 1 - y) / (W * 0.5);
    const k = 0.25 + 0.75 * Math.exp(-e * 9);
    const i = (y * W + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = k * 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  return t;
}

// ---------- water normals ----------
export function waterNormals() {
  const S = 512;
  const c = canvas(S, S), ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  const h = new Float32Array(S * S);
  const period = 8;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    // tileable noise via torus mapping
    const a = (x / S) * Math.PI * 2, b = (y / S) * Math.PI * 2;
    h[y * S + x] = N.fbm(Math.cos(a) * period + 50, Math.sin(a) * period + Math.cos(b) * period * 0.5 + Math.sin(b) * 3, 5);
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const l = h[y * S + ((x - 1 + S) % S)], r = h[y * S + ((x + 1) % S)];
    const u = h[((y - 1 + S) % S) * S + x], d = h[((y + 1) % S) * S + x];
    const nx = (l - r) * 6, ny = (u - d) * 6, nz = 1;
    const len = Math.hypot(nx, ny, nz);
    const i = (y * S + x) * 4;
    img.data[i] = (nx / len * 0.5 + 0.5) * 255;
    img.data[i + 1] = (ny / len * 0.5 + 0.5) * 255;
    img.data[i + 2] = (nz / len * 0.5 + 0.5) * 255;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ---------- tower facade ----------
// returns {map, emissive} canvases-textures. floors rows x bays columns
export function facade(floors, bays, seed, forceLit = null, k = 1) {
  const cw = 40, ch = 56;
  const W = bays * cw, H = floors * ch;
  const c = canvas(W * k, H * k), ctx = c.getContext('2d');
  const e = canvas(W * k, H * k), ectx = e.getContext('2d');
  ctx.scale(k, k); ectx.scale(k, k);
  const r = rng(seed);
  ctx.fillStyle = '#cfc3ae'; ctx.fillRect(0, 0, W, H);
  ectx.fillStyle = '#000'; ectx.fillRect(0, 0, W, H);
  for (let f = 0; f < floors; f++) {
    for (let b = 0; b < bays; b++) {
      const x = b * cw + 7, y = (floors - 1 - f) * ch + 8, w = cw - 14, h = ch - 18;
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, '#2b3d63'); g.addColorStop(1, '#101a30');
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      // mullion
      ctx.fillStyle = '#5a5a5a'; ctx.fillRect(x + w / 2 - 1, y, 2, h);
      let lit = r() < 0.5;
      const forced = forceLit && forceLit.some(([ff, bb]) => ff === f && bb === b);
      if (forced) lit = true;
      if (lit) {
        const warm = r();
        const col = forced ? '#ffd7a0' : warm < 0.75 ? `hsl(${32 + r() * 10},${70 + r() * 20}%,${55 + r() * 18}%)` : `hsl(210,30%,${70 + r() * 15}%)`;
        const lv = 0.35 + r() * 0.65;
        ectx.globalAlpha = forced ? 1 : lv;
        ectx.fillStyle = col;
        // sometimes half curtains
        const cut = !forced && r() < 0.3 ? h * (0.3 + r() * 0.4) : 0;
        ectx.fillRect(x, y + cut, w, h - cut);
        ectx.globalAlpha = 1;
        ctx.fillStyle = col; ctx.globalAlpha = 0.5; ctx.fillRect(x, y + cut, w, h - cut); ctx.globalAlpha = 1;
      }
    }
    // spandrel line
    ctx.fillStyle = '#a69a86'; ctx.fillRect(0, (floors - 1 - f) * ch + ch - 6, W, 3);
  }
  const map = tex(c, { aniso: 8 });
  const em = tex(e, { aniso: 8 });
  map.wrapS = map.wrapT = em.wrapS = em.wrapT = THREE.ClampToEdgeWrapping;
  return { map, emissive: em, cw, ch };
}

// ---------- window panorama (equirect) ----------
export function panorama(night) {
  const W = 4096, H = 2048;
  const c = canvas(W, H), ctx = c.getContext('2d');
  const r = rng(night ? 21 : 21);
  const hz = H * 0.515; // horizon (slightly below eye level)

  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, hz);
  if (night) {
    sky.addColorStop(0, '#071430');
    sky.addColorStop(0.45, '#14306a');
    sky.addColorStop(0.78, '#3a5aa0');
    sky.addColorStop(0.92, '#9a86b4');
    sky.addColorStop(1, '#f0a98c');
  } else {
    sky.addColorStop(0, '#3f7fd0');
    sky.addColorStop(0.5, '#73a8e6');
    sky.addColorStop(0.85, '#b9d6f2');
    sky.addColorStop(1, '#e8f0f6');
  }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hz);

  // clouds
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = hz * (0.45 + r() * 0.5), w = 200 + r() * 600, h = 10 + r() * 28;
    const g = ctx.createRadialGradient(x, y, 0, x, y, w / 2);
    if (night) { g.addColorStop(0, 'rgba(240,170,170,0.18)'); g.addColorStop(1, 'rgba(240,170,170,0)'); }
    else { g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
    ctx.save(); ctx.translate(x, y); ctx.scale(1, h / w * 2); ctx.translate(-x, -y);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, w / 2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  if (night) {
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = `rgba(255,255,255,${r() * 0.6})`;
      ctx.fillRect(r() * W, r() * hz * 0.6, 1.5, 1.5);
    }
  }

  // sea
  const sea = ctx.createLinearGradient(0, hz, 0, H);
  if (night) { sea.addColorStop(0, '#5a6fa8'); sea.addColorStop(0.04, '#1d3466'); sea.addColorStop(0.4, '#0b1a3a'); sea.addColorStop(1, '#050b1c'); }
  else { sea.addColorStop(0, '#b7cfe0'); sea.addColorStop(0.05, '#5f93bf'); sea.addColorStop(0.4, '#2f6a9b'); sea.addColorStop(1, '#1d4a73'); }
  ctx.fillStyle = sea; ctx.fillRect(0, hz, W, H - hz);
  // sea texture lines
  for (let i = 0; i < 4000; i++) {
    const y = hz + Math.pow(r(), 1.6) * (H - hz) * 0.9;
    const d = (y - hz) / (H - hz);
    ctx.fillStyle = night ? `rgba(120,150,220,${0.05 + r() * 0.08})` : `rgba(255,255,255,${0.04 + r() * 0.08})`;
    ctx.fillRect(r() * W, y, 6 + d * 80 * r(), 1 + d * 3);
  }

  // skyline helper
  const skyline = (x0, x1, baseY, minH, maxH, density, far) => {
    let x = x0;
    while (x < x1) {
      const w = (6 + r() * 26) * (far ? 0.6 : 1.4);
      const h = minH + Math.pow(r(), 2.2) * (maxH - minH);
      const top = baseY - h;
      if (night) ctx.fillStyle = far ? '#1a2546' : '#141c36';
      else ctx.fillStyle = far ? `rgb(${168 + r() * 20},${182 + r() * 16},${198 + r() * 10})` : `rgb(${150 + r() * 50},${158 + r() * 45},${170 + r() * 40})`;
      ctx.fillRect(x, top, w, h);
      if (!night && !far) { ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x, top, w * 0.35, h); }
      // windows
      if (night) {
        const step = far ? 3 : 4;
        for (let yy = top + 2; yy < baseY - 1; yy += step) for (let xx = x + 1; xx < x + w - 1; xx += step) {
          if (r() < density) {
            ctx.fillStyle = r() < 0.8 ? `rgba(255,${200 + r() * 40},${130 + r() * 50},${0.5 + r() * 0.5})` : 'rgba(200,225,255,0.8)';
            ctx.fillRect(xx, yy, 1.4, 1.4);
          }
        }
        if (r() < 0.08) { ctx.fillStyle = '#ff4a3a'; ctx.fillRect(x + w / 2, top - 2, 2, 2); }
      } else if (!far) {
        ctx.fillStyle = 'rgba(60,80,110,0.25)';
        for (let yy = top + 3; yy < baseY - 2; yy += 5) ctx.fillRect(x + 1, yy, w - 2, 1);
      }
      x += w + r() * (far ? 2 : 6);
    }
  };
  // far skyline all around
  skyline(0, W, hz + 1, 3, 26, 0.35, true);
  // denser downtown clusters
  skyline(W * 0.12, W * 0.3, hz + 2, 10, 70, 0.4, false);
  skyline(W * 0.62, W * 0.78, hz + 2, 8, 55, 0.4, false);
  skyline(W * 0.88, W * 0.98, hz + 2, 6, 40, 0.4, false);

  // shoreline light strips
  if (night) {
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = `rgba(255,${190 + r() * 50},${120 + r() * 60},${0.4 + r() * 0.6})`;
      ctx.fillRect(r() * W, hz + 1 + r() * 4, 1.5, 1.2);
    }
    // reflections
    for (let i = 0; i < 900; i++) {
      const x = W * (r() < 0.6 ? 0.12 + r() * 0.18 : 0.62 + r() * 0.16);
      ctx.fillStyle = `rgba(255,200,140,${0.05 + r() * 0.12})`;
      ctx.fillRect(x, hz + 4 + r() * 40, 1 + r() * 2, 2 + r() * 14);
    }
  }

  // suspension bridge
  const bridge = (x0, x1) => {
    const deckY = hz - 6;
    const col = night ? '#0e1630' : '#6c7f96';
    ctx.strokeStyle = col; ctx.fillStyle = col;
    ctx.fillRect(x0, deckY, x1 - x0, 3);
    const p1 = x0 + (x1 - x0) * 0.25, p2 = x0 + (x1 - x0) * 0.75, ph = 70;
    ctx.fillRect(p1 - 3, deckY - ph, 6, ph + 8); ctx.fillRect(p2 - 3, deckY - ph, 6, ph + 8);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0, deckY - 4);
    ctx.quadraticCurveTo((x0 + p1) / 2, deckY - 20, p1, deckY - ph);
    ctx.quadraticCurveTo((p1 + p2) / 2, deckY + 40, p2, deckY - ph);
    ctx.quadraticCurveTo((p2 + x1) / 2, deckY - 20, x1, deckY - 4);
    ctx.stroke();
    ctx.lineWidth = 0.6;
    for (let x = x0; x < x1; x += 7) {
      let t, y;
      if (x < p1) { t = (x - x0) / (p1 - x0); y = deckY - 4 - (ph - 4) * t * t; }
      else if (x < p2) { t = (x - p1) / (p2 - p1); y = deckY - ph + (4 * (ph + 30) * t * (1 - t)) * 0.5; }
      else { t = (x1 - x) / (x1 - p2); y = deckY - 4 - (ph - 4) * t * t; }
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, deckY); ctx.stroke();
    }
    if (night) {
      for (let x = x0; x < x1; x += 9) { ctx.fillStyle = 'rgba(255,220,160,0.95)'; ctx.fillRect(x, deckY - 1, 2, 2); }
      ctx.fillStyle = '#ff5040'; ctx.fillRect(p1 - 1, deckY - ph - 3, 3, 3); ctx.fillRect(p2 - 1, deckY - ph - 3, 3, 3);
    }
  };
  bridge(W * 0.36, W * 0.56);
  bridge(W * 0.80, W * 0.87);

  // sun / glow near horizon
  const sx = W * 0.47, sy = hz - 40;
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, night ? 500 : 700);
  if (night) { sg.addColorStop(0, 'rgba(255,170,140,0.35)'); sg.addColorStop(1, 'rgba(255,170,140,0)'); }
  else { sg.addColorStop(0, 'rgba(255,250,235,0.6)'); sg.addColorStop(1, 'rgba(255,250,235,0)'); }
  ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
