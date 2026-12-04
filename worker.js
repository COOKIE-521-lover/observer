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
  font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
  user-select: none;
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
  transition: opacity .2s ease, transform .2s ease;
  padding: 10px 16px;
  border: 1px solid rgba(0, 255, 255, .65);
  border-radius: 8px;
  color: #bfffff;
  background: rgba(2, 10, 25, .9);
  box-shadow: 0 0 22px rgba(0, 255, 255, .35), inset 0 0 10px rgba(0, 255, 255, .15);
  font-size: 13px;
  letter-spacing: 2px;
  backdrop-filter: blur(4px);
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
  color: rgba(160, 220, 255, .55);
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
// 3. 光照（增强宇宙昼夜明暗对比）
// ======================================================

// 较低的环境光，保留深邃的背光面阴影（Terminator 昼夜交界线）
scene.add(new THREE.AmbientLight(0x16243d, 0.35));

// 中心太阳主光源，赋予周围星球强烈的向阳面高光与背阳面深邃阴影
const pointLight = new THREE.PointLight(0xffddaa, 420, 120, 1.45);
pointLight.position.set(0, 0, 0);
scene.add(pointLight);

// 微弱的冷色星际补光，勾勒暗部轮廓而不破坏暗面质感
const rimLight = new THREE.DirectionalLight(0x284b7a, 0.45);
rimLight.position.set(-12, -8, -14);
scene.add(rimLight);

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
// 5. 六种赛博朋克星球风格调色板
// ======================================================

