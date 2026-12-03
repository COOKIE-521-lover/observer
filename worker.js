import { createCrystalizedBall } from './shader.js';
// 注意：因为要运行在浏览器里，这里我们通过动态导入获取 THREE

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
              import { createCrystalizedBall } from 'https://raw.githubusercontent.com/COOKIE-521-lover/observer/main/shader.js';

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

              // 生成星球
              const planetsData = [
                  { name: "哔哩哔哩", url: "https://bilibili.com", color: '#00a1d6', size: 0.9, x: 7, y: 3, z: 4 },
                  { name: "GitHub", url: "https://github.com/COOKIE-521-lover", color: '#ffffff', size: 0.7, x: -6, y: 5, z: -2 },
                  { name: "个人博客", url: "/blog", color: '#ff6600', size: 0.8, x: 5, y: -6, z: 7 },
                  { name: "联系我", url: "mailto:test@test.com", color: '#2ecc71', size: 0.6, x: -8, y: -4, z: -5 },
                  { name: "关于我", url: "#", color: '#9b59b6', size: 1.0, x: 0, y: 9, z: -7 }
              ];

              const planets = [];
              const planetGroups = [];
              const raycaster = new THREE.Raycaster();
              const mouse = new THREE.Vector2();
              const tooltip = document.getElementById('tooltip');
              const crystalBalls = [];

              // 中心太阳
              const sunBall = createCrystalizedBall('#ffaa00', 2.5, {}, THREE);
              scene.add(sunBall.group);
              crystalBalls.push(sunBall);

              planetsData.forEach(data => {
                  const ball = createCrystalizedBall(data.color, data.size, {}, THREE);
                  ball.group.position.set(data.x, data.y, data.z);
                  ball.hit.userData = { name: data.name, url: data.url };
                  scene.add(ball.group);
                  planetGroups.push(ball.group);
                  planets.push(ball.hit);
                  crystalBalls.push(ball);
              });

              // 土星
              function createSaturnTexture() {
                  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 512;
                  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#e3d1a9'; ctx.fillRect(0, 0, 1024, 512);
                  for (let i = 0; i < 50; i++) { const y = Math.random() * 512; const h = Math.random() * 20 + 5; ctx.fillStyle = \`rgba(180, 150, 100, \${Math.random() * 0.3})\`; ctx.fillRect(0, y, 1024, h); }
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

              const ring = new THREE.Mesh(new THREE.RingGeometry(4, 7, 128), new THREE.MeshBasicMaterial({ map: createRingTexture(), side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false }));
              ring.rotation.x = Math.PI / 2; saturn.add(ring);

              // 事件交互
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
                  if (intersects.length > 0 && intersects[0].object.userData.url !== '#') window.open(intersects[0].object.userData.url, '_blank');
              });

              // 动画循环
              let time = 0; let lastNow = performance.now();
              function animate() {
                  requestAnimationFrame(animate);
                  time += 0.01; const now = performance.now(); const dt = Math.min(0.05, Math.max(1 / 240, (now - lastNow) / 1000)); lastNow = now;
                  saturn.rotation.y += 0.003;
                  planetGroups.forEach((planet, index) => { planet.position.y += Math.sin(time * 2 + index) * 0.005; });
                  crystalBalls.forEach(ball => ball.update(dt, camera, renderer));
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
