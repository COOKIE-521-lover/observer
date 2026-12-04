
export default {
  async fetch(request, env, ctx) {
    const html = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Nemu 的赛博宇宙</title>
<style>
* { box-sizing: border-box; }
html, body {
  margin: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #02040b;
  color: #fff;
  font-family: "Segoe UI", sans-serif;
}
canvas {
  display: block;
  position: absolute;
  inset: 0;
  z-index: 1;
}
#tooltip {
  position: absolute;
  z-index: 10;
  pointer-events: none;
  opacity: 0;
  transform: translateY(8px);
  transition: opacity .2s, transform .2s;
  padding: 10px 16px;
  border: 1px solid rgba(0,255,255,.6);
  border-radius: 8px;
  color: #bfffff;
  background: rgba(2,10,25,.88);
  box-shadow: 0 0 18px rgba(0,255,255,.3);
  font-size: 13px;
  letter-spacing: 2px;
}
#title {
  position: absolute;
  z-index: 2;
  top: 28px;
  left: 50%;
  transform: translateX(-50%);
  color: #9dfcff;
  font-size: 13px;
  letter-spacing: 7px;
  text-shadow: 0 0 16px #00eaff;
  pointer-events: none;
  white-space: nowrap;
}
#subtitle {
  position: absolute;
  z-index: 2;
  top: 55px;
  left: 50%;
  transform: translateX(-50%);
  color: rgba(160,220,255,.55);
  font-size: 9px;
  letter-spacing: 3px;
  pointer-events: none;
  white-space: nowrap;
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
<div id="title">NEMU // CYBER UNIVERSE</div>
<div id="subtitle">DIGITAL WORLDS · INFINITE POSSIBILITIES</div>
<div id="tooltip"></div>

<script type="module">
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ======================================================
// 1. 场景与相机
// ======================================================

const scene = new THREE.Scene();
scene.background = new THREE.Color('#02040b');
scene.fog = new THREE.FogExp2('#02040b', 0.003);

const camera = new THREE.PerspectiveCamera(
  65, window.innerWidth / window.innerHeight, 0.1, 1000
);
camera.position.set(0, 5, 27);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.25;
controls.enableZoom = true;
controls.minDistance = 5;
controls.maxDistance = 100;

// ======================================================
// 2. 星空
// ======================================================

const starGeometry = new THREE.BufferGeometry();
const starCount = 4500;
const starPositions = new Float32Array(starCount * 3);

for (let i = 0; i < starCount * 3; i++) {
  starPositions[i] = (Math.random() - 0.5) * 130;
}

starGeometry.setAttribute(
  'position',
  new THREE.BufferAttribute(starPositions, 3)
);

const starMaterial = new THREE.PointsMaterial({
  color: 0x8bdfff,
  size: 0.12,
  transparent: true,
  opacity: 0.8,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});

const starMesh = new THREE.Points(starGeometry, starMaterial);
scene.add(starMesh);

// ======================================================
// 3. 光照
// ======================================================

scene.add(new THREE.AmbientLight(0x6688aa, 0.55));

const pointLight = new THREE.PointLight(0x00ccff, 180, 100);
pointLight.position.set(0, 0, 0);
scene.add(pointLight);

const dirLight = new THREE.DirectionalLight(0xe5faff, 2);
dirLight.position.set(5, 8, 10);
scene.add(dirLight);

const backLight = new THREE.DirectionalLight(0x4a39ff, 2);
backLight.position.set(-10, -5, -10);
scene.add(backLight);

// ======================================================
// 4. 程序化噪声
// ======================================================

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function hash3(x, y, z) {
  const n = Math.sin(
    x * 127.1 + y * 311.7 + z * 74.7
  ) * 43758.5453123;
  return n - Math.floor(n);
}

