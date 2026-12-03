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
              canvas { display: block; position: absolute; top: 0; left: 0; z-index: 1; }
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
              renderer.toneMapping = THREE.ACESFilmicToneMapping; 
              document.body.appendChild(renderer.domElement);

              const controls = new OrbitControls(camera, renderer.domElement);
              controls.enableDamping = true;
              controls.dampingFactor = 0.05;
              controls.autoRotate = true; 
              controls.autoRotateSpeed = 0.3;
              controls.enableZoom = true; 
              controls.minDistance = 5;
              controls.maxDistance = 100;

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
              const ambientLight = new THREE.AmbientLight(0xffffff, 0.4); 
              scene.add(ambientLight);
              const pointLight = new THREE.PointLight(0xffaa00, 300, 100); 
              pointLight.position.set(0, 0, 0);
              scene.add(pointLight);

              // --- 程序化纹理相关 ---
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

              // --- 程序化纹理生成（6种风格）---
              function createFantasyTexture(baseHex, style, seedStr) {
                  const size = 1024;
                  const canvas = document.createElement('canvas');
                  canvas.width = size; canvas.height = size;
                  const ctx = canvas.getContext('2d');
                  const base = new THREE.Color(baseHex);
                  
                  let h = 0;
                  for (let i = 0; i < seedStr.length; i++) h = (h * 31 + seedStr.charCodeAt(i)) >>> 0;
                  const ox = (h % 100) * 0.1;
                  const oy = ((h >> 3) % 100) * 0.1;

                  ctx.fillStyle = baseHex;
                  ctx.fillRect(0, 0, size, size);

                  const imageData = ctx.getImageData(0, 0, size, size);
                  const data = imageData.data;

                  for (let py = 0; py < size; py++) {
                      for (let px = 0; px < size; px++) {
                          const idx = (py * size + px) * 4;
                          const u = px / size;
                          const v = py / size;
                          const theta = u * Math.PI * 2;
                          const phi = v * Math.PI;
                          const nx = Math.sin(phi) * Math.cos(theta);
                          const ny = Math.cos(phi);
                          const nz = Math.sin(phi) * Math.sin(theta);

                          const noiseVal = fbm3(nx * 3 + ox, ny * 3 + oy, nz * 3, 5);
                          const noise2 = fbm3(nx * 6 + ox + 10, ny * 6 + oy, nz * 6, 3);

                          let r, g, b;

                          switch (style) {
                              case 'ocean': {
                                  const wave = Math.sin(nx * 8 + noiseVal * 4) * 0.5 + 0.5;
                                  const depth = noiseVal * 0.8 + noise2 * 0.2;
                                  const deepColor = new THREE.Color(0x001a33);
                                  const midColor = new THREE.Color(0x00a1d6);
                                  const lightColor = new THREE.Color(0x7fffd4);
                                  let c;
                                  if (depth < 0.3) {
                                      c = deepColor.clone().lerp(midColor, depth * 3.33);
                                  } else if (depth < 0.7) {
                                      c = midColor.clone().lerp(lightColor, (depth - 0.3) * 2.5);
                                  } else {
                                      c = lightColor.clone().lerp(new THREE.Color(0xffffff), (depth - 0.7) * 3);
                                  }
                                  const waveVal = Math.sin(nx * 12 + noiseVal * 6 + u * 10) * 0.2 + 0.8;
                                  r = c.r * waveVal;
                                  g = c.g * waveVal;
                                  b = c.b * waveVal;
                                  if (noise2 > 0.8 && depth > 0.4) {
                                      const sparkle = (noise2 - 0.8) * 5;
                                      r = r * (1 - sparkle) + 0.9 * sparkle;
                                      g = g * (1 - sparkle) + 1.0 * sparkle;
                                      b = b * (1 - sparkle) + 1.0 * sparkle;
                                  }
                                  break;
                              }
                              case 'crystal': {
                                  const crystal = Math.abs(Math.sin(nx * 15 + noiseVal * 8 + ny * 5));
                                  let c;
                                  if (noiseVal > 0.6) {
                                      c = new THREE.Color(0xdda0dd).lerp(new THREE.Color(0xffffff), (noiseVal - 0.6) * 2.5);
                                  } else if (noiseVal > 0.3) {
                                      c = new THREE.Color(0x8a2be2).lerp(new THREE.Color(0xdda0dd), (noiseVal - 0.3) * 3.3);
                                  } else {
                                      c = new THREE.Color(0x4b0082).lerp(new THREE.Color(0x8a2be2), noiseVal * 3.3);
                                  }
                                  const edge = Math.abs(Math.sin((nx + ny + nz) * 20 + noise2 * 10));
                                  const edgeFactor = edge > 0.9 ? 1.2 : (edge > 0.7 ? 1.05 : 1.0);
                                  r = c.r * edgeFactor * (0.8 + crystal * 0.3);
                                  g = c.g * edgeFactor * (0.7 + crystal * 0.4);
                                  b = c.b * edgeFactor * (0.9 + crystal * 0.2);
                                  break;
                              }
                              case 'desert': {
                                  const strata = Math.sin(ny * 20 + noiseVal * 6 + Math.sin(nx * 5) * 2) * 0.5 + 0.5;
                                  const sandNoise = noiseVal * 0.7 + noise2 * 0.3;
                                  let c;
                                  if (sandNoise > 0.6) {
                                      c = new THREE.Color(0xffd700).lerp(new THREE.Color(0xffffff), (sandNoise - 0.6) * 2.5);
                                  } else if (sandNoise > 0.3) {
                                      c = new THREE.Color(0xcc8800).lerp(new THREE.Color(0xffd700), (sandNoise - 0.3) * 3.3);
                                  } else {
                                      c = new THREE.Color(0x8b4513).lerp(new THREE.Color(0xcc8800), sandNoise * 3.3);
                                  }
                                  const strataFactor = 0.85 + strata * 0.3;
                                  r = c.r * strataFactor;
                                  g = c.g * strataFactor;
                                  b = c.b * strataFactor;
                                  const grain = (hash3(px * 0.1, py * 0.1, 0) - 0.5) * 0.1;
                                  r += grain; g += grain; b += grain;
                                  break;
                              }
                              case 'nebula': {
                                  const nebulaNoise = fbm3(nx * 2 + ox * 2, ny * 2 + oy, nz * 2, 4);
                                  const cloud = Math.sin(nx * 4 + noiseVal * 5) * 0.5 + 0.5;
                                  const mixVal = (nebulaNoise * 0.6 + cloud * 0.4);
                                  const c1 = new THREE.Color(0xff69b4);
                                  const c2 = new THREE.Color(0x8a2be2);
                                  const c3 = new THREE.Color(0x4b0082);
                                  let c;
                                  if (mixVal > 0.65) {
                                      c = c1.clone().lerp(new THREE.Color(0xffffff), (mixVal - 0.65) * 2.8);
                                  } else if (mixVal > 0.35) {
                                      c = c2.clone().lerp(c1, (mixVal - 0.35) * 3.3);
                                  } else {
                                      c = c3.clone().lerp(c2, mixVal * 2.8);
                                  }
                                  const glow = Math.pow(nebulaNoise, 2) * 0.5 + 0.5;
                                  r = c.r * glow * (0.8 + noise2 * 0.4);
                                  g = c.g * glow * (0.7 + noise2 * 0.3);
                                  b = c.b * glow * (0.9 + noise2 * 0.3);
                                  break;
                              }
                              case 'forest': {
                                  const forestNoise = fbm3(nx * 5 + ox, ny * 4 + oy, nz * 5, 5);
                                  const veg = noiseVal * 0.7 + noise2 * 0.3;
                                  let c;
                                  if (veg > 0.7) {
                                      c = new THREE.Color(0x556b2f).lerp(new THREE.Color(0xadff2f), (veg - 0.7) * 3.3);
                                  } else if (veg > 0.4) {
                                      c = new THREE.Color(0x228b22).lerp(new THREE.Color(0x556b2f), (veg - 0.4) * 3.3);
                                  } else {
                                      c = new THREE.Color(0x006400).lerp(new THREE.Color(0x228b22), veg * 2.5);
                                  }
                                  const terrain = 0.9 + Math.sin(nx * 10 + noiseVal * 5) * 0.1;
                                  r = c.r * terrain;
                                  g = c.g * terrain;
                                  b = c.b * terrain;
                                  break;
                              }
                              case 'lava': {
                                  const lavaNoise = fbm3(nx * 4 + ox, ny * 3 + oy, nz * 4, 4);
                                  const crack = Math.abs(Math.sin(nx * 12 + noiseVal * 10 + ny * 8));
                                  const heat = lavaNoise * 0.6 + noise2 * 0.4;
                                  let c;
                                  if (heat > 0.7) {
                                      c = new THREE.Color(0xff4500).lerp(new THREE.Color(0xffff00), (heat - 0.7) * 3.3);
                                  } else if (heat > 0.4) {
                                      c = new THREE.Color(0x8b0000).lerp(new THREE.Color(0xff4500), (heat - 0.4) * 3.3);
                                  } else {
                                      c = new THREE.Color(0x1a0000).lerp(new THREE.Color(0x8b0000), heat * 2.5);
                                  }
                                  const crackFactor = crack > 0.85 ? 1.4 : (crack > 0.7 ? 1.15 : 1.0);
                                  r = c.r * crackFactor;
                                  g = c.g * crackFactor;
                                  b = c.b * crackFactor;
                                  if (crack > 0.85) {
                                      const glow = (crack - 0.85) * 6.67;
                                      r = r * (1 - glow) + 1.0 * glow;
                                      g = g * (1 - glow) + 0.6 * glow;
                                      b = b * (1 - glow) + 0.0 * glow;
                                  }
                                  break;
                              }
                              default: {
                                  r = base.r; g = base.g; b = base.b;
                              }
                          }

                          data[idx] = Math.min(255, Math.max(0, r * 255));
                          data[idx + 1] = Math.min(255, Math.max(0, g * 255));
                          data[idx + 2] = Math.min(255, Math.max(0, b * 255));
                          data[idx + 3] = 255;
                      }
                  }

                  ctx.putImageData(imageData, 0, 0);
                  const texture = new THREE.CanvasTexture(canvas);
                  texture.needsUpdate = true;
                  return texture;
              }

              // --- 新版 createBandedPlanet（保留） ---
              function createBandedPlanet(baseHex, size, seed, style) {
                  const group = new THREE.Group();

                  const hit = new THREE.Mesh(
                      new THREE.SphereGeometry(size * 1.1, 32, 32),
                      new THREE.MeshBasicMaterial({
                          transparent: true,
                          opacity: 0,
                          depthWrite: false
                      })
                  );
                  group.add(hit);

                  const texture = createFantasyTexture(baseHex, style, seed);

                  const geometry = new THREE.SphereGeometry(size, 96, 96);
                  const material = new THREE.MeshStandardMaterial({
                      map: texture,
                      roughness: 0.65,
                      metalness: 0.08,
                      emissive: new THREE.Color(baseHex),
                      emissiveIntensity: 0.08
                  });

                  const planet = new THREE.Mesh(geometry, material);
                  group.add(planet);

                  const atmosphere = createAtmosphere(size, baseHex);
                  group.add(atmosphere);

                  return { group, hit };
              }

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

              // --- 土星纹理 ---
              function createSaturnTexture() {
                  const canvas = document.createElement('canvas');
                  canvas.width = 1024; canvas.height = 512;
                  const ctx = canvas.getContext('2d');
                  ctx.fillStyle = '#e3d1a9'; ctx.fillRect(0, 0, 1024, 512);
                  for (let i = 0; i < 50; i++) {
                      const y = Math.random() * 512; const h = Math.random() * 20 + 5;
                      const opacity = Math.random() * 0.3;
                      ctx.fillStyle = 'rgba(180, 150, 100, ' + opacity + ')';
                      ctx.fillRect(0, y, 1024, h);
                  }
                  for (let i = 0; i < 200; i++) {
                      ctx.fillStyle = 'rgba(100, 70, 40, ' + (Math.random() * 0.2) + ')';
                      ctx.beginPath(); ctx.ellipse(Math.random() * 1024, Math.random() * 512, Math.random() * 30, Math.random() * 10, 0, 0, Math.PI * 2); ctx.fill();
                  }
                  return new THREE.CanvasTexture(canvas);
              }

              function createRingTexture() {
                  const canvas = document.createElement('canvas');
                  canvas.width = 1024; canvas.height = 128;
                  const ctx = canvas.getContext('2d');
                  ctx.clearRect(0, 0, 1024, 128);
                  for (let i = 0; i < 1024; i++) {
                      let alpha = Math.abs(Math.sin(i * 0.05)) * 0.5 + 0.1;
                      if (Math.random() > 0.95) alpha = 0.02;
                      ctx.fillStyle = 'rgba(220, 210, 190, ' + alpha + ')';
                      ctx.fillRect(i, 0, 1, 128);
                  }
                  return new THREE.CanvasTexture(canvas);
              }

              // --- 粒子太阳 ---
              const SUN_VERT = [
                  'attribute float aSize; attribute vec4 aShift; varying vec3 vColor; uniform float uTime; uniform float uRadius; uniform vec3 uColorA; uniform vec3 uColorB; uniform float uPointSize; uniform float uScale;',
                  'void main() {',
                  '  float t = uTime; float moveT = mod(aShift.x + aShift.z * t, 6.2831853); float moveS = mod(aShift.y + aShift.z * t, 6.2831853);',
                  '  vec3 p = position + vec3(cos(moveS) * sin(moveT), cos(moveT), sin(moveS) * sin(moveT)) * aShift.w;',
                  '  float d = clamp(length(position) / uRadius, 0.0, 1.0); vColor = mix(uColorA, uColorB, d);',
                  '  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uPointSize * aSize * (uScale / max(0.1, -mv.z));',
                  '}'
              ].join('\\n');

              const SUN_FRAG = [
                  'varying vec3 vColor;',
                  'void main() {',
                  '  float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.1, d); if (a <= 0.0) discard; gl_FragColor = vec4(vColor, a);',
                  '}'
              ].join('\\n');

              function createParticleSun(radius, colorHex) {
                  const count = 10000;
                  const positions = new Float32Array(count * 3);
                  const sizes = new Float32Array(count);
                  const shifts = new Float32Array(count * 4);
                  const dir = new THREE.Vector3();

                  for (let i = 0; i < count; i++) {
                      dir.randomDirection().multiplyScalar(radius * (0.85 + Math.random() * 0.15));
                      positions[i * 3] = dir.x; positions[i * 3 + 1] = dir.y; positions[i * 3 + 2] = dir.z;
                      sizes[i] = Math.random() * 1.5 + 0.5;
                      shifts[i * 4] = Math.random() * Math.PI; shifts[i * 4 + 1] = Math.random() * Math.PI * 2;
                      shifts[i * 4 + 2] = (Math.random() * 0.9 + 0.1) * Math.PI * 0.1; shifts[i * 4 + 3] = (Math.random() * 0.9 + 0.1) * radius * 0.1;
                  }

                  const geo = new THREE.BufferGeometry();
                  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
                  geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
                  geo.setAttribute('aShift', new THREE.Float32BufferAttribute(shifts, 4));

                  const base = new THREE.Color(colorHex);
                  const uniforms = {
                      uTime: { value: 0 }, uRadius: { value: radius },
                      uColorA: { value: base.clone().lerp(new THREE.Color('#ffffff'), 0.2) },
                      uColorB: { value: base.clone().lerp(new THREE.Color('#000000'), 0.3) },
                      uPointSize: { value: 0.15 }, uScale: { value: 400 }
                  };

                  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
                      vertexShader: SUN_VERT, fragmentShader: SUN_FRAG, uniforms: uniforms,
                      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending
                  }));
                  points.userData.sunUniforms = uniforms;
                  return points;
              }

              const sun = createParticleSun(2.5, '#ffaa00');
              scene.add(sun);

              // --- 15颗星球，每颗都有独立风格 ---
              const planetsData = [
                  { name: "哔哩哔哩", url: "https://bilibili.com",  style: 'ocean',   color: '#00a1d6', size: 0.9, x: 7, y: 3, z: 4 },
                  { name: "GitHub", url: "https://github.com/COOKIE-521-lover", style: 'crystal', color: '#ffffff', size: 0.7, x: -6, y: 5, z: -2 },
                  { name: "个人博客", url: "/blog", style: 'desert', color: '#ff6600', size: 0.8, x: 5, y: -6, z: 7 },
                  { name: "联系我", url: "mailto:test@test.com", style: 'forest', color: '#2ecc71', size: 0.6, x: -8, y: -4, z: -5 },
                  { name: "关于我", url: "#", style: 'nebula', color: '#9b59b6', size: 1.0, x: 0, y: 9, z: -7 },
                  { name: "待探索", url: "", style: 'lava', color: '#e91e63', size: 0.8, x: 10, y: -2, z: 8 },
                  { name: "待探索", url: "", style: 'ocean', color: '#03a9f4', size: 0.9, x: -3, y: 12, z: 4 },
                  { name: "待探索", url: "", style: 'crystal', color: '#ff9800', size: 0.7, x: 6, y: 8, z: -9 },
                  { name: "待探索", url: "", style: 'desert', color: '#4caf50', size: 0.8, x: -12, y: -3, z: -4 },
                  { name: "待探索", url: "", style: 'forest', color: '#ffc107', size: 0.6, x: 4, y: -11, z: -5 },
                  { name: "待探索", url: "", style: 'nebula', color: '#673ab7', size: 0.9, x: -9, y: 2, z: 10 },
                  { name: "待探索", url: "", style: 'lava', color: '#00bcd4', size: 0.7, x: 13, y: 4, z: -2 },
                  { name: "待探索", url: "", style: 'ocean', color: '#f44336', size: 0.8, x: -5, y: -9, z: 8 },
                  { name: "待探索", url: "", style: 'crystal', color: '#8bc34a', size: 0.6, x: 2, y: 6, z: 13 },
                  { name: "待探索", url: "", style: 'desert', color: '#ff5722', size: 0.9, x: -14, y: 6, z: -6 }
              ];

              const planets = []; const planetGroups = [];
              const raycaster = new THREE.Raycaster(); const mouse = new THREE.Vector2();
              const tooltip = document.getElementById('tooltip');

              planetsData.forEach(data => {
                  const { group, hit } = createBandedPlanet(
                      data.color,
                      data.size,
                      data.name + '|' + data.color,
                      data.style
                  );
                  group.position.set(data.x, data.y, data.z);
                  hit.userData = { name: data.name, url: data.url };
                  scene.add(group); planetGroups.push(group); planets.push(hit);
              });

              // --- 土星 ---
              const saturn = new THREE.Mesh(new THREE.SphereGeometry(3, 64, 64), new THREE.MeshStandardMaterial({ map: createSaturnTexture(), roughness: 0.8, metalness: 0.1 }));
              saturn.position.set(-11, 1, 6); saturn.rotation.z = 0.3; saturn.rotation.x = 0.2; scene.add(saturn);
              saturn.add(createAtmosphere(3, '#e3d1a9'));

              const ringGeo = new THREE.RingGeometry(4, 7, 128);
              const ringPos = ringGeo.attributes.position; const ringUv = ringGeo.attributes.uv;
              for (let i = 0; i < ringPos.count; i++) {
                  const rx = ringPos.getX(i); const ry = ringPos.getY(i);
                  const r = Math.sqrt(rx * rx + ry * ry); ringUv.setXY(i, (r - 4) / (7 - 4), 0.5);
              }
              ringUv.needsUpdate = true;
              const ringMat = new THREE.MeshBasicMaterial({ map: createRingTexture(), side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false });
              const ring = new THREE.Mesh(ringGeo, ringMat); ring.rotation.x = Math.PI / 2; saturn.add(ring);

              const dirLight = new THREE.DirectionalLight(0xfff5e6, 2);
              dirLight.position.set(5, 3, 5); scene.add(dirLight);
              const backLight = new THREE.DirectionalLight(0x4a7dff, 1.5);
              backLight.position.set(-5, -3, -5); scene.add(backLight);

              // --- 鼠标交互 ---
              window.addEventListener('mousemove', (event) => {
                  mouse.x = (event.clientX / window.innerWidth) * 2 - 1; mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
                  tooltip.style.left = event.clientX + 15 + 'px'; tooltip.style.top = event.clientY - 30 + 'px';
                  raycaster.setFromCamera(mouse, camera);
                  const intersects = raycaster.intersectObjects(planets);
                  if (intersects.length > 0) {
                      tooltip.style.opacity = 1; tooltip.innerText = intersects[0].object.userData.name; document.body.style.cursor = 'pointer';
                  } else {
                      tooltip.style.opacity = 0; document.body.style.cursor = 'default';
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
              function animate() {
                  requestAnimationFrame(animate);
                  time += 0.01;
                  starMesh.rotation.y = time * 0.05; starMesh.rotation.x = time * 0.02;
                  sun.rotation.y += 0.002; sun.userData.sunUniforms.uTime.value = time * Math.PI; sun.userData.sunUniforms.uScale.value = renderer.domElement.height * 0.5;
                  saturn.rotation.y += 0.003;
                  planetGroups.forEach((planet, index) => { planet.rotation.y += 0.01; planet.position.y += Math.sin(time * 2 + index) * 0.005; });
                  controls.update(); renderer.render(scene, camera);
              }

              window.addEventListener('resize', () => {
                  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight);
              });
              animate();
          </script>
      </body>
      </html>
    `;

    return new Response(html, { headers: { "content-type": "text/html;charset=UTF-8" } });
  },
};
