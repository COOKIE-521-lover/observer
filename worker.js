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
              controls.enableZoom = false;
              controls.minDistance = 10;
              controls.maxDistance = 40;

              // --- 光照 ---
              const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
              scene.add(ambientLight);
              const pointLight = new THREE.PointLight(0xffffff, 500, 100);
              pointLight.position.set(0, 0, 0);
              scene.add(pointLight);
              
              const dirLight = new THREE.DirectionalLight(0xfff5e6, 2);
              dirLight.position.set(5, 3, 5);
              scene.add(dirLight);
              const backLight = new THREE.DirectionalLight(0x4a7dff, 1.5);
              backLight.position.set(-5, -3, -5);
              scene.add(backLight);

              // --- 用 Canvas 画一个圆形的发光粒子贴图 ---
              function createParticleTexture() {
                  const canvas = document.createElement('canvas');
                  canvas.width = 64; canvas.height = 64;
                  const ctx = canvas.getContext('2d');
                  // 渐变光晕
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

              // --- 生成带粒子星尘的星球 ---
              function createParticlePlanet(color, size) {
                  const group = new THREE.Group();
                  
                  // 1. 星球发光本体
                  const geo = new THREE.SphereGeometry(size, 64, 64);
                  const mat = new THREE.MeshStandardMaterial({
                      color: new THREE.Color(color),
                      roughness: 0.1, // 表面光滑
                      metalness: 0.9, // 强烈的金属反光质感
                      emissive: new THREE.Color(color),
                      emissiveIntensity: 0.4
                  });
                  const sphere = new THREE.Mesh(geo, mat);
                  group.add(sphere);

                  // 2. 外围能量光晕
                  const glowGeo = new THREE.SphereGeometry(size * 1.08, 32, 32);
                  const glowMat = new THREE.MeshBasicMaterial({
                      color: new THREE.Color(color),
                      transparent: true,
                      opacity: 0.15,
                      side: THREE.BackSide 
                  });
                  const glow = new THREE.Mesh(glowGeo, glowMat);
                  group.add(glow);

                  // 3. 华丽粒子星环（散布在星球表面）
                  const particlesCount = 2000;
                  const positions = new Float32Array(particlesCount * 3);
                  const colors = new Float32Array(particlesCount * 3);
                  const colorObj = new THREE.Color(color);
                  
                  for(let i=0; i < particlesCount; i++) {
                      // 用球面坐标随机撒点
                      const theta = Math.random() * Math.PI * 2;
                      const phi = Math.acos((Math.random() * 2) - 1);
                      // 半径在 1.05 到 1.4 倍之间随机，形成星尘光环
                      const r = size * (1.05 + Math.random() * 0.35);
                      
                      positions[i*3] = r * Math.sin(phi) * Math.cos(theta);
                      positions[i*3+1] = r * Math.sin(phi) * Math.sin(theta);
                      positions[i*3+2] = r * Math.cos(phi);

                      // 颜色稍微做点明暗变化
                      const lightness = 0.5 + Math.random() * 0.5;
                      colors[i*3] = colorObj.r * lightness;
                      colors[i*3+1] = colorObj.g * lightness;
                      colors[i*3+2] = colorObj.b * lightness;
                  }

                  const pGeo = new THREE.BufferGeometry();
                  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
                  pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
                  
                  const pMat = new THREE.PointsMaterial({
                      size: size * 0.12,
                      map: particleTex, // 使用发光贴图
                      vertexColors: true,
                      transparent: true,
                      opacity: 0.8,
                      depthWrite: false,
                      blending: THREE.AdditiveBlending // 叠加发光模式
                  });

                  const particles = new THREE.Points(pGeo, pMat);
                  group.add(particles);

                  // 鼠标命中球
                  const hit = new THREE.Mesh(
                      new THREE.SphereGeometry(size * 1.5, 16, 16),
                      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
                  );
                  group.add(hit);

                  return { group, hit, particles };
              }

              // --- 中心的太阳 ---
              const sun = createParticlePlanet('#ffaa00', 2.5);
              scene.add(sun.group);

              // --- 星球数据配置 ---
              const planetsData = [
                  { name: "哔哩哔哩", url: "https://bilibili.com", color: '#00a1d6', size: 0.9, x: 7, y: 3, z: 4 },
                  { name: "GitHub", url: "https://github.com/COOKIE-521-lover", color: '#ffffff', size: 0.7, x: -6, y: 5, z: -2 },
                  { name: "个人博客", url: "/blog", color: '#ff6600', size: 0.8, x: 5, y: -6, z: 7 },
                  { name: "联系我", url: "mailto:test@test.com", color: '#2ecc71', size: 0.6, x: -8, y: -4, z: -5 },
                  { name: "关于我", url: "#", color: '#9b59b6', size: 1.0, x: 0, y: 9, z: -7 }
              ];

              const planets = [];
              const planetGroups = [];
              const particlesList = [];
              const raycaster = new THREE.Raycaster();
              const mouse = new THREE.Vector2();
              const tooltip = document.getElementById('tooltip');

              planetsData.forEach(data => {
                  const ball = createParticlePlanet(data.color, data.size);
                  ball.group.position.set(data.x, data.y, data.z);
                  ball.hit.userData = { name: data.name, url: data.url };
                  scene.add(ball.group);
                  planetGroups.push(ball.group);
                  planets.push(ball.hit);
                  particlesList.push(ball.particles);
              });

              // --- 土星本体 ---
              function createSaturnTexture() {
                  const canvas = document.createElement('canvas');
                  canvas.width = 1024; canvas.height = 512;
                  const ctx = canvas.getContext('2d');
                  ctx.fillStyle = '#e3d1a9'; ctx.fillRect(0, 0, 1024, 512);
                  for (let i = 0; i < 80; i++) {
                      const y = Math.random() * 512;
                      const height = Math.random() * 20 + 5;
                      const opacity = Math.random() * 0.4;
                      ctx.fillStyle = \`rgba(180, 150, 100, \${opacity})\`;
                      ctx.fillRect(0, y, 1024, height);
                  }
                  return new THREE.CanvasTexture(canvas);
              }

              const saturnGeo = new THREE.SphereGeometry(3, 64, 64);
              const saturnMat = new THREE.MeshStandardMaterial({
                  map: createSaturnTexture(),
                  roughness: 0.8,
                  metalness: 0.1
              });
              const saturn = new THREE.Mesh(saturnGeo, saturnMat);
              saturn.position.set(-11, 1, 6);
              saturn.rotation.z = 0.3;
              saturn.rotation.x = 0.2;
              scene.add(saturn);

              // --- 土星环 ---
              function createRingTexture() {
                  const canvas = document.createElement('canvas');
                  canvas.width = 1024; canvas.height = 128;
                  const ctx = canvas.getContext('2d');
                  ctx.clearRect(0, 0, 1024, 128);
                  for (let i = 0; i < 1024; i++) {
                      let alpha = Math.abs(Math.sin(i * 0.05)) * 0.5 + 0.1;
                      if (Math.random() > 0.95) alpha = 0.02;
                      ctx.fillStyle = \`rgba(220, 210, 190, \${alpha})\`;
                      ctx.fillRect(i, 0, 1, 128);
                  }
                  return new THREE.CanvasTexture(canvas);
              }

              const ringGeo = new THREE.RingGeometry(4, 7, 128);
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

              // --- 交互事件 ---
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
                  
                  saturn.rotation.y += 0.003;
                  
                  // 让星球缓慢浮动，并让粒子环自转
                  planetGroups.forEach((planet, index) => {
                      planet.position.y += Math.sin(time * 2 + index) * 0.005;
                  });

                  particlesList.forEach((particles, index) => {
                      particles.rotation.y += 0.005 + index * 0.001;
                      particles.rotation.x += 0.002;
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

    return new Response(html, {
      headers: { "content-type": "text/html;charset=UTF-8" },
    });
  },
};