function noise3D(x, y, z) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);

  const xf = smoothstep(x - xi);
  const yf = smoothstep(y - yi);
  const zf = smoothstep(z - zi);

  const c000 = hash3(xi, yi, zi);
  const c100 = hash3(xi + 1, yi, zi);
  const c010 = hash3(xi, yi + 1, zi);
  const c110 = hash3(xi + 1, yi + 1, zi);

  const c001 = hash3(xi, yi, zi + 1);
  const c101 = hash3(xi + 1, yi, zi + 1);
  const c011 = hash3(xi, yi + 1, zi + 1);
  const c111 = hash3(xi + 1, yi + 1, zi + 1);

  const x00 = c000 + (c100 - c000) * xf;
  const x10 = c010 + (c110 - c010) * xf;
  const x01 = c001 + (c101 - c001) * xf;
  const x11 = c011 + (c111 - c011) * xf;

  const y0 = x00 + (x10 - x00) * yf;
  const y1 = x01 + (x11 - x01) * yf;

  return y0 + (y1 - y0) * zf;
}

function fbm3(x, y, z, octaves = 4) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let total = 0;

  for (let i = 0; i < octaves; i++) {
    value += amp * noise3D(
      x * freq, y * freq, z * freq
    );
    total += amp;
    amp *= 0.5;
    freq *= 2;
  }

  return value / total;
}

// ======================================================
// 5. 六种赛博朋克星球风格
// ======================================================

const STYLE_PALETTES = {
  matrix: {
    dark: '#03140e',
    main: '#00ff88',
    light: '#b4ffd8',
    accent: '#39ff14'
  },
  glitch: {
    dark: '#16051c',
    main: '#ff168c',
    light: '#ffb8ef',
    accent: '#00f6ff'
  },
  circuit: {
    dark: '#10100a',
    main: '#ffb000',
    light: '#fff0a8',
    accent: '#ff5e00'
  },
  hologram: {
    dark: '#041329',
    main: '#00cfff',
    light: '#d8ffff',
    accent: '#8b72ff'
  },
  quantum: {
    dark: '#10082a',
    main: '#a36bff',
    light: '#ead7ff',
    accent: '#ff5bdb'
  },
  neural: {
    dark: '#071b1b',
    main: '#00ffc6',
    light: '#c8fff1',
    accent: '#00aaff'
  }
};

