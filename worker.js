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
              renderer.toneMapping = THREE.ACESFilmicToneMapping; 
              document.body.appendChild(renderer.domElement);

              const controls = new OrbitControls(camera, renderer.domElement);
              controls.enableDamping = true;
              controls.dampingFactor = 0.05;
              controls.autoRotate = true; 
              controls.autoRotateSpeed = 0.3;
              controls.enableZoom = false; 
              controls.minDistance = 10;
              controls.maxDistance = 40;

              // --- 环境光照 ---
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

              // --- 核心高能效粒子生成函数 ---
              function createParticleTexture() {
                  const canvas = document.createElement('canvas');
                  canvas.width = 64; canvas.height = 64;
                  const ctx = canvas.getContext('2d');
                  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
                  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
                  gradient.addColorStop(0.2, 'rgba(255, 255, 255, 0.8)');
                  gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)');
                  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
                  ctx.fillStyle = gradient;
                  ctx.fillRect(0, 0, 64, 64);
                  return new THREE.CanvasTexture(canvas);
              }
              const particleTex = createParticleTexture();

              // 替换你代码里缺失的 createBandedPlanet
              function createBandedPlanet(baseHex, size, seed) {
                  const group = new THREE.Group();
                  
                  // 1. 基础发光球（提供实体质感）
                  const coreGeo = new THREE.SphereGeometry(size * 0.95, 32, 32);
                  const coreMat = new THREE.MeshStandardMaterial({
                      color: new THREE.Color(baseHex),
                      emissive: new THREE.Color(baseHex),
                      emissiveIntensity: 0.4,
                      roughness: 0.8,
                      transparent: true,
                      opacity: 0.8
                  });
                  group.add(new THREE.Mesh(coreGeo, coreMat));

                  // 2. 数千个高能粒子环（替代原来的条带，性能更好）
                  const pCount = 1500;
                  const pos = new Float32Array(pCount * 3);
                  const colors = new Float32Array(pCount * 3);
                  const baseColor = new THREE.Color(baseHex);
                  const lightColor = baseColor.clone().lerp(new THREE.Color('#ffffff'), 0.6);

                  for(let i=0; i < pCount; i++) {
                      const theta = Math.random() * Math.PI * 2;
                      const phi = Math.acos((Math.random() * 2) - 1);
                      const r = size * (1.0 + Math.random() * 0.3); // 粒子在球体表面外飘动
                      
                      pos[i*3] = r * Math.sin(phi) * Math.cos(theta);
                      pos[i*3+1] = r * Math.sin(phi) * Math.sin(theta);
                      pos[i*3+2] = r * Math.cos(phi);

                      const mixRatio = Math.random();
                      const c = baseColor.clone().lerp(lightColor, mixRatio);
                      colors[i*3] = c.r;
                      colors[i*3+1] = c.g;
                      colors[i*3+2] = c.b;
                  }

                  const pGeo = new THREE.BufferGeometry();
                  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
                  pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
                  
                  const pMat = new THREE.PointsMaterial({
                      size: size * 0.1,
                      map: particleTex,
                      vertexColors: true,
                      transparent: true,
                      opacity: 0.8,
                      depthWrite: false,
                      blending: THREE.AdditiveBlending
                  });

                  const particles = new THREE.Points(pGeo, pMat);
                  group.add(particles);

                  // 3. 用于射线检测的不可见球体
                  const hit = new THREE.Mesh(
                      new THREE.SphereGeometry(size * 1.2, 16, 16),
                      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
                  );
                  group.add(hit);

                  return { group, hit, particles };
              }

              // --- 生成太阳 ---
              const sunGeo = new THREE.SphereGeometry(2.5, 64, 64);
              const sunMat = new THREE.MeshStandardMaterial({ 
                  color: '#ffaa00',
                  emissive: '#ff5500',
                  emissiveIntensity: 1.5,
                  roughness: 0.4
              });
              const sun = new THREE.Mesh(sunGeo, sunMat);
              scene.add(sun);

              // --- 星球数据配置 ---
              const planetsData = [
                  { name: "哔哩哔哩", url: "https://bilibili.com", color: '#00a1d6', size: 0.9, x: 7, y: 3, z: 4 },
                  { name: "GitHub", url: "https://github.com/COOKIE-521-lover", color: '#ffffff', size: 0.7, x: -6, y: 5, z: -2 },
                  { name: "个人博客", url: "/blog", color: '#ff6600', size: 0.8, x: 5, y: -6, z: 7 },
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

              const planets = [];
              const planetGroups = [];
              const particleSystems = [];
              const raycaster = new THREE.Raycaster();
              const mouse = new THREE.Vector2();
              const tooltip = document.getElementById('tooltip');

              // 生成所有星球
              planetsData.forEach(data => {
                  const { group, hit, particles } = createBandedPlanet(data.color, data.size, data.name);
                  group.position.set(data.x, data.y, data.z);
                  hit.userData = { name: data.name, url: data.url };
                  scene.add(group);
                  planetGroups.push(group);
                  planets.push(hit);
                  particleSystems.push(particles);
              });

              // --- 生成土星及星环 ---
              function createSaturnTexture() {
                  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 512;
                  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#e3d1a9'; ctx.fillRect(0, 0, 1024, 512);
                  for (let i = 0; i < 50; i++) { const y = Math.random() * 512; ctx.fillStyle = \`rgba(180, 150, 100, \${Math.random() * 0.3})\`; ctx.fillRect(0, y, 1024, Math.random() * 20 + 5); }
                  return new THREE.CanvasTexture(canvas);
              }
              function createRingTexture() {
                  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 128;
                  const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, 1024, 128);
                  for (let i = 0; i < 1024; i++) { let a = Math.abs(Math.sin(i * 0.05)) * 0.5 + 0.1; if (Math.random() > 0.95) a = 0.02; ctx.fillStyle = \`rgba(220, 210, 190, \${a})\`; ctx.fillRect(i, 0, 1, 128); }
                  return new THREE.CanvasTexture(canvas);
              }
              const saturn = new THREE.Mesh(new THREE.SphereGeometry(3, 64, 64), new THREE.MeshStandardMaterial({ map: createSaturnTexture(), roughness: 0.8, metalness: 0.1 }));
              saturn.position.set(-11, 1, 6); saturn.rotation.z = 0.3; saturn.rotation.x = 0.2; scene.add(saturn);

              const ringGeo = new THREE.RingGeometry(4, 7, 128);
              const ringPos = ringGeo.attributes.position; const ringUv = ringGeo.attributes.uv;
              for (let i = 0; i < ringPos.count; i++) {
                  const rx = ringPos.getX(i), ry = ringPos.getY(i);
                  const r = Math.sqrt(rx * rx + ry * ry); ringUv.setXY(i, (r - 4) / (7 - 4), 0.5);
              }
              ringUv.needsUpdate = true;
              const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map: createRingTexture(), side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false }));
              ring.rotation.x = Math.PI / 2; saturn.add(ring);

              // --- 交互事件 ---
              window.addEventListener('mousemove', (event) => {
                  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
                  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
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
                  
                  sun.rotation.y += 0.002;
                  saturn.rotation.y += 0.003;
                  
                  planetGroups.forEach((planet, index) => {
                      planet.rotation.y += 0.01;
                      planet.position.y += Math.sin(time * 2 + index) * 0.005;
                  });

                  particleSystems.forEach((particles, index) => {
                      particles.rotation.y += 0.005 + index * 0.001;
                  });

                  controls.update();
                  renderer.render(scene, camera);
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
