export default {
  async fetch(request, env, ctx) {
    const html = `
      <!DOCTYPE html>
      <html lang="zh-CN">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Nemu 的宇宙</title>
          <style>
              body, html {
                  margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden;
                  background-color: #000; color: white; font-family: 'Segoe UI', sans-serif;
              }
              canvas { display: block; position: relative; z-index: 1; }
              #tooltip {
                  position: absolute; background: rgba(0, 0, 0, 0.8);
                  color: #fff; padding: 8px 15px; border-radius: 20px;
                  font-size: 15px; font-weight: bold; letter-spacing: 1px;
                  pointer-events: none; opacity: 0; transition: opacity 0.3s, transform 0.3s;
                  border: 1px solid rgba(255,255,255,0.2); box-shadow: 0 0 15px rgba(255,255,255,0.1);
                  z-index: 10; transform: translateY(-10px);
              }
          </style>
          <script type="importmap">
            {
              "imports": {
                "three": "https://unpkg.com/three@0.160.0/build/three.module.js",
                "three/addons/": "https://unpkg.com/three@0.160.0/examples/jsm/"
              }
            }
          </script>
      </head>
      <body>
          
          <div id="tooltip">星球名字</div>
          
          <script type="module">
              import * as THREE from 'three';
              import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

              const scene = new THREE.Scene();
              const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
              camera.position.set(0, 5, 25);

              const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
              renderer.setSize(window.innerWidth, window.innerHeight);
              renderer.toneMapping = THREE.ACESFilmicToneMapping; // 让颜色更真实
              document.body.appendChild(renderer.domElement);

              const controls = new OrbitControls(camera, renderer.domElement);
              controls.enableDamping = true;
              controls.dampingFactor = 0.05;
              controls.autoRotate = true; 
              controls.autoRotateSpeed = 0.3;
              controls.enableZoom = false; // 禁用滚轮缩放，避免页面滚动问题
              controls.minDistance = 10;
              controls.maxDistance = 40;

              // --- 添加宇宙星尘（银河） ---
              const starGeometry = new THREE.BufferGeometry();
              const starCount = 3000;
              const posArray = new Float32Array(starCount * 3);
              for(let i = 0; i < starCount * 3; i++) {
                  posArray[i] = (Math.random() - 0.5) * 100;
              }
              starGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
              const starMaterial = new THREE.PointsMaterial({
                  size: 0.15, color: 0xffffff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending
              });
              const starMesh = new THREE.Points(starGeometry, starMaterial);
              scene.add(starMesh);

              // --- 光照 ---
              const ambientLight = new THREE.AmbientLight(0xffffff, 0.4); // 环境光
              scene.add(ambientLight);
              const pointLight = new THREE.PointLight(0xffaa00, 300, 100); // 太阳发出的光
              pointLight.position.set(0, 0, 0);
              scene.add(pointLight);

              // --- NASA-Punk 程序化纹理：3D 值噪声 + fBm（无缝、无外部贴图） ---
              function smoothstep(t) { return t * t * (3 - 2 * t); }
              function hash3(x, y, z) {
                  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
                  return n - Math.floor(n);
              }
              function noise3D(x, y, z) {
                  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
                  const xf = x - xi, yf = y - yi, zf = z - zi;
                  const u = smoothstep(xf), v = smoothstep(yf), w = smoothstep(zf);
                  const c000 = hash3(xi, yi, zi),     c100 = hash3(xi + 1, yi, zi);
                  const c010 = hash3(xi, yi + 1, zi), c110 = hash3(xi + 1, yi + 1, zi);
                  const c001 = hash3(xi, yi, zi + 1), c101 = hash3(xi + 1, yi, zi + 1);
                  const c011 = hash3(xi, yi + 1, zi + 1), c111 = hash3(xi + 1, yi + 1, zi + 1);
                  const x00 = c000 + (c100 - c000) * u;
                  const x10 = c010 + (c110 - c010) * u;
                  const x01 = c001 + (c101 - c001) * u;
                  const x11 = c011 + (c111 - c011) * u;
                  const y0 = x00 + (x10 - x00) * v;
                  const y1 = x01 + (x11 - x01) * v;
                  return y0 + (y1 - y0) * w;
              }
              function fbm3(x, y, z, octaves = 5) {
                  let value = 0, amp = 0.5, freq = 1, total = 0;
                  for (let i = 0; i < octaves; i++) {
                      value += amp * noise3D(x * freq, y * freq, z * freq);
                      total += amp;
                      amp *= 0.5; freq *= 2.0;
                  }
                  return value / total;
              }
              function hexToRgb(hex) {
                  const m = hex.replace('#', '');
                  const n = parseInt(m.length === 3 ? m.split('').map(c => c + c).join('') : m, 16);
                  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
              }
              // --- 在球面上采样 3D 噪声，生成无缝星球表面 ---
              function createTexture(baseColor, isSun = false) {
                  const canvas = document.createElement('canvas');
                  const W = 512, H = 256;
                  canvas.width = W; canvas.height = H;
                  const ctx = canvas.getContext('2d');
                  const img = ctx.createImageData(W, H);
                  const px = img.data;
                  const base = hexToRgb(baseColor);
                  const freq = 2.2;
                  for (let y = 0; y < H; y++) {
                      const phi = (y / (H - 1)) * Math.PI;
                      const sinPhi = Math.sin(phi), cosPhi = Math.cos(phi);
                      for (let x = 0; x < W; x++) {
                          const theta = (x / (W - 1)) * Math.PI * 2;
                          const nx = sinPhi * Math.cos(theta);
                          const ny = cosPhi;
                          const nz = sinPhi * Math.sin(theta);
                          let n = fbm3(nx * freq, ny * freq, nz * freq, 5);
                          n = Math.max(0, Math.min(1, n));
                          n = (n - 0.5) * 1.6 + 0.5; // 增强对比
                          n = Math.max(0, Math.min(1, n));
                          const t = isSun ? (0.55 + 0.65 * n) : (0.15 + 0.85 * n);
                          const pole = 1.0 - 0.22 * Math.abs(Math.cos(phi)); // 两极略暗
                          const i = (y * W + x) * 4;
                          px[i]     = base.r * t * pole;
                          px[i + 1] = base.g * t * pole;
                          px[i + 2] = base.b * t * pole;
                          px[i + 3] = 255;
                      }
                  }
                  ctx.putImageData(img, 0, 0);
                  const tex = new THREE.CanvasTexture(canvas);
                  tex.colorSpace = THREE.SRGBColorSpace;
                  return tex;
              }
              // --- 大气层：菲涅尔边缘辉光 ---
              function createAtmosphere(size, colorHex) {
                  const geo = new THREE.SphereGeometry(size * 1.18, 64, 64);
                  const glow = new THREE.Color(colorHex).lerp(new THREE.Color(0xffffff), 0.3);
                  const mat = new THREE.ShaderMaterial({
                      vertexShader: 'varying vec3 vNormal; void main() { vNormal = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
                      fragmentShader: 'varying vec3 vNormal; uniform vec3 uColor; void main() { float intensity = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0); gl_FragColor = vec4(uColor, 1.0) * intensity; }',
                      uniforms: { uColor: { value: glow } },
                      blending: THREE.AdditiveBlending,
                      side: THREE.BackSide,
                      transparent: true,
                      depthWrite: false
                  });
                  return new THREE.Mesh(geo, mat);
              }

              // --- NASA-Punk 粒子条带星球（参考 jupiter.html 的点云实现） ---
              function createBandedPlanet(baseHex, size, seed) {
                  const group = new THREE.Group();

                  // 命中球：透明，仅用于射线检测（悬停/点击）
                  const hit = new THREE.Mesh(
                      new THREE.SphereGeometry(size * 1.1, 16, 16),
                      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
                  );
                  group.add(hit);

                  // 由主题色推导条带配色：亮带 / 基底 / 暗带 / 深暗带 / 极地
                  const base = new THREE.Color(baseHex);
                  const colZoneLight = base.clone().lerp(new THREE.Color('#ffffff'), 0.55);
                  const colZoneDark  = base.clone();
                  const colBeltBase  = base.clone().multiplyScalar(0.72);
                  const colBeltDeep  = base.clone().multiplyScalar(0.4);
                  const colPolar     = new THREE.Color('#787878');

                  // 每个星球用 seed 产生一点不同的噪声偏移
                  let h = 0;
                  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
                  const ox = (h % 100) * 0.137;
                  const oy = ((h >> 3) % 100) * 0.137;
                  const oz = ((h >> 6) % 100) * 0.137;

                  // Layer 1：表面对流层粒子
                  const surfCount = 6000;
                  const surfPos = [], surfCol = [];
                  for (let i = 0; i < surfCount; i++) {
                      const r = size * (0.99 + Math.random() * 0.02);
                      const theta = Math.random() * Math.PI * 2;
                      const phi = Math.acos(2 * Math.random() - 1);
                      const x = r * Math.sin(phi) * Math.cos(theta);
                      const y = r * Math.sin(phi) * Math.sin(theta);
                      const z = r * Math.cos(phi);
                      surfPos.push(x, y, z);

                      const lat = y / size;
                      const latNL = Math.sign(lat) * Math.pow(Math.abs(lat), 1.4);
                      const noiseBase = noise3D(x * 1.5 + ox, y * 0.4 + oy, z * 1.5 + oz) * 2 - 1;
                      const signal = Math.sin(latNL * 12.0 + noiseBase * 1.2);
                      const dist = Math.abs(lat);
                      const c = new THREE.Color();

                      if (dist > 0.85) {
                          c.copy(colZoneDark).lerp(colPolar, (dist - 0.85) * 4.0);
                          c.multiplyScalar(0.9 + Math.random() * 0.2);
                      } else if (signal > 0.1) {
                          const brightness = (dist < 0.15) ? 1.0 : signal;
                          c.copy(colZoneDark).lerp(colZoneLight, brightness * 0.8);
                          if (noiseBase > 0.6) c.lerp(colBeltBase, 0.15);
                      } else {
                          const depth = Math.abs(signal);
                          if (dist > 0.15 && dist < 0.45) {
                              c.copy(colBeltBase).lerp(colBeltDeep, depth * 0.8 + 0.2);
                          } else {
                              c.copy(colBeltBase).lerp(colBeltDeep, depth * 0.5);
                          }
                      }

                      const depthFactor = (r - size * 0.99) / (size * 0.02);
                      c.multiplyScalar(0.8 + depthFactor * 0.4);
                      surfCol.push(c.r, c.g, c.b);
                  }
                  const surfGeo = new THREE.BufferGeometry();
                  surfGeo.setAttribute('position', new THREE.Float32BufferAttribute(surfPos, 3));
                  surfGeo.setAttribute('color', new THREE.Float32BufferAttribute(surfCol, 3));
                  group.add(new THREE.Points(surfGeo, new THREE.PointsMaterial({
                      size: size * 0.08,
                      vertexColors: true,
                      transparent: true,
                      opacity: 0.95,
                      sizeAttenuation: true
                  })));

                  // Layer 2：平流层薄雾（加法混合）
                  const hazeCount = 3000;
                  const hazePos = [], hazeCol = [];
                  const colHaze = new THREE.Color('#ffffff');
                  const colGold = base.clone().lerp(new THREE.Color('#ffffff'), 0.4);
                  for (let i = 0; i < hazeCount; i++) {
                      const r = size * (1.02 + Math.random() * 0.04);
                      const theta = Math.random() * Math.PI * 2;
                      const phi = Math.acos(2 * Math.random() - 1);
                      hazePos.push(
                          r * Math.sin(phi) * Math.cos(theta),
                          r * Math.sin(phi) * Math.sin(theta),
                          r * Math.cos(phi)
                      );
                      const hc = new THREE.Color().copy(colHaze).lerp(colGold, 0.3);
                      hazeCol.push(hc.r, hc.g, hc.b);
                  }
                  const hazeGeo = new THREE.BufferGeometry();
                  hazeGeo.setAttribute('position', new THREE.Float32BufferAttribute(hazePos, 3));
                  hazeGeo.setAttribute('color', new THREE.Float32BufferAttribute(hazeCol, 3));
                  group.add(new THREE.Points(hazeGeo, new THREE.PointsMaterial({
                      size: size * 0.12,
                      vertexColors: true,
                      transparent: true,
                      opacity: 0.25,
                      sizeAttenuation: true,
                      blending: THREE.AdditiveBlending,
                      depthWrite: false
                  })));

                  // Layer 3：极淡坐标线框
                  const wireGeo = new THREE.WireframeGeometry(new THREE.SphereGeometry(size * 1.02, 20, 10));
                  group.add(new THREE.LineSegments(wireGeo, new THREE.LineBasicMaterial({
                      color: '#c29b61',
                      transparent: true,
                      opacity: 0.05
                  })));

                  return { group, hit };
              }

              // === CrystalizedBall：等离子水晶球（参考 react-bits CrystalizedBall / OGL 实现） ===
              function crRandom(seed) {
                  let s = seed >>> 0;
                  return function () {
                      s = (s + 0x6D2B79F5) >>> 0;
                      let t = s;
                      t = Math.imul(t ^ (t >>> 15), t | 1);
                      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
                      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
                  };
              }

              function crystalPalette(hex) {
                  const c = new THREE.Color(hex);
                  const W = new THREE.Color('#ffffff');
                  const B = new THREE.Color('#000000');
                  return {
                      rim: c.clone(),
                      rimHot: c.clone().lerp(W, 0.72),
                      rimMid: c.clone().lerp(B, 0.15),
                      rimDeep: c.clone().lerp(B, 0.45),
                      spark: c.clone().lerp(W, 0.45),
                      sparkGlow: c.clone().lerp(B, 0.15),
                      haze: c.clone().lerp(B, 0.6),
                      edge: c.clone().lerp(B, 0.3),
                      tones: [
                          c.clone().lerp(B, 0.06),
                          c.clone().lerp(W, 0.18),
                          c.clone().lerp(B, 0.12),
                          c.clone().lerp(W, 0.4),
                          c.clone().lerp(W, 0.7)
                      ]
                  };
              }

              function crystalStrands() {
                  const rand = crRandom(99);
                  const bands = [[6, 12, 0.6, 1.6], [18, 34, 1.5, 3.5], [40, 70, 3, 7], [80, 130, 6, 12]];
                  const harmonics = [], rates = [], phases = [], fh = [], fr = [], fp = [];
                  for (let s = 0; s < 8; s++) {
                      bands.forEach(([lo, hi, sl, fa]) => {
                          harmonics.push(Math.round(lo + rand() * (hi - lo)));
                          rates.push((sl + rand() * (fa - sl)) * (rand() < 0.5 ? -1 : 1));
                          phases.push(rand() * Math.PI * 2);
                      });
                      for (let j = 0; j < 3; j++) {
                          fh.push(4 + Math.floor(rand() * 6));
                          fr.push((0.4 + rand() * 0.8) * (rand() < 0.5 ? -1 : 1));
                          fp.push(rand() * Math.PI * 2);
                      }
                      const lead = s === 0;
                      fh.push(lead ? 0.75 : 0.95 + rand() * 0.3);
                      fr.push(lead ? 1.15 : 0.8 + rand() * 0.2);
                      fp.push(lead ? 1 : 0.7 + rand() * 0.25);
                  }
                  return { harmonics, rates, phases, fh, fr, fp };
              }

              function crystalDust(count) {
                  const rand = crRandom(1337);
                  const pos = new Float32Array(count * 3);
                  const seed = new Float32Array(count * 4);
                  const tone = new Float32Array(count);
                  let k = 0, guard = 0;
                  while (k < count && guard < count * 80) {
                      guard++;
                      let x, y, t;
                      if (rand() < 0.28) {
                          const a = rand() * Math.PI * 2;
                          const rad = 0.87 + Math.sqrt(rand()) * 0.105;
                          x = Math.cos(a) * rad;
                          y = Math.sin(a) * rad;
                          const q = rand();
                          t = q < 0.5 ? 3 : (q < 0.8 ? 2 : 1);
                      } else {
                          x = rand() * 2 - 1;
                          y = rand() * 2 - 1;
                          if (Math.hypot(x, y) > 0.975) continue;
                          const q = rand();
                          t = q < 0.32 ? 0 : (q < 0.52 ? 1 : (q < 0.8 ? 2 : 3));
                      }
                      const chord = Math.sqrt(Math.max(0, 0.95 - x * x - y * y));
                      pos[k * 3] = x;
                      pos[k * 3 + 1] = y;
                      pos[k * 3 + 2] = (rand() * 2 - 1) * chord;
                      tone[k] = t;
                      seed[k * 4] = 0.16 + rand() * 0.26;
                      seed[k * 4 + 1] = rand();
                      seed[k * 4 + 2] = 2.5 + rand() * 3.5;
                      seed[k * 4 + 3] = 0.7 + rand() * 0.7;
                      k++;
                  }
                  return { pos: pos.subarray(0, k * 3), seed: seed.subarray(0, k * 4), tone: tone.subarray(0, k), count: k };
              }

              const CR_RIM_VERT = [
                  'varying vec2 vUv;',
                  'void main() {',
                  '  vUv = uv;',
                  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
                  '}'
              ].join('\n');

              const CR_RIM_FRAG = [
                  'precision highp float;',
                  'varying vec2 vUv;',
                  'uniform float uMargin;',
                  'uniform float uTime;',
                  'uniform float uStrands;',
                  'uniform float uCrackle;',
                  'uniform float uFlares;',
                  'uniform float uGlow;',
                  'uniform float uHaze;',
                  'uniform float uFill;',
                  'uniform vec3 uRim;',
                  'uniform vec3 uRimHot;',
                  'uniform vec3 uRimMid;',
                  'uniform vec3 uRimDeep;',
                  'uniform vec3 uSpark;',
                  'uniform vec3 uSparkGlow;',
                  'uniform vec3 uHazeColor;',
                  'uniform vec3 uEdgeColor;',
                  'uniform vec4 uHarmonics[8];',
                  'uniform vec4 uRates[8];',
                  'uniform vec4 uPhases[8];',
                  'uniform vec4 uFlareHarmonics[8];',
                  'uniform vec4 uFlareRates[8];',
                  'uniform vec4 uFlarePhases[8];',
                  'uniform vec4 uArcs[4];',
                  'float bell(float d, float w) { float x = d / w; return exp(-x * x); }',
                  'void main() {',
                  '  vec2 q = (vUv - 0.5) * 2.0 * uMargin;',
                  '  float r = length(q);',
                  '  float R = 1.0;',
                  '  float theta = atan(q.y, q.x);',
                  '  float lift = q.y / max(r, 1e-3);',
                  '  float topDim = 1.0 - 0.35 * pow(max(lift, 0.0), 1.5);',
                  '  vec3 col = vec3(0.0);',
                  '  if (r < R) {',
                  '    vec2 qq = q / R;',
                  '    float chord = sqrt(max(1.0 - dot(qq, qq), 0.0));',
                  '    float t = length(qq - vec2(0.0, mix(-1.0, -0.66, uFill))) / mix(0.8, 1.35, uFill);',
                  '    float pool = t < 0.6 ? mix(0.5, 0.22, t / 0.6) : mix(0.22, 0.0, clamp((t - 0.6) / 0.4, 0.0, 1.0));',
                  '    col += uHazeColor * (pool * (0.55 + 0.45 * chord)) * uHaze;',
                  '    float e = length(qq - vec2(0.0, 0.2)) / 1.2;',
                  '    col += uEdgeColor * (0.5 * pow(smoothstep(0.62, 1.0, e), 1.4)) * (0.5 + 0.5 * uHaze);',
                  '  }',
                  '  float dr = r - R;',
                  '  float halo = 1.0 - smoothstep(R * 0.05, R * 0.105, abs(dr - R * 0.0213));',
                  '  col += uRimDeep * (0.18 * halo * topDim) * uGlow;',
                  '  col += uRim * (0.12 * bell(dr + R * 0.0383, R * 0.032)) * uGlow;',
                  '  col += uRim * (0.32 * bell(dr, max(R * 0.0117, 0.006)));',
                  '  float amp = R * 0.016 * (0.3 + 1.4 * uCrackle);',
                  '  float jitterAmp = R * 0.0048 * (0.3 + 1.4 * uCrackle);',
                  '  float flareAmp = R * 0.064 * (0.4 + 1.2 * uCrackle) * uFlares * 1.6;',
                  '  if (abs(dr) < amp * 2.0 + flareAmp + R * 0.3) {',
                  '    for (int k = 0; k < 8; k++) {',
                  '      if (float(k) >= uStrands) break;',
                  '      vec4 m = uHarmonics[k];',
                  '      vec4 lead = uRates[k] * uTime + uPhases[k];',
                  '      float wave = dot(vec4(0.35, 0.3, 0.22, 0.13), sin(m * theta + lead));',
                  '      float jit = (fract(sin(theta * 127.1 + uTime * 7.0 + float(k) * 13.7)) - 0.5) * jitterAmp;',
                  '      float rc = R + amp * wave + jit;',
                  '      float d = abs(r - rc);',
                  '      float swell = 0.8 + 0.4 * (0.5 + 0.5 * sin(3.0 * theta + uTime * 0.7));',
                  '      float width = 0.006 * swell;',
                  '      float core = exp(-d * d / (width * width));',
                  '      float sheath = exp(-d * d / (width * width * 3.0));',
                  '      col += uRimHot * 0.8 * core + uRim * 0.32 * sheath;',
                  '      vec3 fargs = uFlareHarmonics[k].xyz * theta + uFlareRates[k].xyz * uTime + uFlarePhases[k].xyz;',
                  '      float flare = max(0.0, (sin(fargs.x) + sin(fargs.y) + sin(fargs.z)) / 3.0);',
                  '      flare = (flare * flare) * flareAmp;',
                  '      float dw = abs(r - rc - flare);',
                  '      float dm = abs(r - rc - flare * 0.6);',
                  '      float dn = abs(r - rc - flare * 0.25);',
                  '      col += uRimDeep * (0.07 * bell(dw, R * 0.09) + 0.16 * bell(dw, R * 0.05));',
                  '      col += uRimMid * 0.28 * bell(dm, R * 0.027) + uRim * 0.38 * bell(dn, R * 0.013);',
                  '    }',
                  '  }',
                  '  for (int i = 0; i < 4; i++) {',
                  '    vec4 arc = uArcs[i];',
                  '    if (arc.w <= 0.002) continue;',
                  '    float mid = arc.x + arc.y * 0.5;',
                  '    vec2 center = R * 0.93 * vec2(cos(mid), sin(mid));',
                  '    if (distance(q, center) > R * (abs(arc.y) * 0.6 + 0.1) + 0.2) continue;',
                  '    float ar = R * 0.955;',
                  '    vec2 a0 = ar * vec2(cos(arc.x), sin(arc.x));',
                  '    vec2 a2 = ar * vec2(cos(arc.x + arc.y), sin(arc.x + arc.y));',
                  '    vec2 a1 = R * (0.955 - arc.z) * vec2(cos(mid), sin(mid));',
                  '    float dmin = 1e5;',
                  '    float along = 0.0;',
                  '    vec2 prev = a0;',
                  '    for (int s = 1; s <= 10; s++) {',
                  '      float u = float(s) / 10.0;',
                  '      vec2 b = mix(mix(a0, a1, u), mix(a1, a2, u), u);',
                  '      vec2 pa = q - prev;',
                  '      vec2 ba = b - prev;',
                  '      float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);',
                  '      float dist = length(pa - ba * h);',
                  '      if (dist < dmin) { dmin = dist; along = (float(s) - 1.0 + h) / 10.0; }',
                  '      prev = b;',
                  '    }',
                  '    float taper = sqrt(max(sin(3.14159265 * along), 0.0));',
                  '    float arcWidth = 0.006 * (0.55 + 0.6 * taper);',
                  '    float arcCore = exp(-dmin * dmin / (arcWidth * arcWidth));',
                  '    float arcGlow = exp(-dmin * dmin / (arcWidth * arcWidth * 12.0));',
                  '    col += (uSpark * 0.95 * arcCore + uSparkGlow * 0.4 * arcGlow) * arc.w * taper;',
                  '  }',
                  '  gl_FragColor = vec4(col, 1.0);',
                  '}'
              ].join('\n');

              const CR_DUST_VERT = [
                  'precision highp float;',
                  'attribute vec4 aSeed;',
                  'attribute vec3 aColor;',
                  'varying vec3 vColor;',
                  'uniform float uTime;',
                  'uniform float uTwinkle;',
                  'uniform float uDepth;',
                  'uniform float uPointScale;',
                  'uniform float uRadius;',
                  'uniform float uScale;',
                  'uniform vec3 uRimTone;',
                  'void main() {',
                  '  vec3 p = position;',
                  '  float travel = aSeed.x;',
                  '  float phase = aSeed.y;',
                  '  float period = aSeed.z;',
                  '  float sizeSeed = aSeed.w;',
                  '  float u = fract(uTime / period + phase);',
                  '  float life = sin(3.14159265 * u);',
                  '  p.y += travel * (u - 0.5);',
                  '  float w1 = 0.8 + 2.4 * fract(phase * 7.0);',
                  '  float w2 = 0.8 + 2.4 * fract(phase * 13.0);',
                  '  p += 0.005 * vec3(sin(uTime * w1 + phase * 40.0), cos(uTime * w2 + phase * 30.0), sin(uTime * (w1 + w2) * 0.5 + phase * 20.0));',
                  '  float len = length(p);',
                  '  if (len > 0.975) p *= 0.975 / len;',
                  '  float front = p.z * 0.5 + 0.5;',
                  '  float depthSize = mix(1.0, 0.7 + 0.6 * front, uDepth);',
                  '  float depthLight = mix(1.0, 0.35 + 0.8 * front, uDepth);',
                  '  float blink = sin(uTime * (2.0 + 6.0 * fract(phase * 17.0)) + phase * 6.2831853);',
                  '  float twinkle = mix(1.0, smoothstep(-0.9, -0.6, blink), uTwinkle);',
                  '  vec4 mv = modelViewMatrix * vec4(p * uRadius, 1.0);',
                  '  gl_Position = projectionMatrix * mv;',
                  '  float size = sizeSeed * uPointScale * (0.35 + 0.95 * life) * depthSize;',
                  '  gl_PointSize = size * (uScale / max(0.1, -mv.z));',
                  '  float rimLit = smoothstep(0.8, 0.97, length(p.xy));',
                  '  vec3 color = aColor + uRimTone * rimLit * rimLit * 0.12;',
                  '  vColor = color * (0.6 + 0.4 * fract(phase * 11.0)) * life * twinkle * depthLight;',
                  '}'
              ].join('\n');

              const CR_DUST_FRAG = [
                  'precision highp float;',
                  'varying vec3 vColor;',
                  'uniform float uShape;',
                  'void main() {',
                  '  vec2 q = (gl_PointCoord - 0.5) * 2.0;',
                  '  float cover;',
                  '  if (uShape < 0.5) {',
                  '    cover = (1.0 - abs(q.x)) * (1.0 - abs(q.y));',
                  '  } else {',
                  '    cover = 1.0 - length(q);',
                  '  }',
                  '  cover = clamp(cover, 0.0, 1.0);',
                  '  if (cover <= 0.0) discard;',
                  '  gl_FragColor = vec4(vColor, 1.0) * cover;',
                  '}'
              ].join('\n');

              function createCrystalizedBall(baseHex, radius, opts) {
                  const o = opts || {};
                  const strands = o.strands != null ? o.strands : 6;
                  const crackle = o.crackle != null ? o.crackle : 0.85;
                  const flares = o.flares != null ? o.flares : 0.65;
                  const glow = o.glow != null ? o.glow : 0.9;
                  const sparks = o.sparks != null ? o.sparks : 0.6;
                  const fill = o.fill != null ? o.fill : 0.5;
                  const twinkle = o.twinkle != null ? o.twinkle : 0.5;
                  const haze = o.haze != null ? o.haze : 0.7;
                  const depth = o.depth != null ? o.depth : 0.6;
                  const sway = o.sway != null ? o.sway : 0.5;
                  const dustSpeed = o.dustSpeed != null ? o.dustSpeed : 1;
                  const speed = o.speed != null ? o.speed : 1;
                  const particleCount = Math.max(1500, Math.min(12000, Math.round(5000 * radius)));

                  const palette = crystalPalette(baseHex);
                  const sd = crystalStrands();
                  const margin = 1.4;

                  const group = new THREE.Group();

                  // 命中球：透明，仅用于射线检测
                  const hit = new THREE.Mesh(
                      new THREE.SphereGeometry(radius * 1.1, 16, 16),
                      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
                  );
                  group.add(hit);

                  // 电光外圈（始终面向相机的 billboard）
                  const rimUniforms = {
                      uMargin: { value: margin },
                      uTime: { value: 0 },
                      uStrands: { value: strands },
                      uCrackle: { value: crackle },
                      uFlares: { value: flares },
                      uGlow: { value: glow },
                      uHaze: { value: haze },
                      uFill: { value: fill },
                      uRim: { value: palette.rim },
                      uRimHot: { value: palette.rimHot },
                      uRimMid: { value: palette.rimMid },
                      uRimDeep: { value: palette.rimDeep },
                      uSpark: { value: palette.spark },
                      uSparkGlow: { value: palette.sparkGlow },
                      uHazeColor: { value: palette.haze },
                      uEdgeColor: { value: palette.edge },
                      uHarmonics: { value: sd.harmonics },
                      uRates: { value: sd.rates },
                      uPhases: { value: sd.phases },
                      uFlareHarmonics: { value: sd.fh },
                      uFlareRates: { value: sd.fr },
                      uFlarePhases: { value: sd.fp },
                      uArcs: { value: new Float32Array(16) }
                  };
                  const rim = new THREE.Mesh(
                      new THREE.PlaneGeometry(1, 1),
                      new THREE.ShaderMaterial({
                          vertexShader: CR_RIM_VERT,
                          fragmentShader: CR_RIM_FRAG,
                          uniforms: rimUniforms,
                          transparent: true,
                          blending: THREE.AdditiveBlending,
                          depthWrite: false,
                          depthTest: true,
                          side: THREE.DoubleSide
                      })
                  );
                  rim.scale.set(2 * margin * radius, 2 * margin * radius, 1);
                  group.add(rim);

                  // 内部上升发光尘埃（方形粒子）
                  const dust = crystalDust(particleCount);
                  const dustColors = new Float32Array(dust.count * 3);
                  for (let i = 0; i < dust.count; i++) {
                      const tc = palette.tones[dust.tone[i]];
                      dustColors[i * 3] = tc.r;
                      dustColors[i * 3 + 1] = tc.g;
                      dustColors[i * 3 + 2] = tc.b;
                  }
                  const dustGeo = new THREE.BufferGeometry();
                  dustGeo.setAttribute('position', new THREE.BufferAttribute(dust.pos, 3));
                  dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(dust.seed, 4));
                  dustGeo.setAttribute('aColor', new THREE.BufferAttribute(dustColors, 3));
                  const dustUniforms = {
                      uTime: { value: 0 },
                      uTwinkle: { value: twinkle },
                      uDepth: { value: depth },
                      uPointScale: { value: 0.18 },
                      uRadius: { value: radius },
                      uScale: { value: 400 },
                      uShape: { value: 0 },
                      uRimTone: { value: palette.rim }
                  };
                  const dustPoints = new THREE.Points(dustGeo, new THREE.ShaderMaterial({
                      vertexShader: CR_DUST_VERT,
                      fragmentShader: CR_DUST_FRAG,
                      uniforms: dustUniforms,
                      transparent: true,
                      blending: THREE.AdditiveBlending,
                      depthWrite: false,
                      depthTest: true
                  }));
                  group.add(dustPoints);

                  const arcs = [];
                  let rimTime = 0, dustTime = 0, nextArc = 0.3;

                  return {
                      group,
                      hit,
                      update(dt, camera, renderer) {
                          rimTime += dt * speed * 2;
                          dustTime += dt * dustSpeed;

                          if (sparks > 0.01) {
                              nextArc -= dt * sparks * 2;
                              if (nextArc <= 0) {
                                  arcs.push({
                                      start: Math.random() * Math.PI * 2,
                                      span: (0.05 + Math.random() * 0.07) * (Math.random() < 0.5 ? -1 : 1),
                                      curl: 0.02 + Math.random() * 0.04,
                                      life: 0,
                                      duration: 0.2 + Math.random() * 0.2,
                                      drift: (Math.random() - 0.5) * 0.3,
                                      strength: 0.8 + Math.random() * 0.6
                                  });
                                  nextArc = 0.15 + Math.random() * 0.6;
                              }
                          }
                          for (let i = arcs.length - 1; i >= 0; i--) {
                              const a = arcs[i];
                              a.life += dt * speed;
                              a.start += a.drift * dt;
                              if (a.life >= a.duration) arcs.splice(i, 1);
                          }
                          const arcData = rimUniforms.uArcs.value;
                          arcData.fill(0);
                          for (let i = 0; i < 4; i++) {
                              const a = arcs[i];
                              if (a) {
                                  arcData[i * 4] = a.start;
                                  arcData[i * 4 + 1] = a.span;
                                  arcData[i * 4 + 2] = a.curl;
                                  arcData[i * 4 + 3] = Math.sin((Math.PI * a.life) / a.duration) * a.strength;
                              }
                          }

                          rimUniforms.uTime.value = rimTime;
                          dustUniforms.uTime.value = dustTime;
                          dustUniforms.uScale.value = renderer.domElement.height * 0.5;

                          rim.quaternion.copy(camera.quaternion);
                          dustPoints.rotation.x = sway * 0.12 * Math.sin(dustTime * 0.17 + 1.3);
                          dustPoints.rotation.z = sway * 0.42 * Math.sin(dustTime * 0.23);
                      }
                  };
              }

              // --- 程序化生成土星纹理 ---
              function createSaturnTexture() {
                  const canvas = document.createElement('canvas');
                  canvas.width = 1024; canvas.height = 512;
                  const ctx = canvas.getContext('2d');
                  // 土星底色（米黄/浅金色）
                  ctx.fillStyle = '#e3d1a9';
                  ctx.fillRect(0, 0, 1024, 512);
                  // 绘制水平条纹（土星的特征）
                  for (let i = 0; i < 50; i++) {
                      const y = Math.random() * 512;
                      const height = Math.random() * 20 + 5;
                      const opacity = Math.random() * 0.3;
                      ctx.fillStyle = \`rgba(180, 150, 100, \${opacity})\`;
                      ctx.fillRect(0, y, 1024, height);
                  }
                  // 随机添加一些暗色风暴斑点
                  for (let i = 0; i < 200; i++) {
                      ctx.fillStyle = \`rgba(100, 70, 40, \${Math.random() * 0.2})\`;
                      ctx.beginPath();
                      ctx.ellipse(Math.random() * 1024, Math.random() * 512, Math.random() * 30, Math.random() * 10, 0, 0, Math.PI * 2);
                      ctx.fill();
                  }
                  return new THREE.CanvasTexture(canvas);
              }

              // --- 程序化生成土星环纹理（带透明通道） ---
              function createRingTexture() {
                  const canvas = document.createElement('canvas');
                  canvas.width = 1024; canvas.height = 128;
                  const ctx = canvas.getContext('2d');
                  // 基础透明
                  ctx.clearRect(0, 0, 1024, 128);
                  // 绘制多圈环带
                  for (let i = 0; i < 1024; i++) {
                      // 用正弦波模拟环的疏密
                      let alpha = Math.abs(Math.sin(i * 0.05)) * 0.5 + 0.1;
                      // 随机空隙
                      if (Math.random() > 0.95) alpha = 0.02;
                      ctx.fillStyle = \`rgba(220, 210, 190, \${alpha})\`;
                      ctx.fillRect(i, 0, 1, 128);
                  }
                  return new THREE.CanvasTexture(canvas);
              }

              // --- 中心的太阳（等离子水晶球） ---
              const crystalBalls = [];
              const sunBall = createCrystalizedBall('#ffaa00', 2.5);
              scene.add(sunBall.group);
              crystalBalls.push(sunBall);

              // --- 星球数据配置 ---
              const planetsData = [
                  { name: "哔哩哔哩", url: "https://bilibili.com", color: '#00a1d6', size: 0.9, x: 7, y: 3, z: 4 },
                  { name: "GitHub", url: "https://github.com/COOKIE-521-lover", color: '#ffffff', size: 0.7, x: -6, y: 5, z: -2 },
                  { name: "个人博客", url: "#", color: '#ff6600', size: 0.8, x: 5, y: -6, z: 7 },
                  { name: "联系我", url: "mailto:test@test.com", color: '#2ecc71', size: 0.6, x: -8, y: -4, z: -5 },
                  { name: "关于我", url: "#", color: '#9b59b6', size: 1.0, x: 0, y: 9, z: -7 },
                  { name: "待探索", url: "", color: '#e91e63', size: 0.8, x: 10, y: -2, z: 8 },
                  { name: "待探索", url: "", color: '#03a9f4', size: 0.9, x: -3, y: 12, z: 4 },
                  { name: "待探索", url: "", color: '#ff9800', size: 0.7, x: 6, y: 8, z: -9 },
                  { name: "待探索", url: "", color: '#4caf50', size: 0.8, x: -12, y: -3, z: -4 },
                  { name: "待探索", url: "", color: '#ffc107', size: 0.6, x: 4, y: -11, z: -5 },
                  { name: "待探索", url: "", color: '#673ab7', size: 0.9, x: -9, y: 2, z: 10 },
                  { name: "待探索", url: "", color: '#00bcd4', size: 0.7, x: 13, y: 4, z: -2 },
                  { name: "待探索", url: "", color: '#f44336', size: 0.8, x: -5, y: -9, z: 8 },
                  { name: "待探索", url: "", color: '#8bc34a', size: 0.6, x: 2, y: 6, z: 13 },
                  { name: "待探索", url: "", color: '#ff5722', size: 0.9, x: -14, y: 6, z: -6 }
              ];

              const planets = [];      // 命中球（射线检测）
              const planetGroups = []; // 星球组（动画）
              const raycaster = new THREE.Raycaster();
              const mouse = new THREE.Vector2();
              const tooltip = document.getElementById('tooltip');

              // 生成星球（CrystalizedBall 等离子水晶球）
              planetsData.forEach(data => {
                  const ball = createCrystalizedBall(data.color, data.size);
                  ball.group.position.set(data.x, data.y, data.z);
                  ball.hit.userData = { name: data.name, url: data.url };
                  scene.add(ball.group);
                  planetGroups.push(ball.group);
                  planets.push(ball.hit);
                  crystalBalls.push(ball);
              });

              // --- 创建土星本体 ---
              const saturnGeo = new THREE.SphereGeometry(3, 64, 64);
              const saturnMat = new THREE.MeshStandardMaterial({
                  map: createSaturnTexture(),
                  roughness: 0.8,
                  metalness: 0.1
              });
              const saturn = new THREE.Mesh(saturnGeo, saturnMat);
              // 放在太阳与链接星球之间的空位，并稍微倾斜
              saturn.position.set(-11, 1, 6);
              saturn.rotation.z = 0.3;
              saturn.rotation.x = 0.2;
              scene.add(saturn);

              // 土星大气（淡金色菲涅尔辉光）
              const saturnAtmosphere = createAtmosphere(3, '#e3d1a9');
              saturn.add(saturnAtmosphere);

              // --- 创建土星环 ---
              const ringGeo = new THREE.RingGeometry(4, 7, 128);
              // 修正 UV：让环纹理沿半径方向展开，形成同心环带
              const ringPos = ringGeo.attributes.position;
              const ringUv = ringGeo.attributes.uv;
              for (let i = 0; i < ringPos.count; i++) {
                  const rx = ringPos.getX(i);
                  const ry = ringPos.getY(i);
                  const r = Math.sqrt(rx * rx + ry * ry);
                  ringUv.setXY(i, (r - 4) / (7 - 4), 0.5);
              }
              ringUv.needsUpdate = true;
              const ringMat = new THREE.MeshBasicMaterial({
                  map: createRingTexture(),
                  side: THREE.DoubleSide,
                  transparent: true,
                  opacity: 0.8,
                  depthWrite: false // 防止环和星球相互遮挡渲染错误
              });
              const ring = new THREE.Mesh(ringGeo, ringMat);
              // 环面默认在 XY 平面，绕 X 轴转 90° 使其平放在土星赤道面
              ring.rotation.x = Math.PI / 2;
              saturn.add(ring); // 把环绑在土星上，一起自转和倾斜

              // --- 给土星补充一点科幻感灯光 ---
              // 主光：暖色，从右上前方照亮土星
              const dirLight = new THREE.DirectionalLight(0xfff5e6, 2);
              dirLight.position.set(5, 3, 5);
              scene.add(dirLight);
              // 补光：冷色调，来自背面，体现宇宙的幽蓝
              const backLight = new THREE.DirectionalLight(0x4a7dff, 1.5);
              backLight.position.set(-5, -3, -5);
              scene.add(backLight);

              // --- 交互事件 ---
              window.addEventListener('mousemove', (event) => {
                  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
                  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
                  
                  // 提示框跟随鼠标，并加一点位移
                  tooltip.style.left = event.clientX + 15 + 'px';
                  tooltip.style.top = event.clientY - 30 + 'px';

                  raycaster.setFromCamera(mouse, camera);
                  const intersects = raycaster.intersectObjects(planets);

                  if (intersects.length > 0) {
                      tooltip.style.opacity = 1;
                      tooltip.innerText = intersects[0].object.userData.name;
                      document.body.style.cursor = 'pointer';
                  } else {
                      tooltip.style.opacity = 0;
                      document.body.style.cursor = 'default';
                  }
              });

              window.addEventListener('click', () => {
                  raycaster.setFromCamera(mouse, camera);
                  const intersects = raycaster.intersectObjects(planets);
                  if (intersects.length > 0) {
                      const url = intersects[0].object.userData.url;
                      if (url && url !== '#') window.open(url, '_blank');
                  }
              });

              // --- 动画循环 ---
              let time = 0;
              let lastNow = performance.now();
              function animate() {
                  requestAnimationFrame(animate);
                  
                  time += 0.01;
                  const now = performance.now();
                  const dt = Math.min(0.05, Math.max(1 / 240, (now - lastNow) / 1000));
                  lastNow = now;
                  // 让整个星空缓慢旋转
                  starMesh.rotation.y = time * 0.05;
                  starMesh.rotation.x = time * 0.02;
                  


                  // 土星自转（土星环作为子对象会跟着一起转）
                  saturn.rotation.y += 0.003;
                  
                  // 星球自转
                  planetGroups.forEach((planet, index) => {
                      // 让星球像呼吸一样缓慢上下浮动
                      planet.position.y += Math.sin(time * 2 + index) * 0.005;
                  });

                  // 更新所有水晶球（电光外圈 + 上升尘埃 + 火花）
                  crystalBalls.forEach(ball => ball.update(dt, camera, renderer));

                  controls.update();
                  renderer.render(scene, camera);
              }

              window.addEventListener('resize', () => {
                  camera.aspect = window.innerWidth / window.innerHeight;
                  camera.updateProjectionMatrix();
                  renderer.setSize(window.innerWidth, window.innerHeight);
              });

              animate();
          </script>
      </body>
      </html>
    `;

    return new Response(html, {
      headers: { "content-type": "text/html;charset=UTF-8" },
    });
  },
};