function seedRandom(seed) {
  let h = 2166136261;

  for (let i = 0; i < String(seed).length; i++) {
    h ^= String(seed).charCodeAt(i);
    h = Math.imul(h, 16777619);
  }

  return function() {
    h += 0x6D2B79F5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ======================================================
// 6. 生成代码纹理
// ======================================================

function createFantasyTexture(baseHex, style, seed) {
  const palette = STYLE_PALETTES[style] || STYLE_PALETTES.matrix;
  const random = seedRandom(seed);

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;

  const ctx = canvas.getContext('2d');

  const gradient = ctx.createLinearGradient(0, 0, 1024, 512);
  gradient.addColorStop(0, palette.dark);
  gradient.addColorStop(0.5, baseHex);
  gradient.addColorStop(1, palette.dark);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 512);

  // 地貌噪声
  const image = ctx.getImageData(0, 0, 1024, 512);
  const pixels = image.data;
  const offset = random() * 100;

  for (let y = 0; y < 512; y += 2) {
    for (let x = 0; x < 1024; x += 2) {
      const n = fbm3(
        x * 0.018 + offset,
        y * 0.018,
        offset * 0.2
      );

      const index = (y * 1024 + x) * 4;
      const alpha = Math.floor(n * 65);

      pixels[index] += alpha * 0.1;
      pixels[index + 1] += alpha * 0.35;
      pixels[index + 2] += alpha * 0.5;
    }
  }

  ctx.putImageData(image, 0, 0);

  // 经纬度扫描网格
  ctx.strokeStyle = palette.main;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 1;

  for (let y = 0; y <= 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  for (let x = 0; x <= 1024; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  // 代码字符
  const chars = '01アイウエオ<>/{}[];:ABCDEF';
  ctx.font = '12px monospace';
  ctx.fillStyle = palette.light;
  ctx.globalAlpha = 0.75;

  for (let i = 0; i < 500; i++) {
    const x = random() * 1024;
    const y = random() * 512;
    const char = chars[Math.floor(random() * chars.length)];

    ctx.fillText(char, x, y);
  }

  // 电路线路
  ctx.globalAlpha = 0.8;
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2;

  for (let i = 0; i < 36; i++) {
    let x = random() * 1024;
    let y = random() * 512;

    ctx.beginPath();
    ctx.moveTo(x, y);

    for (let j = 0; j < 4; j++) {
      x += (random() - 0.5) * 110;
      y += (random() - 0.5) * 70;

      ctx.lineTo(x, y);
    }

    ctx.stroke();

    ctx.fillStyle = palette.light;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // 故障扫描条
  if (style === 'glitch') {
    for (let i = 0; i < 45; i++) {
      const y = random() * 512;
      const h = random() * 5 + 1;

      ctx.fillStyle = random() > 0.5
        ? palette.main
        : palette.accent;

      ctx.globalAlpha = 0.35;
      ctx.fillRect(random() * 600, y, random() * 500, h);
    }
  }

  // 全息亮带
  if (style === 'hologram' || style === 'quantum') {
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = palette.light;

    for (let i = 0; i < 20; i++) {
      const y = random() * 512;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y + (random() - 0.5) * 80);
      ctx.stroke();
    }
  }

  // 神经网络连接
  if (style === 'neural') {
    const nodes = [];

    for (let i = 0; i < 65; i++) {
      nodes.push({
        x: random() * 1024,
        y: random() * 512
      });
    }

    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = palette.accent;

    nodes.forEach((a, i) => {
      nodes.forEach((b, j) => {
        if (j <= i) return;

        const dx = a.x - b.x;
        const dy = a.y - b.y;

        if (dx * dx + dy * dy < 7500) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      });
    });

    ctx.fillStyle = palette.light;

    nodes.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

  return texture;
}

// ======================================================
// 7. 大气层
// ======================================================

function createAtmosphere(size, colorHex) {
  const geo = new THREE.SphereGeometry(size * 1.2, 48, 48);
  const glow = new THREE.Color(colorHex);

  const mat = new THREE.ShaderMaterial({
    vertexShader: [
      'varying vec3 vNormal;',
      'void main() {',
      'vNormal = normalize(normalMatrix * normal);',
      'gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\\n'),

    fragmentShader: [
      'varying vec3 vNormal;',
      'uniform vec3 uColor;',
      'void main() {',
      'float intensity = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);',
      'gl_FragColor = vec4(uColor, 1.0) * intensity;',
      '}'
    ].join('\\n'),

    uniforms: {
      uColor: { value: glow }
    },

    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false
  });

  return new THREE.Mesh(geo, mat);
}

// ======================================================
// 8. 星球生成器
// ======================================================

function createBandedPlanet(baseHex, size, seed, style) {
  const group = new THREE.Group();
  const palette = STYLE_PALETTES[style] || STYLE_PALETTES.matrix;

  // 点击检测区域
  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(size * 1.18, 32, 32),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false
    })
  );

  group.add(hit);

  // 纹理
  const texture = createFantasyTexture(
    baseHex, style, seed
  );

  // 主星球
  const geometry = new THREE.SphereGeometry(size, 96, 96);

  const material = new THREE.MeshStandardMaterial({
    map: texture,
    color: 0xffffff,
    roughness: 0.55,
    metalness: 0.28,
    emissive: new THREE.Color(palette.main),
    emissiveIntensity: 0.22
  });

  const planet = new THREE.Mesh(geometry, material);
  group.add(planet);

  // 表面数字网格
  const wireGeo = new THREE.WireframeGeometry(
    new THREE.SphereGeometry(size * 1.012, 24, 16)
  );

  const wireMaterial = new THREE.LineBasicMaterial({
    color: palette.main,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending
  });

  const wire = new THREE.LineSegments(wireGeo, wireMaterial);
  group.add(wire);

  // 能量节点
  const nodeCount = 260;
  const nodePositions = [];

  for (let i = 0; i < nodeCount; i++) {
    const y = 2 * Math.random() - 1;
    const theta = Math.random() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y) * size * 1.035;

    nodePositions.push(
      r * Math.cos(theta),
      y * size * 1.035,
      r * Math.sin(theta)
    );
  }

  const nodeGeo = new THREE.BufferGeometry();
  nodeGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(nodePositions, 3)
  );

  const nodeMaterial = new THREE.PointsMaterial({
    color: palette.light,
    size: size * 0.035,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const nodes = new THREE.Points(nodeGeo, nodeMaterial);
  group.add(nodes);

  // 全息能量环
  const ringGeo = new THREE.TorusGeometry(
    size * 1.28,
    size * 0.008,
    8,
    120
  );

  const ringMaterial = new THREE.MeshBasicMaterial({
    color: palette.accent,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending
  });

  const ring = new THREE.Mesh(ringGeo, ringMaterial);
  ring.rotation.x = Math.PI * 0.35;
  ring.rotation.y = Math.PI * 0.15;
  group.add(ring);

  // 第二道扫描环
  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(
      size * 1.38,
      size * 0.004,
      6,
      100
    ),
    new THREE.MeshBasicMaterial({
      color: palette.main,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending
    })
  );

  ring2.rotation.x = Math.PI * 0.7;
  group.add(ring2);

  // 大气层
  const atmosphere = createAtmosphere(size, palette.main);
  group.add(atmosphere);

  group.userData = {
    planet,
    wire,
    nodes,
    ring,
    ring2,
    material,
    baseEmissive: 0.22,
    hovered: false,
    phase: Math.random() * Math.PI * 2
  };

  return { group, hit };
}

