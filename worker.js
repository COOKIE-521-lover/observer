export default {
  async fetch(request, env, ctx) {
    const html = `
      <!DOCTYPE html>
      <html lang="zh-CN">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Nemu 的宇宙 · 数据世界</title>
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

              // ============================================================
              // 通用纹理工具
              // ============================================================
              function makeCanvasTexture(W, H, drawFn) {
                  const canvas = document.createElement('canvas');
                  canvas.width = W; canvas.height = H;
                  const ctx = canvas.getContext('2d');
                  drawFn(ctx, W, H);
                  const tex = new THREE.CanvasTexture(canvas);
                  tex.wrapS = THREE.RepeatWrapping;
                  tex.wrapT = THREE.RepeatWrapping;
                  return tex;
              }

              // ============================================================
              // 01 Matrix 数据矩阵 —— 滚动字符
              // ============================================================
              function createMatrixPlanet(size, color, seed) {
                  const group = new THREE.Group();
                  const baseColor = new THREE.Color(color);

                  const texture = makeCanvasTexture(1024, 512, (ctx, W, H) => {
                      ctx.fillStyle = '#000';
                      ctx.fillRect(0, 0, W, H);
                      const chars = '01010101アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン';
                      const fs = 16;
                      ctx.font = 'bold ' + fs + 'px monospace';
                      ctx.textAlign = 'center';
                      ctx.textBaseline = 'middle';
                      const cols = Math.floor(W / fs);
                      for (let c = 0; c < cols; c++) {
                          const x = c * fs + fs / 2;
                          const density = 0.35 + Math.random() * 0.55;
                          for (let y = 0; y < H; y += fs) {
                              if (Math.random() < density) {
                                  const ch = chars[Math.floor(Math.random() * chars.length)];
                                  const bright = 0.25 + Math.random() * 0.75;
                                  const r = Math.floor(baseColor.r * 255 * bright);
                                  const g = Math.floor(baseColor.g * 255 * bright);
                                  const b = Math.floor(baseColor.b * 255 * bright);
                                  ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
                                  ctx.fillText(ch, x, y + fs / 2);
                              }
                          }
                      }
                      for (let i = 0; i < 200; i++) {
                          const x = Math.random() * W;
                          const y = Math.random() * H;
                          const ch = chars[Math.floor(Math.random() * chars.length)];
                          ctx.fillStyle = 'rgba(255,255,255,' + (0.4 + Math.random() * 0.6) + ')';
                          ctx.font = 'bold ' + fs + 'px monospace';
                          ctx.fillText(ch, x, y);
                      }
                  });
                  texture.repeat.set(2, 2);

                  const material = new THREE.ShaderMaterial({
                      uniforms: {
                          uTime: { value: 0 },
                          uTexture: { value: texture },
                          uColor: { value: baseColor },
                          uSeed: { value: seed }
                      },
                      vertexShader: \`
                          varying vec2 vUv;
                          varying vec3 vNormal;
                          void main() {
                            vUv = uv;
                            vNormal = normalize(normalMatrix * normal);
                            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                          }
                      \`,
                      fragmentShader: \`
                          uniform float uTime;
                          uniform sampler2D uTexture;
                          uniform vec3 uColor;
                          uniform float uSeed;
                          varying vec2 vUv;
                          varying vec3 vNormal;
                          void main() {
                            vec2 uv = vUv;
                            uv.y = fract(uv.y + uTime * 0.15 + uSeed * 3.0);
                            uv.x = fract(uv.x + uSeed * 0.7);
                            vec3 tex = texture2D(uTexture, uv).rgb;
                            float scan = fract(vUv.y - uTime * 0.1 + uSeed);
                            float scanLine = smoothstep(0.0, 0.08, scan) * smoothstep(0.2, 0.08, scan);
                            tex += uColor * scanLine * 0.4;
                            float diff = max(dot(vNormal, normalize(vec3(5.0, 3.0, 5.0))), 0.0);
                            tex *= 0.35 + 0.65 * diff;
                            gl_FragColor = vec4(tex, 1.0);
                          }
                      \`
                  });

                  group.add(new THREE.Mesh(new THREE.SphereGeometry(size, 96, 96), material));
                  const wireMat = new THREE.MeshBasicMaterial({ color: color, wireframe: true, transparent: true, opacity: 0.04 });
                  group.add(new THREE.Mesh(new THREE.SphereGeometry(size * 1.01, 24, 24), wireMat));
                  return { group, material };
              }

              // ============================================================
              // 02 Glitch 故障星球 —— 数据碎片 + RGB 分离
              // ============================================================
              function createGlitchPlanet(size, color, seed) {
                  const group = new THREE.Group();
                  const baseColor = new THREE.Color(color);

                  const texture = makeCanvasTexture(1024, 512, (ctx, W, H) => {
                      ctx.fillStyle = '#120616';
                      ctx.fillRect(0, 0, W, H);
                      // 横向数据碎片条
                      for (let i = 0; i < 600; i++) {
                          const y = Math.random() * H;
                          const w = 20 + Math.random() * 300;
                          const x = Math.random() * W;
                          const h = 2 + Math.random() * 10;
                          const pick = Math.random();
                          if (pick < 0.33) ctx.fillStyle = 'rgba(255,60,180,' + (0.25 + Math.random() * 0.5) + ')';
                          else if (pick < 0.66) ctx.fillStyle = 'rgba(80,200,255,' + (0.25 + Math.random() * 0.5) + ')';
                          else ctx.fillStyle = 'rgba(180,100,255,' + (0.25 + Math.random() * 0.5) + ')';
                          ctx.fillRect(x, y, w, h);
                      }
                      // 随机数字块
                      ctx.font = 'bold 14px monospace';
                      for (let i = 0; i < 300; i++) {
                          const x = Math.random() * W;
                          const y = Math.random() * H;
                          const txt = Math.random() > 0.5 ? '0101' : '1100';
                          ctx.fillStyle = 'rgba(255,255,255,' + (0.1 + Math.random() * 0.3) + ')';
                          ctx.fillText(txt, x, y);
                      }
                      // 黑色横向断层
                      for (let i = 0; i < 40; i++) {
                          ctx.fillStyle = 'rgba(0,0,0,0.8)';
                          ctx.fillRect(0, Math.random() * H, W, 2 + Math.random() * 8);
                      }
                  });
                  texture.repeat.set(1.5, 1.5);

                  const material = new THREE.ShaderMaterial({
                      uniforms: {
                          uTime: { value: 0 },
                          uTexture: { value: texture },
                          uColor: { value: baseColor },
                          uSeed: { value: seed }
                      },
                      vertexShader: \`
                          varying vec2 vUv;
                          varying vec3 vNormal;
                          void main() {
                            vUv = uv;
                            vNormal = normalize(normalMatrix * normal);
                            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                          }
                      \`,
                      fragmentShader: \`
                          uniform float uTime;
                          uniform sampler2D uTexture;
                          uniform vec3 uColor;
                          uniform float uSeed;
                          varying vec2 vUv;
                          varying vec3 vNormal;
                          float rand(vec2 co) { return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453); }
                          void main() {
                            vec2 uv = vUv;
                            float band = floor(uv.y * 30.0);
                            float br = rand(vec2(band, floor(uTime * 4.0 + uSeed * 10.0)));
                            if (br > 0.82) {
                              uv.x += (rand(vec2(band, floor(uTime * 6.0))) - 0.5) * 0.18;
                            }
                            // RGB 分离
                            float split = 0.008 * (rand(vec2(band, floor(uTime * 3.0))) > 0.7 ? 1.0 : 0.0);
                            float r = texture2D(uTexture, uv + vec2(split, 0.0)).r;
                            float g = texture2D(uTexture, uv).g;
                            float b = texture2D(uTexture, uv - vec2(split, 0.0)).b;
                            vec3 col = vec3(r, g, b);
                            float scan = 0.85 + 0.15 * sin(uv.y * 250.0 + uTime * 12.0);
                            col *= scan;
                            float diff = max(dot(vNormal, normalize(vec3(5.0, 3.0, 5.0))), 0.0);
                            col *= 0.45 + 0.55 * diff;
                            gl_FragColor = vec4(col, 1.0);
                          }
                      \`
                  });

                  group.add(new THREE.Mesh(new THREE.SphereGeometry(size, 96, 96), material));

                  // 漂浮的数据碎片
                  const shardGeo = new THREE.BufferGeometry();
                  const shardCount = 260;
                  const shardPos = new Float32Array(shardCount * 3);
                  const shardCol = new Float32Array(shardCount * 3);
                  for (let i = 0; i < shardCount; i++) {
                      const d = new THREE.Vector3().randomDirection().multiplyScalar(size * (1.0 + Math.random() * 0.35));
                      shardPos[i * 3] = d.x; shardPos[i * 3 + 1] = d.y; shardPos[i * 3 + 2] = d.z;
                      const c = new THREE.Color().setHSL(0.75 + Math.random() * 0.2, 0.9, 0.6);
                      shardCol[i * 3] = c.r; shardCol[i * 3 + 1] = c.g; shardCol[i * 3 + 2] = c.b;
                  }
                  shardGeo.setAttribute('position', new THREE.BufferAttribute(shardPos, 3));
                  shardGeo.setAttribute('color', new THREE.BufferAttribute(shardCol, 3));
                  const shardMat = new THREE.PointsMaterial({
                      size: size * 0.08, vertexColors: true, transparent: true, opacity: 0.75,
                      blending: THREE.AdditiveBlending, depthWrite: false
                  });
                  group.add(new THREE.Points(shardGeo, shardMat));

                  return { group, material };
              }

              // ============================================================
              // 03 Circuit 电路星球 —— 真实走线与节点
              // ============================================================
              function createCircuitPlanet(size, color, seed) {
                  const group = new THREE.Group();
                  const baseColor = new THREE.Color(color);

                  const texture = makeCanvasTexture(1024, 512, (ctx, W, H) => {
                      ctx.fillStyle = '#0a0300';
                      ctx.fillRect(0, 0, W, H);
                      // 随机电路走线（横平竖直 + 45 度折角）
                      ctx.lineWidth = 2;
                      for (let i = 0; i < 120; i++) {
                          let x = Math.random() * W;
                          let y = Math.random() * H;
                          ctx.strokeStyle = 'rgba(' + Math.floor(baseColor.r * 255) + ',' +
                              Math.floor(baseColor.g * 255) + ',' + Math.floor(baseColor.b * 255) + ',' +
                              (0.35 + Math.random() * 0.5) + ')';
                          ctx.beginPath();
                          ctx.moveTo(x, y);
                          const segs = 4 + Math.floor(Math.random() * 6);
                          for (let s = 0; s < segs; s++) {
                              const dir = Math.floor(Math.random() * 4);
                              const len = 20 + Math.random() * 60;
                              if (dir === 0) x += len;
                              else if (dir === 1) x -= len;
                              else if (dir === 2) y += len;
                              else y -= len;
                              ctx.lineTo(x, y);
                          }
                          ctx.stroke();
                          // 末端节点
                          ctx.fillStyle = 'rgba(255,240,180,' + (0.6 + Math.random() * 0.4) + ')';
                          ctx.beginPath();
                          ctx.arc(x, y, 3 + Math.random() * 3, 0, Math.PI * 2);
                          ctx.fill();
                      }
                      // 芯片方块
                      for (let i = 0; i < 60; i++) {
                          const x = Math.random() * W;
                          const y = Math.random() * H;
                          const s = 8 + Math.random() * 18;
                          ctx.fillStyle = 'rgba(30,20,10,0.9)';
                          ctx.fillRect(x, y, s, s);
                          ctx.strokeStyle = 'rgba(' + Math.floor(baseColor.r * 255) + ',' +
                              Math.floor(baseColor.g * 255) + ',' + Math.floor(baseColor.b * 255) + ',0.9)';
                          ctx.lineWidth = 1.5;
                          ctx.strokeRect(x, y, s, s);
                      }
                  });
                  texture.repeat.set(2, 1);

                  const material = new THREE.ShaderMaterial({
                      uniforms: {
                          uTime: { value: 0 },
                          uTexture: { value: texture },
                          uColor: { value: baseColor },
                          uSeed: { value: seed }
                      },
                      vertexShader: \`
                          varying vec2 vUv;
                          varying vec3 vNormal;
                          void main() {
                            vUv = uv;
                            vNormal = normalize(normalMatrix * normal);
                            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                          }
                      \`,
                      fragmentShader: \`
                          uniform float uTime;
                          uniform sampler2D uTexture;
                          uniform vec3 uColor;
                          uniform float uSeed;
                          varying vec2 vUv;
                          varying vec3 vNormal;
                          void main() {
                            vec3 tex = texture2D(uTexture, vUv).rgb;
                            // 能量脉冲：沿 u 方向移动的亮带
                            float pulse = fract(vUv.x * 2.0 - uTime * 0.3 + uSeed);
                            float pulseLine = smoothstep(0.0, 0.05, pulse) * smoothstep(0.1, 0.05, pulse);
                            tex += uColor * pulseLine * 0.6;
                            float diff = max(dot(vNormal, normalize(vec3(5.0, 3.0, 5.0))), 0.0);
                            tex *= 0.4 + 0.6 * diff;
                            gl_FragColor = vec4(tex, 1.0);
                          }
                      \`
                  });

                  group.add(new THREE.Mesh(new THREE.SphereGeometry(size, 96, 96), material));
                  const wireMat = new THREE.MeshBasicMaterial({ color: color, wireframe: true, transparent: true, opacity: 0.05 });
                  group.add(new THREE.Mesh(new THREE.SphereGeometry(size * 1.01, 20, 20), wireMat));
                  return { group, material };
              }

              // ============================================================
              // 04 Hologram 全息星球 —— 经纬网格 + 扫描环
              // ============================================================
              function createHologramPlanet(size, color, seed) {
                  const group = new THREE.Group();
                  const baseColor = new THREE.Color(color);

                  const texture = makeCanvasTexture(1024, 512, (ctx, W, H) => {
                      ctx.fillStyle = 'rgba(0,0,0,0)';
                      ctx.clearRect(0, 0, W, H);
                      // 经线
                      ctx.strokeStyle = 'rgba(' + Math.floor(baseColor.r * 255) + ',' +
                          Math.floor(baseColor.g * 255) + ',' + Math.floor(baseColor.b * 255) + ',0.35)';
                      ctx.lineWidth = 1;
                      for (let i = 0; i <= 48; i++) {
                          const x = (i / 48) * W;
                          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
                      }
                      // 纬线
                      for (let i = 0; i <= 24; i++) {
                          const y = (i / 24) * H;
                          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
                      }
                      // 数据标记点
                      for (let i = 0; i < 80; i++) {
                          const x = Math.random() * W;
                          const y = Math.random() * H;
                          ctx.fillStyle = 'rgba(180,240,255,' + (0.5 + Math.random() * 0.5) + ')';
                          ctx.fillRect(x, y, 3, 3);
                      }
                      // 数字标签
                      ctx.font = '10px monospace';
                      ctx.fillStyle = 'rgba(180,240,255,0.5)';
                      for (let i = 0; i < 40; i++) {
                          ctx.fillText('0x' + Math.floor(Math.random() * 255).toString(16).toUpperCase(), Math.random() * W, Math.random() * H);
                      }
                  });

                  const material = new THREE.ShaderMaterial({
                      uniforms: {
                          uTime: { value: 0 },
                          uTexture: { value: texture },
                          uColor: { value: baseColor },
                          uSeed: { value: seed }
                      },
                      vertexShader: \`
                          varying vec2 vUv;
                          varying vec3 vNormal;
                          void main() {
                            vUv = uv;
                            vNormal = normalize(normalMatrix * normal);
                            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                          }
                      \`,
                      fragmentShader: \`
                          uniform float uTime;
                          uniform sampler2D uTexture;
                          uniform vec3 uColor;
                          uniform float uSeed;
                          varying vec2 vUv;
                          varying vec3 vNormal;
                          void main() {
                            vec3 grid = texture2D(uTexture, vUv).rgb;
                            // 横向扫描带上下移动
                            float scan = fract(vUv.y - uTime * 0.08 + uSeed);
                            float scanLine = smoothstep(0.0, 0.03, scan) * smoothstep(0.08, 0.03, scan);
                            // 边缘菲涅尔
                            float fres = pow(1.0 - abs(dot(vNormal, normalize(vec3(0.0, 0.0, 1.0)))), 2.0);
                            vec3 col = uColor * (0.15 + grid.r * 0.5) + uColor * scanLine * 0.8 + uColor * fres * 0.6;
                            gl_FragColor = vec4(col, 0.92);
                          }
                      \`,
                      transparent: true,
                      side: THREE.DoubleSide,
                      blending: THREE.AdditiveBlending,
                      depthWrite: false
                  });

                  group.add(new THREE.Mesh(new THREE.SphereGeometry(size, 96, 96), material));

                  // 外部扫描环
                  const ringMat = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.25, side: THREE.DoubleSide });
                  for (let k = 0; k < 3; k++) {
                      const ringGeo = new THREE.TorusGeometry(size * (1.15 + k * 0.12), size * 0.008, 8, 96);
                      const ring = new THREE.Mesh(ringGeo, ringMat);
                      ring.rotation.x = Math.PI / 2 + (k - 1) * 0.15;
                      ring.userData.ringSpeed = (k + 1) * 0.002;
                      group.add(ring);
                  }
                  return { group, material };
              }

              // ============================================================
              // 05 Quantum 量子星球 —— 金色粒子 + 核心光晕
              // ============================================================
              function createQuantumPlanet(size, color, seed) {
                  const group = new THREE.Group();
                  const baseColor = new THREE.Color(color);

                  // 核心光晕球
                  const coreMat = new THREE.ShaderMaterial({
                      uniforms: { uTime: { value: 0 }, uColor: { value: baseColor } },
                      vertexShader: \`
                          varying vec3 vNormal;
                          void main() {
                            vNormal = normalize(normalMatrix * normal);
                            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                          }
                      \`,
                      fragmentShader: \`
                          uniform float uTime;
                          uniform vec3 uColor;
                          varying vec3 vNormal;
                          void main() {
                            float fres = pow(1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 3.0);
                            float pulse = 0.5 + 0.5 * sin(uTime * 3.0);
                            vec3 col = uColor * (0.2 + fres * 0.8) * (0.6 + 0.4 * pulse);
                            gl_FragColor = vec4(col, 0.35 + fres * 0.6);
                          }
                      \`,
                      transparent: true,
                      blending: THREE.AdditiveBlending,
                      depthWrite: false
                  });
                  group.add(new THREE.Mesh(new THREE.SphereGeometry(size * 0.55, 48, 48), coreMat));

                  // 量子粒子云
                  const particleCount = 1200;
                  const positions = new Float32Array(particleCount * 3);
                  const colors = new Float32Array(particleCount * 3);
                  const speeds = new Float32Array(particleCount);
                  const radii = new Float32Array(particleCount);
                  for (let i = 0; i < particleCount; i++) {
                      const r = size * (0.7 + Math.random() * 0.6);
                      radii[i] = r;
                      const d = new THREE.Vector3().randomDirection().multiplyScalar(r);
                      positions[i * 3] = d.x; positions[i * 3 + 1] = d.y; positions[i * 3 + 2] = d.z;
                      const c = baseColor.clone().lerp(new THREE.Color(0xffffff), Math.random() * 0.7);
                      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
                      speeds[i] = (0.3 + Math.random() * 1.5) * (Math.random() > 0.5 ? 1 : -1);
                  }
                  const geo = new THREE.BufferGeometry();
                  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
                  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
                  geo.setAttribute('speed', new THREE.BufferAttribute(speeds, 1));
                  geo.setAttribute('radius', new THREE.BufferAttribute(radii, 1));

                  const material = new THREE.ShaderMaterial({
                      uniforms: { uTime: { value: 0 }, uSize: { value: size * 0.06 } },
                      vertexShader: \`
                          attribute float speed;
                          attribute float radius;
                          attribute vec3 color;
                          varying vec3 vColor;
                          uniform float uTime;
                          uniform float uSize;
                          void main() {
                            vColor = color;
                            float angle = uTime * speed * 0.5;
                            vec3 p = position;
                            float ca = cos(angle), sa = sin(angle);
                            p = vec3(p.x * ca - p.z * sa, p.y + sin(uTime + speed * 3.0) * 0.1, p.x * sa + p.z * ca);
                            vec4 mv = modelViewMatrix * vec4(p, 1.0);
                            gl_Position = projectionMatrix * mv;
                            gl_PointSize = uSize * (300.0 / -mv.z) * (0.6 + 0.4 * sin(uTime * 2.0 + speed * 5.0));
                          }
                      \`,
                      fragmentShader: \`
                          varying vec3 vColor;
                          void main() {
                            float d = length(gl_PointCoord - 0.5);
                            if (d > 0.5) discard;
                            float a = smoothstep(0.5, 0.0, d);
                            gl_FragColor = vec4(vColor, a);
                          }
                      \`,
                      transparent: true,
                      blending: THREE.AdditiveBlending,
                      depthWrite: false
                  });
                  group.add(new THREE.Points(geo, material));

                  return { group, material };
              }

              // ============================================================
              // 06 Neural 神经网络星球 —— 节点 + 连线 + 脉冲
              // ============================================================
              function createNeuralPlanet(size, color, seed) {
                  const group = new THREE.Group();
                  const baseColor = new THREE.Color(color);

                  // 半透明核心
                  const coreMat = new THREE.ShaderMaterial({
                      uniforms: { uTime: { value: 0 }, uColor: { value: baseColor } },
                      vertexShader: \`
                          varying vec3 vNormal;
                          varying vec3 vPos;
                          void main() {
                            vPos = position;
                            vNormal = normalize(normalMatrix * normal);
                            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                          }
                      \`,
                      fragmentShader: \`
                          uniform float uTime;
                          uniform vec3 uColor;
                          varying vec3 vNormal;
                          varying vec3 vPos;
                          void main() {
                            vec3 p = normalize(vPos);
                            float pulse = sin(p.x * 8.0 + uTime * 2.0) * sin(p.y * 8.0 + uTime * 1.7) * sin(p.z * 8.0 + uTime * 2.3);
                            pulse = smoothstep(0.2, 0.9, pulse) * 0.5;
                            float fres = pow(1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.0);
                            vec3 col = uColor * (pulse + fres * 0.5);
                            gl_FragColor = vec4(col, 0.3 + fres * 0.5 + pulse * 0.3);
                          }
                      \`,
                      transparent: true,
                      blending: THREE.AdditiveBlending,
                      depthWrite: false
                  });
                  group.add(new THREE.Mesh(new THREE.SphereGeometry(size * 0.92, 64, 64), coreMat));

                  // 神经节点
                  const nodeCount = 160;
                  const nodePos = [];
                  for (let i = 0; i < nodeCount; i++) {
                      nodePos.push(new THREE.Vector3().randomDirection().multiplyScalar(size * (0.92 + Math.random() * 0.1)));
                  }
                  const nodeGeo = new THREE.BufferGeometry();
                  const nodeArr = new Float32Array(nodeCount * 3);
                  for (let i = 0; i < nodeCount; i++) {
                      nodeArr[i * 3] = nodePos[i].x; nodeArr[i * 3 + 1] = nodePos[i].y; nodeArr[i * 3 + 2] = nodePos[i].z;
                  }
                  nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodeArr, 3));
                  const nodeMat = new THREE.PointsMaterial({
                      color: color, size: size * 0.11, transparent: true, opacity: 0.95,
                      blending: THREE.AdditiveBlending, depthWrite: false
                  });
                  group.add(new THREE.Points(nodeGeo, nodeMat));

                  // 神经连线
                  const lineArr = [];
                  for (let i = 0; i < nodeCount; i++) {
                      const conns = 2 + Math.floor(Math.random() * 3);
                      for (let j = 0; j < conns; j++) {
                          const k = Math.floor(Math.random() * nodeCount);
                          if (k === i) continue;
                          if (nodePos[i].distanceTo(nodePos[k]) < size * 1.1) {
                              lineArr.push(nodePos[i].x, nodePos[i].y, nodePos[i].z, nodePos[k].x, nodePos[k].y, nodePos[k].z);
                          }
                      }
                  }
                  const lineGeo = new THREE.BufferGeometry();
                  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineArr, 3));
                  const lineMat = new THREE.LineBasicMaterial({
                      color: color, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false
                  });
                  group.add(new THREE.LineSegments(lineGeo, lineMat));

                  return { group, material: coreMat };
              }

              // ============================================================
              // 星球工厂
              // ============================================================
              function createDataPlanet(type, size, color, seedStr, options = {}) {
                  let h = 0;
                  for (let i = 0; i < seedStr.length; i++) h = (h * 31 + seedStr.charCodeAt(i)) >>> 0;
                  const seed = (h % 1000) / 1000;

                  const creators = {
                      matrix: createMatrixPlanet,
                      glitch: createGlitchPlanet,
                      circuit: createCircuitPlanet,
                      hologram: createHologramPlanet,
                      quantum: createQuantumPlanet,
                      neural: createNeuralPlanet
                  };
                  const creator = creators[type] || createMatrixPlanet;
                  const result = creator(size, color, seed);

                  const hit = new THREE.Mesh(
                      new THREE.SphereGeometry(size * 1.15, 32, 32),
                      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
                  );
                  result.group.add(hit);
                  return { group: result.group, material: result.material, hit };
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

              // --- 15 颗星球 ---
              const planetsData = [
                  { name: "哔哩哔哩", url: "https://bilibili.com", type: 'matrix', color: '#00d4aa', size: 0.9, x: 7, y: 3, z: 4, rotSpeed: 0.008 },
                  { name: "GitHub", url: "https://github.com/COOKIE-521-lover", type: 'matrix', color: '#00ff88', size: 0.7, x: -6, y: 5, z: -2, rotSpeed: 0.012 },
                  { name: "代码仓库", url: "", type: 'matrix', color: '#00a1d6', size: 0.8, x: 10, y: -2, z: 8, rotSpeed: 0.006 },

                  { name: "个人博客", url: "/blog", type: 'glitch', color: '#ff44cc', size: 0.85, x: 5, y: -6, z: 7, rotSpeed: 0.015 },
                  { name: "错误日志", url: "", type: 'glitch', color: '#cc44ff', size: 0.65, x: -3, y: 12, z: 4, rotSpeed: 0.02 },

                  { name: "联系我", url: "mailto:test@test.com", type: 'circuit', color: '#ff6600', size: 0.75, x: -8, y: -4, z: -5, rotSpeed: 0.005 },
                  { name: "硬件", url: "", type: 'circuit', color: '#ff3300', size: 0.6, x: 4, y: -11, z: -5, rotSpeed: 0.007 },

                  { name: "关于我", url: "#", type: 'hologram', color: '#44ddff', size: 1.0, x: 0, y: 9, z: -7, rotSpeed: 0.004 },
                  { name: "全息投影", url: "", type: 'hologram', color: '#00bcd4', size: 0.7, x: 13, y: 4, z: -2, rotSpeed: 0.006 },

                  { name: "待探索", url: "", type: 'quantum', color: '#ffcc00', size: 0.8, x: 6, y: 8, z: -9, rotSpeed: 0.01 },
                  { name: "量子计算", url: "", type: 'quantum', color: '#ffaa00', size: 0.9, x: -9, y: 2, z: 10, rotSpeed: 0.008 },
                  { name: "粒子", url: "", type: 'quantum', color: '#e91e63', size: 0.65, x: 2, y: 6, z: 13, rotSpeed: 0.012 },

                  { name: "AI 模型", url: "", type: 'neural', color: '#2ecc71', size: 0.85, x: -12, y: -3, z: -4, rotSpeed: 0.006 },
                  { name: "深度学习", url: "", type: 'neural', color: '#4caf50', size: 0.7, x: -5, y: -9, z: 8, rotSpeed: 0.009 },
                  { name: "神经网络", url: "", type: 'neural', color: '#8bc34a', size: 0.75, x: -14, y: 6, z: -6, rotSpeed: 0.007 }
              ];

              const planets = [];
              const planetGroups = [];
              const planetMaterials = [];
              const raycaster = new THREE.Raycaster();
              const mouse = new THREE.Vector2();
              const tooltip = document.getElementById('tooltip');

              planetsData.forEach(data => {
                  const { group, material, hit } = createDataPlanet(
                      data.type, data.size, data.color, data.name + '|' + data.color, data
                  );
                  group.position.set(data.x, data.y, data.z);
                  hit.userData = { name: data.name, url: data.url, rotSpeed: data.rotSpeed || 0.01 };
                  scene.add(group);
                  planetGroups.push(group);
                  planets.push(hit);
                  planetMaterials.push(material);
              });

              // --- 土星 ---
              const saturn = new THREE.Mesh(
                  new THREE.SphereGeometry(3, 64, 64),
                  new THREE.MeshStandardMaterial({ color: '#e3d1a9', roughness: 0.8, metalness: 0.1, emissive: '#332211', emissiveIntensity: 0.1 })
              );
              saturn.position.set(-11, 1, 6);
              saturn.rotation.z = 0.3;
              saturn.rotation.x = 0.2;
              scene.add(saturn);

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
              const ringCanvas = document.createElement('canvas');
              ringCanvas.width = 1024; ringCanvas.height = 128;
              const rCtx = ringCanvas.getContext('2d');
              rCtx.clearRect(0, 0, 1024, 128);
              for (let i = 0; i < 1024; i++) {
                  let alpha = Math.abs(Math.sin(i * 0.05)) * 0.5 + 0.1;
                  if (Math.random() > 0.95) alpha = 0.02;
                  rCtx.fillStyle = 'rgba(220, 210, 190, ' + alpha + ')';
                  rCtx.fillRect(i, 0, 1, 128);
              }
              const ringMat = new THREE.MeshBasicMaterial({
                  map: new THREE.CanvasTexture(ringCanvas),
                  side: THREE.DoubleSide,
                  transparent: true,
                  opacity: 0.7,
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
                      const speed = planets[index].userData.rotSpeed || 0.01;
                      planet.rotation.y += speed;
                      planet.position.y += Math.sin(time * 2 + index) * 0.004;
                      // 全息环自转
                      planet.traverse(o => {
                          if (o.userData && o.userData.ringSpeed) o.rotation.z += o.userData.ringSpeed;
                      });
                  });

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
