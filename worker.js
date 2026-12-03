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

              // --- 宇宙星尘 ---
              const starGeometry = new THREE.BufferGeometry();
              const starCount = 3000;
              const posArray = new Float32Array(starCount * 3);
              for (let i = 0; i < starCount * 3; i++) {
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

              const dirLight = new THREE.DirectionalLight(0xfff5e6, 2);
              dirLight.position.set(5, 3, 5);
              scene.add(dirLight);
              const backLight = new THREE.DirectionalLight(0x4a7dff, 1.5);
              backLight.position.set(-5, -3, -5);
              scene.add(backLight);

              // --- GLSL 噪声库 ---
              const NOISE_GLSL = \`
                  float hash(vec3 p) {
                    p = fract(p * 0.3183099 + 0.1);
                    p *= 17.0;
                    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
                  }
                  float noise(vec3 x) {
                    vec3 i = floor(x);
                    vec3 f = fract(x);
                    f = f * f * (3.0 - 2.0 * f);
                    return mix(mix(mix(hash(i + vec3(0.0,0.0,0.0)), hash(i + vec3(1.0,0.0,0.0)), f.x),
                                   mix(hash(i + vec3(0.0,1.0,0.0)), hash(i + vec3(1.0,1.0,0.0)), f.x), f.y),
                               mix(mix(hash(i + vec3(0.0,0.0,1.0)), hash(i + vec3(1.0,0.0,1.0)), f.x),
                                   mix(hash(i + vec3(0.0,1.0,1.0)), hash(i + vec3(1.0,1.0,1.0)), f.x), f.y), f.z);
                  }
                  float fbm(vec3 p, int octaves) {
                    float v = 0.0;
                    float a = 0.5;
                    for (int i = 0; i < 6; i++) {
                      if (i >= octaves) break;
                      v += a * noise(p);
                      p *= 2.0;
                      a *= 0.5;
                    }
                    return v;
                  }
              \`;

              // --- 星球材质（ShaderMaterial） ---
              function createPlanetMaterial(baseHex, style, seedStr) {
                  const styleMap = { ocean: 0, crystal: 1, desert: 2, nebula: 3, forest: 4, lava: 5 };
                  const base = new THREE.Color(baseHex);

                  // 用字符串种子生成浮点种子
                  let h = 0;
                  for (let i = 0; i < seedStr.length; i++) h = (h * 31 + seedStr.charCodeAt(i)) >>> 0;
                  const seed = (h % 1000) / 1000 * 10.0;

                  return new THREE.ShaderMaterial({
                      uniforms: {
                          uColor: { value: base },
                          uStyle: { value: styleMap[style] !== undefined ? styleMap[style] : 0 },
                          uSeed: { value: seed },
                          uTime: { value: 0 }
                      },
                      vertexShader: \`
                          varying vec3 vPos;
                          varying vec3 vNormal;
                          void main() {
                            vPos = position;
                            vNormal = normalize(normalMatrix * normal);
                            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                          }
                      \`,
                      fragmentShader: NOISE_GLSL + \`
                          uniform vec3 uColor;
                          uniform float uSeed;
                          uniform float uTime;
                          uniform int uStyle;
                          varying vec3 vPos;
                          varying vec3 vNormal;

                          void main() {
                            vec3 p = normalize(vPos) * 3.0 + uSeed + uTime * 0.02;
                            float n = fbm(p, 5);
                            float n2 = fbm(p * 2.0 + 10.0, 3);

                            vec3 col = uColor;

                            if (uStyle == 0) { // ocean
                              vec3 deep = vec3(0.0, 0.1, 0.2);
                              vec3 mid  = vec3(0.0, 0.63, 0.84);
                              vec3 light = vec3(0.5, 1.0, 0.83);
                              float d = n;
                              col = d < 0.3 ? mix(deep, mid, d * 3.33)
                                  : d < 0.7 ? mix(mid, light, (d - 0.3) * 2.5)
                                            : mix(light, vec3(1.0), (d - 0.7) * 3.0);
                              col *= 0.8 + 0.2 * sin(p.x * 12.0 + n * 6.0);
                            } else if (uStyle == 1) { // crystal
                              vec3 c1 = vec3(0.3, 0.0, 0.6);
                              vec3 c2 = vec3(0.54, 0.17, 0.89);
                              vec3 c3 = vec3(0.87, 0.63, 0.87);
                              col = n < 0.3 ? mix(c1, c2, n * 3.33)
                                  : n < 0.6 ? mix(c2, c3, (n - 0.3) * 3.33)
                                            : mix(c3, vec3(1.0), (n - 0.6) * 2.5);
                              float edge = abs(sin(dot(p, vec3(20.0)) + n * 10.0));
                              col *= edge > 0.9 ? 1.2 : (edge > 0.7 ? 1.05 : 1.0);
                            } else if (uStyle == 2) { // desert
                              vec3 c1 = vec3(0.55, 0.27, 0.07);
                              vec3 c2 = vec3(0.8, 0.53, 0.0);
                              vec3 c3 = vec3(1.0, 0.84, 0.0);
                              col = n < 0.3 ? mix(c1, c2, n * 3.33)
                                  : n < 0.6 ? mix(c2, c3, (n - 0.3) * 3.33)
                                            : mix(c3, vec3(1.0), (n - 0.6) * 2.5);
                              col *= 0.85 + 0.3 * (0.5 + 0.5 * sin(p.y * 20.0 + n * 6.0));
                            } else if (uStyle == 3) { // nebula
                              vec3 c1 = vec3(0.29, 0.0, 0.51);
                              vec3 c2 = vec3(0.54, 0.17, 0.89);
                              vec3 c3 = vec3(1.0, 0.41, 0.71);
                              float m = n * 0.6 + n2 * 0.4;
                              col = m < 0.35 ? mix(c1, c2, m * 2.86)
                                  : m < 0.65 ? mix(c2, c3, (m - 0.35) * 3.33)
                                             : mix(c3, vec3(1.0), (m - 0.65) * 2.86);
                              col *= pow(n, 2.0) * 0.5 + 0.5;
                            } else if (uStyle == 4) { // forest
                              vec3 c1 = vec3(0.0, 0.39, 0.0);
                              vec3 c2 = vec3(0.13, 0.55, 0.13);
                              vec3 c3 = vec3(0.56, 0.93, 0.56);
                              col = n < 0.4 ? mix(c1, c2, n * 2.5)
                                  : n < 0.7 ? mix(c2, c3, (n - 0.4) * 3.33)
                                            : mix(c3, vec3(0.68, 1.0, 0.68), (n - 0.7) * 3.33);
                              col *= 0.9 + 0.1 * sin(p.x * 10.0 + n * 5.0);
                            } else { // lava
                              vec3 c1 = vec3(0.1, 0.0, 0.0);
                              vec3 c2 = vec3(0.55, 0.0, 0.0);
                              vec3 c3 = vec3(1.0, 0.27, 0.0);
                              vec3 c4 = vec3(1.0, 1.0, 0.0);
                              col = n < 0.4 ? mix(c1, c2, n * 2.5)
                                  : n < 0.7 ? mix(c2, c3, (n - 0.4) * 3.33)
                                            : mix(c3, c4, (n - 0.7) * 3.33);
                              float crack = abs(sin(dot(p, vec3(12.0, 8.0, 10.0)) + n * 10.0));
                              if (crack > 0.85) {
                                float glow = (crack - 0.85) * 6.67;
                                col = mix(col, vec3(1.0, 0.6, 0.0), glow);
                              }
                            }

                            // 基础方向光照
                            float diff = max(dot(vNormal, normalize(vec3(5.0, 3.0, 5.0))), 0.0);
                            col *= 0.4 + 0.6 * diff;
                            gl_FragColor = vec4(col, 1.0);
                          }
                      \`
                  });
              }

              // --- 大气辉光 ---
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

              // --- 新版 createBandedPlanet（保留，仅这一份） ---
              function createBandedPlanet(baseHex, size, seed, style) {
                  const group = new THREE.Group();

                  const hit = new THREE.Mesh(
                      new THREE.SphereGeometry(size * 1.1, 32, 32),
                      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
                  );
                  group.add(hit);

                  const geometry = new THREE.SphereGeometry(size, 96, 96);
                  const material = createPlanetMaterial(baseHex, style, seed);
                  const planet = new THREE.Mesh(geometry, material);
                  group.add(planet);

                  const atmosphere = createAtmosphere(size, baseHex);
                  group.add(atmosphere);

                  hit.userData.planetMaterial = material;

                  return { group, hit };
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

              // --- 15 颗星球配置（每颗独立风格） ---
              const planetsData = [
                  { name: "哔哩哔哩", url: "https://bilibili.com", style: 'ocean',   color: '#00a1d6', size: 0.9, x: 7, y: 3, z: 4 },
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

              const planets = [];
              const planetGroups = [];
              const planetMaterials = [];
              const raycaster = new THREE.Raycaster();
              const mouse = new THREE.Vector2();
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
                  scene.add(group);
                  planetGroups.push(group);
                  planets.push(hit);
                  planetMaterials.push(hit.userData.planetMaterial);
              });

              // --- 土星 ---
              const saturn = new THREE.Mesh(
                  new THREE.SphereGeometry(3, 64, 64),
                  new THREE.MeshStandardMaterial({ map: createSaturnTexture(), roughness: 0.8, metalness: 0.1 })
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
                  depthWrite: false
              });
              const ring = new THREE.Mesh(ringGeo, ringMat);
              ring.rotation.x = Math.PI / 2;
              saturn.add(ring);

              // --- 鼠标交互 ---
              window.addEventListener('mousemove', (event) => {
                  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
                  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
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
              function animate() {
                  requestAnimationFrame(animate);
                  time += 0.01;

                  starMesh.rotation.y = time * 0.05;
                  starMesh.rotation.x = time * 0.02;

                  sun.rotation.y += 0.002;
                  sun.userData.sunUniforms.uTime.value = time * Math.PI;
                  sun.userData.sunUniforms.uScale.value = renderer.domElement.height * 0.5;

                  saturn.rotation.y += 0.003;

                  planetGroups.forEach((planet, index) => {
                      planet.rotation.y += 0.01;
                      planet.position.y += Math.sin(time * 2 + index) * 0.005;
                  });

                  // 让星球表面纹理随时间缓慢流动
                  planetMaterials.forEach(mat => {
                      if (mat.uniforms && mat.uniforms.uTime) {
                          mat.uniforms.uTime.value = time;
                      }
                  });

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

    return new Response(html, { headers: { "content-type": "text/html;charset=UTF-8" } });
  },
};