// ======================================================
// 9. 粒子太阳
// ======================================================

const SUN_VERT = [
  'attribute float aSize;',
  'attribute vec4 aShift;',
  'varying vec3 vColor;',
  'uniform float uTime;',
  'uniform float uRadius;',
  'uniform vec3 uColorA;',
  'uniform vec3 uColorB;',
  'uniform float uPointSize;',
  'uniform float uScale;',
  'void main() {',
  'float t = uTime;',
  'float moveT = mod(aShift.x + aShift.z * t, 6.2831853);',
  'float moveS = mod(aShift.y + aShift.z * t, 6.2831853);',
  'vec3 p = position + vec3(cos(moveS) * sin(moveT), cos(moveT), sin(moveS) * sin(moveT)) * aShift.w;',
  'float d = clamp(length(position) / uRadius, 0.0, 1.0);',
  'vColor = mix(uColorA, uColorB, d);',
  'vec4 mv = modelViewMatrix * vec4(p, 1.0);',
  'gl_Position = projectionMatrix * mv;',
  'gl_PointSize = uPointSize * aSize * (uScale / max(0.1, -mv.z));',
  '}'
].join('\\n');

const SUN_FRAG = [
  'varying vec3 vColor;',
  'void main() {',
  'float d = length(gl_PointCoord - 0.5);',
  'float a = smoothstep(0.5, 0.1, d);',
  'if (a <= 0.0) discard;',
  'gl_FragColor = vec4(vColor, a);',
  '}'
].join('\\n');

function createParticleSun(radius, colorHex) {
  const count = 9000;

  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const shifts = new Float32Array(count * 4);

  const dir = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    dir.randomDirection().multiplyScalar(
      radius * (0.85 + Math.random() * 0.15)
    );

    positions[i * 3] = dir.x;
    positions[i * 3 + 1] = dir.y;
    positions[i * 3 + 2] = dir.z;

    sizes[i] = Math.random() * 1.5 + 0.5;

    shifts[i * 4] = Math.random() * Math.PI;
    shifts[i * 4 + 1] = Math.random() * Math.PI * 2;
    shifts[i * 4 + 2] = (Math.random() * 0.9 + 0.1) * 0.1;
    shifts[i * 4 + 3] = (Math.random() * 0.9 + 0.1) * radius * 0.1;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aShift', new THREE.BufferAttribute(shifts, 4));

  const base = new THREE.Color(colorHex);

  const uniforms = {
    uTime: { value: 0 },
    uRadius: { value: radius },
    uColorA: {
      value: base.clone().lerp(new THREE.Color('#ffffff'), 0.2)
    },
    uColorB: {
      value: base.clone().lerp(new THREE.Color('#000000'), 0.3)
    },
    uPointSize: { value: 0.15 },
    uScale: { value: 400 }
  };

  const points = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      vertexShader: SUN_VERT,
      fragmentShader: SUN_FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending
    })
  );

  points.userData.sunUniforms = uniforms;
  return points;
}

const sun = createParticleSun(2.5, '#ffaa00');
scene.add(sun);

// ======================================================
// 10. 土星
// ======================================================

function createSaturnTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b9a17c';
  ctx.fillRect(0, 0, 1024, 512);

  for (let i = 0; i < 65; i++) {
    const y = Math.random() * 512;
    const h = Math.random() * 15 + 4;

    ctx.fillStyle = 'rgba(75,55,35,' + Math.random() * 0.35 + ')';
    ctx.fillRect(0, y, 1024, h);
  }

  return new THREE.CanvasTexture(canvas);
}

function createRingTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;

  const ctx = canvas.getContext('2d');

  for (let i = 0; i < 1024; i++) {
    let alpha = Math.abs(Math.sin(i * 0.05)) * 0.5 + 0.1;
    if (Math.random() > 0.95) alpha = 0.02;

    ctx.fillStyle = 'rgba(220,210,190,' + alpha + ')';
    ctx.fillRect(i, 0, 1, 128);
  }

  return new THREE.CanvasTexture(canvas);
}

const saturn = new THREE.Mesh(
  new THREE.SphereGeometry(3, 64, 64),
  new THREE.MeshStandardMaterial({
    map: createSaturnTexture(),
    roughness: 0.8,
    metalness: 0.1
  })
);

saturn.position.set(-11, 1, 6);
saturn.rotation.z = 0.3;
saturn.rotation.x = 0.2;
scene.add(saturn);
saturn.add(createAtmosphere(3, '#e3d1a9'));

const ringGeo = new THREE.RingGeometry(4, 7, 128);
const ringPos = ringGeo.attributes.position;
const ringUv = ringGeo.attributes.uv;

for (let i = 0; i < ringPos.count; i++) {
  const x = ringPos.getX(i);
  const y = ringPos.getY(i);
  const r = Math.sqrt(x * x + y * y);
  ringUv.setXY(i, (r - 4) / 3, 0.5);
}

ringUv.needsUpdate = true;

const saturnRing = new THREE.Mesh(
  ringGeo,
  new THREE.MeshBasicMaterial({
    map: createRingTexture(),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.8,
    depthWrite: false
  })
);

saturnRing.rotation.x = Math.PI / 2;
saturn.add(saturnRing);

// ======================================================
// 11. 15 颗独立星球
// ======================================================

const planetsData = [
  {
    name: "哔哩哔哩",
    url: "https://bilibili.com",
    color: "#00a1d6",
    size: 0.9,
    x: 7, y: 3, z: 4,
    style: "hologram"
  },
  {
    name: "GitHub",
    url: "https://github.com/COOKIE-521-lover",
    color: "#ffffff",
    size: 0.7,
    x: -6, y: 5, z: -2,
    style: "matrix"
  },
  {
    name: "个人博客",
    url: "/blog",
    color: "#ff6600",
    size: 0.8,
    x: 5, y: -6, z: 7,
    style: "neural"
  },
  {
    name: "联系我",
    url: "mailto:test@test.com",
    color: "#2ecc71",
    size: 0.6,
    x: -8, y: -4, z: -5,
    style: "circuit"
  },
  {
    name: "关于我",
    url: "#",
    color: "#9b59b6",
    size: 1.0,
    x: 0, y: 9, z: -7,
    style: "quantum"
  },
  {
    name: "待探索",
    url: "",
    color: "#e91e63",
    size: 0.8,
    x: 10, y: -2, z: 8,
    style: "glitch"
  },
  {
    name: "待探索",
    url: "",
    color: "#03a9f4",
    size: 0.9,
    x: -3, y: 12, z: 4,
    style: "hologram"
  },
  {
    name: "待探索",
    url: "",
    color: "#ff9800",
    size: 0.7,
    x: 6, y: 8, z: -9,
    style: "circuit"
  },
  {
    name: "待探索",
    url: "",
    color: "#4caf50",
    size: 0.8,
    x: -12, y: -3, z: -4,
    style: "matrix"
  },
  {
    name: "待探索",
    url: "",
    color: "#ffc107",
    size: 0.6,
    x: 4, y: -11, z: -5,
    style: "neural"
  },
  {
    name: "待探索",
    url: "",
    color: "#673ab7",
    size: 0.9,
    x: -9, y: 2, z: 10,
    style: "quantum"
  },
  {
    name: "待探索",
    url: "",
    color: "#00bcd4",
    size: 0.7,
    x: 13, y: 4, z: -2,
    style: "glitch"
  },
  {
    name: "待探索",
    url: "",
    color: "#f44336",
    size: 0.8,
    x: -5, y: -9, z: 8,
    style: "circuit"
  },
  {
    name: "待探索",
    url: "",
    color: "#8bc34a",
    size: 0.6,
    x: 2, y: 6, z: 13,
    style: "matrix"
  },
  {
    name: "待探索",
    url: "",
    color: "#ff5722",
    size: 0.9,
    x: -14, y: 6, z: -6,
    style: "hologram"
  }
];