const STYLE_PALETTES = {
  matrix: {
    dark: '#020b07',
    mid: '#062618',
    main: '#00ff88',
    light: '#c8ffe2',
    accent: '#39ff14'
  },
  glitch: {
    dark: '#0c0312',
    mid: '#280a33',
    main: '#ff168c',
    light: '#ffc4f3',
    accent: '#00f6ff'
  },
  circuit: {
    dark: '#0d0904',
    mid: '#2b1c08',
    main: '#ffb000',
    light: '#fff2b2',
    accent: '#ff5e00'
  },
  hologram: {
    dark: '#030b18',
    mid: '#082242',
    main: '#00cfff',
    light: '#dcfaff',
    accent: '#8b72ff'
  },
  quantum: {
    dark: '#090418',
    mid: '#1c0f42',
    main: '#a36bff',
    light: '#efe0ff',
    accent: '#ff5bdb'
  },
  neural: {
    dark: '#030f10',
    mid: '#092b2c',
    main: '#00ffc6',
    light: '#d2fff5',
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
// 6. 生成星球表面：静态地貌基底 + 凹凸贴图 + 实时动态代码雨
// ======================================================

function createDynamicPlanetSystem(baseHex, style, seed) {
  const palette = STYLE_PALETTES[style] || STYLE_PALETTES.matrix;
  const random = seedRandom(seed);

  const W = 512;
  const H = 256;

  // 1) 离屏静态地貌层（行星地形、暗色基调、经纬网格与电路底纹）
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = W;
  baseCanvas.height = H;
  const baseCtx = baseCanvas.getContext('2d');

  // 2) 凹凸贴图（BumpMap）用于展现真实天体地表起伏
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bumpCtx = bumpCanvas.getContext('2d');

  // 混合星球自身色与深邃太空行星暗调
  const planetColor = new THREE.Color(baseHex);
  const darkSpaceColor = new THREE.Color(palette.dark);
  const midTint = planetColor.clone().lerp(darkSpaceColor, 0.58);

  const gradient = baseCtx.createLinearGradient(0, 0, W, H);
  gradient.addColorStop(0, palette.dark);
  gradient.addColorStop(0.5, '#' + midTint.getHexString());
  gradient.addColorStop(1, palette.dark);

  baseCtx.fillStyle = gradient;
  baseCtx.fillRect(0, 0, W, H);

  // 生成地貌噪声（同时写入底图与凹凸贴图）
  const baseImg = baseCtx.getImageData(0, 0, W, H);
  const bumpImg = bumpCtx.createImageData(W, H);
  const bPixels = baseImg.data;
  const hPixels = bumpImg.data;
  const offset = random() * 100;

  for (let y = 0; y < H; y++) {
    // 纬度极区压暗，增强球体真实感
    const lat = Math.abs((y / H) - 0.5) * 2;
    const polarShade = 1.0 - Math.pow(lat, 2.4) * 0.45;

    for (let x = 0; x < W; x++) {
      // 使用无缝环绕采样避免 3D 球面经度接缝
      const u = (x / W) * Math.PI * 2;
      const v = (y / H) * Math.PI;
      const nx = Math.cos(u) * Math.sin(v) * 2.4 + offset;
      const ny = Math.cos(v) * 2.4 + offset * 0.3;
      const nz = Math.sin(u) * Math.sin(v) * 2.4;

      const n = fbm3(nx, ny, nz, 4);
      const ridge = 1.0 - Math.abs(n * 2.0 - 1.0); // 山脊/峡谷纹理
      const elev = Math.pow(ridge, 1.5);

      const idx = (y * W + x) * 4;
      const tone = (0.45 + elev * 0.85) * polarShade;

      bPixels[idx] = Math.min(255, bPixels[idx] * tone + elev * 18);
      bPixels[idx + 1] = Math.min(255, bPixels[idx + 1] * tone + elev * 24);
      bPixels[idx + 2] = Math.min(255, bPixels[idx + 2] * tone + elev * 32);

      // 凹凸高度值
      const bumpVal = Math.floor(elev * 255);
      hPixels[idx] = bumpVal;
      hPixels[idx + 1] = bumpVal;
      hPixels[idx + 2] = bumpVal;
      hPixels[idx + 3] = 255;
    }
  }

  baseCtx.putImageData(baseImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  // 暗面微弱经纬扫描网格
  baseCtx.strokeStyle = palette.main;
  baseCtx.globalAlpha = 0.14;
  baseCtx.lineWidth = 1;

  for (let y = 0; y <= H; y += 32) {
    baseCtx.beginPath();
    baseCtx.moveTo(0, y);
    baseCtx.lineTo(W, y);
    baseCtx.stroke();
  }
  for (let x = 0; x <= W; x += 32) {
    baseCtx.beginPath();
    baseCtx.moveTo(x, 0);
    baseCtx.lineTo(x, H);
    baseCtx.stroke();
  }

  // 静态科技电路底纹
  baseCtx.globalAlpha = 0.32;
  baseCtx.strokeStyle = palette.accent;
  baseCtx.lineWidth = 1.2;
  for (let i = 0; i < 22; i++) {
    let cx = random() * W;
    let cy = random() * H;
    baseCtx.beginPath();
    baseCtx.moveTo(cx, cy);
    for (let j = 0; j < 3; j++) {
      cx += (random() - 0.5) * 70;
      cy += (random() - 0.5) * 45;
      baseCtx.lineTo(cx, cy);
    }
    baseCtx.stroke();
    baseCtx.fillStyle = palette.light;
    baseCtx.beginPath();
    baseCtx.arc(cx, cy, 1.8, 0, Math.PI * 2);
    baseCtx.fill();
  }
  baseCtx.globalAlpha = 1;

  // 3) 主动态 Canvas（每帧合成静态地貌 + 流动矩阵代码雨 + 风格动态特效）
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(baseCanvas, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  const bumpTexture = new THREE.CanvasTexture(bumpCanvas);
  bumpTexture.wrapS = THREE.RepeatWrapping;
  bumpTexture.wrapT = THREE.ClampToEdgeWrapping;

  // 初始化动态代码雨数据列
  const chars = '01アイウエオカキクケコサシスセソ<>/{}[];:0123456789ABCDEF';
  const colSpacing = 12;
  const colCount = Math.floor(W / colSpacing);
  const rainDrops = [];

  for (let i = 0; i < colCount; i++) {
    const len = 5 + Math.floor(random() * 9);
    const streamChars = [];
    for (let k = 0; k < len; k++) {
      streamChars.push(chars[Math.floor(random() * chars.length)]);
    }
    rainDrops.push({
      x: i * colSpacing + 2,
      y: random() * H,
      speed: 28 + random() * 52,
      length: len,
      chars: streamChars,
      mutateTimer: random() * 0.2
    });
  }

  // 每帧更新动态代码雨纹理的方法
  function updateTexture(delta, time, hovered) {
    // 1. 绘制暗色天体地貌底图
    ctx.globalAlpha = 1;
    ctx.drawImage(baseCanvas, 0, 0);

    // 悬停或 Matrix 风格时提升代码雨亮度与下落速率
    const isMatrix = style === 'matrix';
    const speedMult = (hovered ? 1.85 : 1.0) * (isMatrix ? 1.45 : 1.0);
    const alphaBoost = hovered ? 1.0 : (isMatrix ? 0.92 : 0.72);

    ctx.font = 'bold 10px monospace';
    ctx.textBaseline = 'top';

    for (let i = 0; i < rainDrops.length; i++) {
      const drop = rainDrops[i];
      drop.y += drop.speed * speedMult * delta;
      if (drop.y - drop.length * 10 > H) {
        drop.y = -Math.random() * 30;
      }

      // 随机刷新字符跳动
      drop.mutateTimer += delta;
      if (drop.mutateTimer > 0.14) {
        drop.mutateTimer = 0;
        const rIdx = Math.floor(Math.random() * drop.chars.length);
        drop.chars[rIdx] = chars[Math.floor(Math.random() * chars.length)];
      }

      for (let k = 0; k < drop.length; k++) {
        const charY = drop.y - k * 10;
        if (charY < -10 || charY > H) continue;

        const ratio = 1 - k / drop.length;
        if (k === 0) {
          // 发光头部字符
          ctx.fillStyle = palette.light;
          ctx.globalAlpha = Math.min(1, 0.95 * alphaBoost);
        } else {
          // 渐变拖尾字符
          ctx.fillStyle = k % 3 === 0 ? palette.accent : palette.main;
          ctx.globalAlpha = Math.pow(ratio, 1.4) * 0.8 * alphaBoost;
        }
        ctx.fillText(drop.chars[k], drop.x, charY);
      }
    }

    // 2. 纹理层专属风格动态特效
    if (style === 'matrix') {
      // 垂直全息扫描光幕
      const scanY = (time * 95) % H;
      const scanGrad = ctx.createLinearGradient(0, scanY - 22, 0, scanY + 4);
      scanGrad.addColorStop(0, 'rgba(0, 255, 136, 0)');
      scanGrad.addColorStop(1, 'rgba(180, 255, 216, 0.35)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = scanGrad;
      ctx.fillRect(0, scanY - 22, W, 26);
    } else if (style === 'glitch') {
      // 故障风格：随机水平切片位移与色差闪烁
      if (Math.sin(time * 13) > 0.55 || hovered) {
        const slices = hovered ? 6 : 3;
        for (let s = 0; s < slices; s++) {
          const sy = Math.random() * H;
          const sh = 3 + Math.random() * 10;
          const shiftX = (Math.random() - 0.5) * 28;
          ctx.globalAlpha = 0.85;
          ctx.drawImage(canvas, 0, sy, W, sh, shiftX, sy, W, sh);
          ctx.fillStyle = s % 2 === 0 ? palette.main : palette.accent;
          ctx.globalAlpha = 0.25;
          ctx.fillRect(0, sy, W, 2);
        }
      }
    } else if (style === 'hologram') {
      // 全息风格：上下往复扫描激光带
      const waveY = (Math.sin(time * 2.4) * 0.5 + 0.5) * H;
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = palette.light;
      ctx.fillRect(0, waveY - 2, W, 4);
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = palette.main;
      ctx.fillRect(0, waveY - 14, W, 28);
    }

    ctx.globalAlpha = 1;
    texture.needsUpdate = true;
  }

  // 初始渲染一帧
  updateTexture(0.016, 0, false);

  return { texture, bumpTexture, updateTexture };
}

// ======================================================
// 7. 大气层与菲涅尔霓虹边缘光
// ======================================================

function createAtmosphere(size, colorHex, power = 3.2, intensityScale = 0.85) {
  const geo = new THREE.SphereGeometry(size * 1.18, 48, 48);
  const glow = new THREE.Color(colorHex);

  const mat = new THREE.ShaderMaterial({
    vertexShader: [
      'varying vec3 vNormal;',
      'void main() {',
      '  vNormal = normalize(normalMatrix * normal);',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
].join('\\n'),

    fragmentShader: [
      'varying vec3 vNormal;',
      'uniform vec3 uColor;',
      'uniform float uPower;',
      'uniform float uIntensity;',
      'void main() {',
      '  float rim = clamp(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0, 1.0);',
      '  float intensity = pow(rim, uPower) * uIntensity;',
      '  gl_FragColor = vec4(uColor, 1.0) * intensity;',
      '}'
].join('\\n'),
    uniforms: {
      uColor: { value: glow },
      uPower: { value: power },
      uIntensity: { value: intensityScale }
    },

    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false
  });

  return new THREE.Mesh(geo, mat);
}

// ======================================================
// 8. 星球生成器（含真实天体明暗与六种风格专属 3D 动效）
// ======================================================

function createBandedPlanet(baseHex, size, seed, style) {
  const group = new THREE.Group();
  const palette = STYLE_PALETTES[style] || STYLE_PALETTES.matrix;
  const random = seedRandom(seed);

  // 点击检测区域
  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(size * 1.25, 24, 24),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false
    })
  );
  group.add(hit);

  // 动态纹理与凹凸贴图
  const { texture, bumpTexture, updateTexture } = createDynamicPlanetSystem(
    baseHex, style, seed
  );

  // 主星球（提高粗糙度、添加凹凸贴图、降低基础自发光以呈现真实宇宙昼夜明暗对比）
  const geometry = new THREE.SphereGeometry(size, 72, 72);
  const baseEmissive = 0.09; // 暗部仅保留微弱代码雨自发光，向阳面由太阳点光源照亮

  const material = new THREE.MeshStandardMaterial({
    map: texture,
    bumpMap: bumpTexture,
    bumpScale: size * 0.035,
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.18,
    emissive: new THREE.Color(palette.main),
    emissiveMap: texture,
    emissiveIntensity: baseEmissive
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
    opacity: 0.18,
    blending: THREE.AdditiveBlending
  });
  const wire = new THREE.LineSegments(wireGeo, wireMaterial);
  group.add(wire);

  // 能量节点
  const nodeCount = 220;
  const nodePositions = [];
  for (let i = 0; i < nodeCount; i++) {
    const y = 2 * Math.random() - 1;
    const theta = Math.random() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y) * size * 1.032;
    nodePositions.push(
      r * Math.cos(theta),
      y * size * 1.032,
      r * Math.sin(theta)
    );
  }
  const nodeGeo = new THREE.BufferGeometry();
  nodeGeo.setAttribute('position', new THREE.Float32BufferAttribute(nodePositions, 3));
  const nodeMaterial = new THREE.PointsMaterial({
    color: palette.light,
    size: size * 0.032,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const nodes = new THREE.Points(nodeGeo, nodeMaterial);
  group.add(nodes);

  // 全息能量环 1
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(size * 1.28, size * 0.008, 8, 120),
    new THREE.MeshBasicMaterial({
      color: palette.accent,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending
    })
  );
  ring.rotation.x = Math.PI * 0.35;
  ring.rotation.y = Math.PI * 0.15;
  group.add(ring);

  // 全息能量环 2
  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(size * 1.38, size * 0.004, 6, 100),
    new THREE.MeshBasicMaterial({
      color: palette.main,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending
    })
  );
  ring2.rotation.x = Math.PI * 0.7;
  group.add(ring2);

  // 大气层边缘霓虹辉光
  const atmosphere = createAtmosphere(size, palette.main, 3.3, 0.85);
  group.add(atmosphere);

  // ====================================================
  // 六种风格各自的专属 3D 组件
  // ====================================================
  const styleExtras = {};

  if (style === 'matrix') {
    // 矩阵风格：垂直数据流光柱粒子上升
    const mCount = 48;
    const mPos = new Float32Array(mCount * 3);
    const mAngles = new Float32Array(mCount);
    const mSpeeds = new Float32Array(mCount);
    for (let i = 0; i < mCount; i++) {
      mAngles[i] = random() * Math.PI * 2;
      mSpeeds[i] = 0.6 + random() * 1.2;
      const r = size * (1.06 + random() * 0.22);
      mPos[i * 3] = Math.cos(mAngles[i]) * r;
      mPos[i * 3 + 1] = (random() - 0.5) * size * 2.2;
      mPos[i * 3 + 2] = Math.sin(mAngles[i]) * r;
    }
    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    const mPoints = new THREE.Points(
      mGeo,
      new THREE.PointsMaterial({
        color: palette.accent,
        size: size * 0.055,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    group.add(mPoints);
    styleExtras.matrixPoints = mPoints;
    styleExtras.matrixSpeeds = mSpeeds;
  }

  if (style === 'glitch') {
    // 故障风格：青品色差残影线框层，周期性错位抖动
    const glitchGhost = new THREE.LineSegments(
      wireGeo,
      new THREE.LineBasicMaterial({
        color: palette.accent,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending
      })
    );
    group.add(glitchGhost);
    styleExtras.glitchGhost = glitchGhost;
    styleExtras.glitchTimer = random() * 5;
  }

  if (style === 'circuit') {
    // 电路风格：沿轨道高速穿梭的电弧能量脉冲珠
    const pulses = [];
    for (let p = 0; p < 4; p++) {
      const pulseMesh = new THREE.Mesh(
        new THREE.SphereGeometry(size * 0.042, 8, 8),
        new THREE.MeshBasicMaterial({
          color: p % 2 === 0 ? palette.light : palette.accent,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending
        })
      );
      group.add(pulseMesh);
      pulses.push({
        mesh: pulseMesh,
        radius: p < 2 ? size * 1.28 : size * 1.38,
        speed: (p < 2 ? 2.2 : -2.8) * (p % 2 === 0 ? 1 : 1.2),
        offset: (p * Math.PI) / 2,
        isOuter: p >= 2
      });
    }
    styleExtras.circuitPulses = pulses;
  }

  if (style === 'hologram') {
    // 全息风格：上下往复扫描的激光全息环平面
    const scanDisc = new THREE.Mesh(
      new THREE.RingGeometry(size * 0.98, size * 1.36, 64),
      new THREE.MeshBasicMaterial({
        color: palette.main,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    scanDisc.rotation.x = Math.PI / 2;
    group.add(scanDisc);
    styleExtras.scanDisc = scanDisc;
  }

  if (style === 'quantum') {
    // 量子风格：多倾角高速电子轨道与量子跃迁粒子
    const electrons = [];
    const orbitConfigs = [
      { rx: 0.4, ry: 0.8, rz: 0.2, speed: 3.1, color: palette.accent },
      { rx: -0.6, ry: 0.3, rz: 0.9, speed: -3.6, color: palette.light },
      { rx: 1.1, ry: -0.5, rz: 0.4, speed: 2.7, color: palette.main }
    ];
    orbitConfigs.forEach((cfg, idx) => {
      const pivot = new THREE.Group();
      pivot.rotation.set(cfg.rx, cfg.ry, cfg.rz);
      const eMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(size * 0.055, 0),
        new THREE.MeshBasicMaterial({
          color: cfg.color,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending
        })
      );
      pivot.add(eMesh);
      group.add(pivot);
      electrons.push({
        pivot,
        mesh: eMesh,
        radius: size * (1.22 + idx * 0.1),
        speed: cfg.speed,
        phase: idx * 2.1
      });
    });
    styleExtras.electrons = electrons;
  }

  if (style === 'neural') {
    // 神经风格：外部突触脉冲光晕波浪
    const synapseCount = 18;
    const synapses = [];
    for (let s = 0; s < synapseCount; s++) {
      const phi = Math.acos(2 * random() - 1);
      const theta = random() * Math.PI * 2;
      const r = size * 1.06;
      const sMesh = new THREE.Mesh(
        new THREE.SphereGeometry(size * 0.032, 6, 6),
        new THREE.MeshBasicMaterial({
          color: palette.light,
          transparent: true,
          opacity: 0.2,
          blending: THREE.AdditiveBlending
        })
      );
      sMesh.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
      group.add(sMesh);
      synapses.push({
        mesh: sMesh,
        phase: phi * 3.0 + theta
      });
    }
    styleExtras.synapses = synapses;
  }

  group.userData = {
    planet,
    wire,
    nodes,
    ring,
    ring2,
    atmosphere,
    material,
    style,
    size,
    palette,
    baseEmissive,
    hovered: false,
    phase: Math.random() * Math.PI * 2,
    updateTexture,
    styleExtras,
    texTimer: Math.random() * 0.05 // 错峰更新纹理，保证 60fps 流畅度
  };

  return { group, hit };
}

// ======================================================
// 9. 粒子太阳（严格保留原有效果）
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
  '  float t = uTime;',
  '  float moveT = mod(aShift.x + aShift.z * t, 6.2831853);',
  '  float moveS = mod(aShift.y + aShift.z * t, 6.2831853);',
  '  vec3 p = position + vec3(cos(moveS) * sin(moveT), cos(moveT), sin(moveS) * sin(moveT)) * aShift.w;',
  '  float d = clamp(length(position) / uRadius, 0.0, 1.0);',
  '  vColor = mix(uColorA, uColorB, d);',
  '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
  '  gl_Position = projectionMatrix * mv;',
  '  gl_PointSize = uPointSize * aSize * (uScale / max(0.1, -mv.z));',
  '}'
].join('\\n');

const SUN_FRAG = [
  'varying vec3 vColor;',
  'void main() {',
  '  float d = length(gl_PointCoord - 0.5);',
  '  float a = smoothstep(0.5, 0.1, d);',
  '  if (a <= 0.0) discard;',
  '  gl_FragColor = vec4(vColor, a);',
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
// 10. 土星（严格保留原有效果）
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
saturn.add(createAtmosphere(3, '#e3d1a9', 3.0, 0.95));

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
// 11. 15 颗独立星球数据（严格保留位置、名称与链接）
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
    url: "https://blog.wsh.observer/",
    color: "#ff6600",
    size: 0.8,
    x: 5, y: -6, z: 7,
    style: "neural"
  },
  {
    name: "联系我",
    url: "https://special-days-318537.framer.app/",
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
    name: "cloudflare",
    url: "https://www.cloudflare.com/",
    color: "#03a9f4",
    size: 0.9,
    x: -3, y: 12, z: 4,
    style: "hologram"
  },
  {
    name: "大肥鱼",
    url: "https://chat.deepseek.com/",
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
  group.userData.index = index;
  group.userData.baseY = data.y;

  hit.userData = {
    name: data.name,
    url: data.url,
    group,
    style: data.style,
    index
  };

  scene.add(group);
  planetGroups.push(group);
  planets.push(hit);
});

// ======================================================
// 13. 15 颗星球之间的流动数据连接网络
// ======================================================

const dataLinks = [];
const linkPairs = new Set();

function addLinkPair(i, j, isBackbone = false) {
  if (i === j) return;
  const key = i < j ? (i + '-' + j) : (j + '-' + i);
  if (linkPairs.has(key)) return;
  linkPairs.add(key);

  const groupA = planetGroups[i];
  const groupB = planetGroups[j];
  const colorA = new THREE.Color(STYLE_PALETTES[groupA.userData.style].main);
  const colorB = new THREE.Color(STYLE_PALETTES[groupB.userData.style].main);

  // 构建 36 段动态顶点色贝塞尔弧线
  const segments = 36;
  const lineGeo = new THREE.BufferGeometry();
  const positions = new Float32Array((segments + 1) * 3);
  const colors = new Float32Array((segments + 1) * 3);
  lineGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  lineGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const lineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: isBackbone ? 0.34 : 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const lineMesh = new THREE.Line(lineGeo, lineMat);
  scene.add(lineMesh);

  // 每条链路配备 3 颗双向/单向穿梭的数据流能量脉冲粒子
  const pulseCount = 3;
  const pulseGeo = new THREE.BufferGeometry();
  const pulsePos = new Float32Array(pulseCount * 3);
  const pulseCol = new Float32Array(pulseCount * 3);
  pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePos, 3));
  pulseGeo.setAttribute('color', new THREE.BufferAttribute(pulseCol, 3));

  const pulseMat = new THREE.PointsMaterial({
    size: isBackbone ? 0.24 : 0.19,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const pulsePoints = new THREE.Points(pulseGeo, pulseMat);
  scene.add(pulsePoints);

  const pulses = [];
  for (let p = 0; p < pulseCount; p++) {
    pulses.push({
      t: p / pulseCount,
      speed: (0.22 + Math.random() * 0.25) * (p % 2 === 0 ? 1 : -1)
    });
  }

  // 弧线向外拱起的法向偏移量（避开中心太阳）
  const archOffset = (isBackbone ? 2.6 : 1.5) + Math.random() * 1.2;

  dataLinks.push({
    i,
    j,
    groupA,
    groupB,
    colorA,
    colorB,
    lineMesh,
    lineGeo,
    lineMat,
    pulsePoints,
    pulseGeo,
    pulseMat,
    pulses,
    segments,
    archOffset,
    baseOpacity: isBackbone ? 0.34 : 0.24,
    basePulseSize: isBackbone ? 0.24 : 0.19,
    energyLevel: 0
  });
}

// 1) 为每颗星球连接最近的 2 颗邻近星球，形成密集星际拓扑网
for (let i = 0; i < planetGroups.length; i++) {
  const distances = [];
  for (let j = 0; j < planetGroups.length; j++) {
    if (i === j) continue;
    const d = planetGroups[i].position.distanceTo(planetGroups[j].position);
    distances.push({ j, d });
  }
  distances.sort((a, b) => a.d - b.d);
  addLinkPair(i, distances[0].j, false);
  addLinkPair(i, distances[1].j, false);
}

// 2) 添加核心节点之间的跨星系主干高速链路
const backbonePairs = [
  [0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [0, 7], [4, 6], [5, 11], [10, 13]
];
backbonePairs.forEach(([a, b]) => addLinkPair(a, b, true));

// 复用的临时向量，避免每帧产生 GC 垃圾
const _mid = new THREE.Vector3();
const _ctrl = new THREE.Vector3();
const _pt = new THREE.Vector3();
const _tmpColor = new THREE.Color();
const _white = new THREE.Color('#ffffff');

function updateDataLinks(delta, hoveredIndex) {
  for (let k = 0; k < dataLinks.length; k++) {
    const link = dataLinks[k];
    const isConnected = hoveredIndex !== null && (link.i === hoveredIndex || link.j === hoveredIndex);

    // 平滑插值能量激活等级（0 = 常规，1 = 悬停高能）
    const targetEnergy = isConnected ? 1.0 : 0.0;
    link.energyLevel += (targetEnergy - link.energyLevel) * 0.14;
    const e = link.energyLevel;

    const pA = link.groupA.position;
    const pB = link.groupB.position;

    // 计算二次贝塞尔控制点（沿远离原点方向外拱，绕开太阳）
    _mid.addVectors(pA, pB).multiplyScalar(0.5);
    if (_mid.lengthSq() < 0.01) {
      _mid.set(0, 1, 0);
    } else {
      _mid.normalize();
    }
    _ctrl.addVectors(pA, pB).multiplyScalar(0.5).addScaledVector(_mid, link.archOffset);

    const posArr = link.lineGeo.attributes.position.array;
    const colArr = link.lineGeo.attributes.color.array;

    for (let s = 0; s <= link.segments; s++) {
      const t = s / link.segments;
      const invT = 1 - t;

      // 二次贝塞尔曲线公式
      const x = invT * invT * pA.x + 2 * invT * t * _ctrl.x + t * t * pB.x;
      const y = invT * invT * pA.y + 2 * invT * t * _ctrl.y + t * t * pB.y;
      const z = invT * invT * pA.z + 2 * invT * t * _ctrl.z + t * t * pB.z;

      const idx = s * 3;
      posArr[idx] = x;
      posArr[idx + 1] = y;
      posArr[idx + 2] = z;

      // 渐变颜色 + 悬停时向高亮白光过渡
      _tmpColor.copy(link.colorA).lerp(link.colorB, t);
      if (e > 0.01) {
        _tmpColor.lerp(_white, e * 0.45);
      }
      colArr[idx] = _tmpColor.r;
      colArr[idx + 1] = _tmpColor.g;
      colArr[idx + 2] = _tmpColor.b;
    }

    link.lineGeo.attributes.position.needsUpdate = true;
    link.lineGeo.attributes.color.needsUpdate = true;

    // 悬停时连线透明度大幅提升
    link.lineMat.opacity = link.baseOpacity + e * 0.62;

    // 更新流动数据粒子脉冲
    const pPosArr = link.pulseGeo.attributes.position.array;
    const pColArr = link.pulseGeo.attributes.color.array;
    const speedBoost = 1.0 + e * 2.4; // 悬停时数据流速提升 3.4 倍

    for (let p = 0; p < link.pulses.length; p++) {
      const pulse = link.pulses[p];
      pulse.t += pulse.speed * speedBoost * delta;
      if (pulse.t > 1) pulse.t -= 1;
      if (pulse.t < 0) pulse.t += 1;

      const t = pulse.t;
      const invT = 1 - t;

      const idx = p * 3;
      pPosArr[idx] = invT * invT * pA.x + 2 * invT * t * _ctrl.x + t * t * pB.x;
      pPosArr[idx + 1] = invT * invT * pA.y + 2 * invT * t * _ctrl.y + t * t * pB.y;
      pPosArr[idx + 2] = invT * invT * pA.z + 2 * invT * t * _ctrl.z + t * t * pB.z;

      _tmpColor.copy(link.colorA).lerp(link.colorB, t).lerp(_white, 0.4 + e * 0.55);
      pColArr[idx] = _tmpColor.r;
      pColArr[idx + 1] = _tmpColor.g;
      pColArr[idx + 2] = _tmpColor.b;
    }

    link.pulseGeo.attributes.position.needsUpdate = true;
    link.pulseGeo.attributes.color.needsUpdate = true;
    link.pulseMat.size = link.basePulseSize * (1.0 + e * 0.95);
  }
}

// ======================================================
// 14. 鼠标悬停与点击（严格保留原有交互与提示框逻辑）
// ======================================================

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const tooltip = document.getElementById('tooltip');

let hoveredGroup = null;
let hoveredIndex = null;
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
      hoveredIndex = hoveredGroup.userData.index;
      const data = intersects[0].object.userData;

      tooltip.innerText =
        '◆ ' + data.name + '  //  ' + data.style.toUpperCase();

      tooltip.style.opacity = 1;
      tooltip.style.transform = 'translateY(0)';
      document.body.style.cursor = 'pointer';
    } else {
      hoveredIndex = null;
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
// 15. 主动画循环（含六种风格专属动画）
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

  // 15 颗独立星球动画
  planetGroups.forEach((group, index) => {
    const data = group.userData;
    const isHov = data.hovered;

    // 悬停时自转加快，增强交互反馈
    const spinMult = isHov ? 2.2 : 1.0;
    group.rotation.y += delta * 0.12 * spinMult;
    group.position.y = data.baseY + Math.sin(time * 0.8 + index) * 0.25;

    data.wire.rotation.y -= delta * 0.04 * spinMult;
    data.nodes.rotation.y += delta * 0.18 * spinMult;

    data.ring.rotation.z += delta * 0.3 * spinMult;
    data.ring2.rotation.z -= delta * 0.2 * spinMult;

    // 更新离屏 Canvas 动态代码雨（约 30fps 节流更新，兼顾丝滑与性能）
    data.texTimer += delta;
    const refreshInterval = isHov ? 0.022 : 0.036;
    if (data.texTimer >= refreshInterval) {
      data.updateTexture(data.texTimer, time, isHov);
      data.texTimer = 0;
    }

    // 悬停时加强星球整体能量（保持非悬停时的真实宇宙明暗对比）
    const targetEmissive = isHov ? 0.62 : data.baseEmissive;
    data.material.emissiveIntensity +=
      (targetEmissive - data.material.emissiveIntensity) * 0.12;

    data.wire.material.opacity +=
      ((isHov ? 0.65 : 0.18) - data.wire.material.opacity) * 0.12;

    data.ring.material.opacity +=
      ((isHov ? 0.95 : 0.42) - data.ring.material.opacity) * 0.12;

    data.nodes.material.opacity +=
      ((isHov ? 1.0 : 0.68) - data.nodes.material.opacity) * 0.12;

    // 大气层边缘辉光随悬停呼吸增强
    const targetAtmo = isHov ? 1.55 : 0.85;
    data.atmosphere.material.uniforms.uIntensity.value +=
      (targetAtmo - data.atmosphere.material.uniforms.uIntensity.value) * 0.12;

    // ==================================================
    // 六种风格各自的专属 3D 动画
    // ==================================================
    const extras = data.styleExtras;

    if (data.style === 'matrix' && extras.matrixPoints) {
      // 1. MATRIX：垂直数字光粒持续上升流
      const posArr = extras.matrixPoints.geometry.attributes.position.array;
      const speeds = extras.matrixSpeeds;
      const limitY = data.size * 1.15;
      for (let i = 0; i < speeds.length; i++) {
        posArr[i * 3 + 1] += speeds[i] * delta * (isHov ? 1.9 : 1.0);
        if (posArr[i * 3 + 1] > limitY) {
          posArr[i * 3 + 1] = -limitY;
        }
      }
      extras.matrixPoints.geometry.attributes.position.needsUpdate = true;
    }

    if (data.style === 'glitch' && extras.glitchGhost) {
      // 2. GLITCH：周期性随机高频水平错位抖动与色差残影闪烁
      extras.glitchTimer += delta;
      const trigger = Math.sin(time * 17 + index) > 0.82 || (isHov && Math.sin(time * 31) > 0.2);
      if (trigger) {
        const jitter = data.size * (isHov ? 0.085 : 0.05);
        extras.glitchGhost.position.set(
          (Math.random() - 0.5) * jitter * 2,
          (Math.random() - 0.5) * jitter,
          (Math.random() - 0.5) * jitter * 2
        );
        extras.glitchGhost.material.opacity = isHov ? 0.75 : 0.48;
      } else {
        extras.glitchGhost.position.set(0, 0, 0);
        extras.glitchGhost.material.opacity *= 0.7;
      }
    }

    if (data.style === 'circuit' && extras.circuitPulses) {
      // 3. CIRCUIT：双环反向加速 + 电弧脉冲珠沿轨道高速穿梭
      data.ring.rotation.z += delta * 0.35;
      data.ring2.rotation.z -= delta * 0.45;
      extras.circuitPulses.forEach(p => {
        const angle = time * p.speed * (isHov ? 1.8 : 1.0) + p.offset;
        const targetRing = p.isOuter ? data.ring2 : data.ring;
        p.mesh.position.set(
          Math.cos(angle) * p.radius,
          Math.sin(angle) * p.radius,
          0
        ).applyEuler(targetRing.rotation);
        p.mesh.scale.setScalar(isHov ? 1.5 : 1.0);
      });
    }

    if (data.style === 'hologram' && extras.scanDisc) {
      // 4. HOLOGRAM：全息激光扫描平面上下往复扫过星球 + 信号微闪烁
      const scanWave = Math.sin(time * 2.4 + index);
      extras.scanDisc.position.y = scanWave * data.size * 1.05;
      const discScale = Math.sqrt(Math.max(0.15, 1.15 - scanWave * scanWave * 0.75));
      extras.scanDisc.scale.set(discScale, discScale, 1);
      extras.scanDisc.material.opacity = (isHov ? 0.55 : 0.28) * (0.75 + 0.25 * Math.sin(time * 24));
    }

    if (data.style === 'quantum' && extras.electrons) {
      // 5. QUANTUM：多倾角电子高速轨道运行与相位跃迁
      const corePulse = 1.0 + Math.sin(time * 4.5 + index) * 0.025;
      data.planet.scale.setScalar(corePulse);
      extras.electrons.forEach(el => {
        const t = time * el.speed * (isHov ? 1.7 : 1.0) + el.phase;
        // 量子轨道半径微幅跃迁
        const jumpR = el.radius * (1.0 + Math.sin(t * 3.0) * 0.06);
        el.mesh.position.set(
          Math.cos(t) * jumpR,
          0,
          Math.sin(t) * jumpR
        );
        el.mesh.rotation.y += delta * 4;
        el.mesh.scale.setScalar(isHov ? 1.45 : 1.0);
      });
    }

    if (data.style === 'neural' && extras.synapses) {
      // 6. NEURAL：突触节点波浪式点亮脉冲与有机呼吸律动
      const breath = 1.0 + Math.sin(time * 2.2 + index) * 0.02;
      data.planet.scale.setScalar(breath);
      extras.synapses.forEach(syn => {
        const wave = Math.pow(Math.sin(time * 3.5 - syn.phase) * 0.5 + 0.5, 3.0);
        syn.mesh.material.opacity = 0.12 + wave * (isHov ? 0.88 : 0.65);
        syn.mesh.scale.setScalar(0.7 + wave * (isHov ? 1.1 : 0.65));
      });
    }
  });

  updateHover();
  updateDataLinks(delta, hoveredIndex);

  controls.update();
  renderer.render(scene, camera);
}

// ======================================================
// 16. 窗口适配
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