// ======================================================
// 12. 创建星球
// ======================================================

const planets = [];
const planetGroups = [];

planetsData.forEach((data, index) => {
  const { group, hit } = createBandedPlanet(
    data.color,
    data.size,
    data.name + '|' + data.color + '|' + index,
    data.style
  );

  group.position.set(data.x, data.y, data.z);

  hit.userData = {
    name: data.name,
    url: data.url,
    group,
    style: data.style
  };

  scene.add(group);
  planetGroups.push(group);
  planets.push(hit);
});

// ======================================================
// 13. 鼠标悬停与点击
// ======================================================

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const tooltip = document.getElementById('tooltip');

let hoveredGroup = null;
let mouseMoved = false;

window.addEventListener('mousemove', event => {
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  mouseMoved = true;

  tooltip.style.left = event.clientX + 16 + 'px';
  tooltip.style.top = event.clientY - 30 + 'px';
});

function updateHover() {
  if (!mouseMoved) return;

  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(planets);

  const nextGroup = intersects.length > 0
    ? intersects[0].object.userData.group
    : null;

  if (hoveredGroup !== nextGroup) {
    if (hoveredGroup) {
      hoveredGroup.userData.hovered = false;
    }

    hoveredGroup = nextGroup;

    if (hoveredGroup) {
      hoveredGroup.userData.hovered = true;
      const data = intersects[0].object.userData;

      tooltip.innerText =
        '◆ ' + data.name + '  //  ' + data.style.toUpperCase();

      tooltip.style.opacity = 1;
      tooltip.style.transform = 'translateY(0)';
      document.body.style.cursor = 'pointer';
    } else {
      tooltip.style.opacity = 0;
      tooltip.style.transform = 'translateY(8px)';
      document.body.style.cursor = 'default';
    }
  }
}

window.addEventListener('click', () => {
  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(planets);

  if (intersects.length > 0) {
    const url = intersects[0].object.userData.url;

    if (url && url !== '#') {
      window.open(url, '_blank');
    }
  }
});

// ======================================================
// 14. 动画
// ======================================================

const clock = new THREE.Clock();
let time = 0;

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  time += delta;

  // 星尘
  starMesh.rotation.y += delta * 0.012;
  starMesh.rotation.x += delta * 0.004;

  // 太阳
  sun.rotation.y += delta * 0.2;
  sun.userData.sunUniforms.uTime.value = time * Math.PI;
  sun.userData.sunUniforms.uScale.value =
    renderer.domElement.height * 0.5;

  // 土星
  saturn.rotation.y += delta * 0.15;

  // 星球
  planetGroups.forEach((group, index) => {
    const data = group.userData;

    group.rotation.y += delta * 0.12;
    group.position.y += Math.sin(time * 0.8 + index) * delta * 0.12;

    data.wire.rotation.y -= delta * 0.04;
    data.nodes.rotation.y += delta * 0.2;

    data.ring.rotation.z += delta * 0.3;
    data.ring2.rotation.z -= delta * 0.2;

    // 悬停时加强能量
    const target = data.hovered ? 0.85 : data.baseEmissive;

    data.material.emissiveIntensity +=
      (target - data.material.emissiveIntensity) * 0.12;

    data.wire.material.opacity +=
      ((data.hovered ? 0.65 : 0.25) - data.wire.material.opacity) * 0.12;

    data.ring.material.opacity +=
      ((data.hovered ? 0.95 : 0.5) - data.ring.material.opacity) * 0.12;

    data.nodes.material.opacity +=
      ((data.hovered ? 1 : 0.75) - data.nodes.material.opacity) * 0.12;
  });

  updateHover();

  controls.update();
  renderer.render(scene, camera);
}

// ======================================================
// 15. 窗口适配
// ======================================================

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

animate();
</script>
</body>
</html>
`;

    return new Response(html, {
      headers: {
        "content-type": "text/html;charset=UTF-8"
      }
    });
  },
};
