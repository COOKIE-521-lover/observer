// 这是你原版中的硬核着色器和生成函数
export function crRandom(seed) {
    let s = seed >>> 0;
    return function () {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function crystalPalette(hex) {
    const c = new THREE.Color(hex);
    const W = new THREE.Color('#ffffff');
    const B = new THREE.Color('#000000');
    return {
        rim: c.clone(), rimHot: c.clone().lerp(W, 0.72), rimMid: c.clone().lerp(B, 0.15), rimDeep: c.clone().lerp(B, 0.45), spark: c.clone().lerp(W, 0.45), sparkGlow: c.clone().lerp(B, 0.15), haze: c.clone().lerp(B, 0.6), edge: c.clone().lerp(B, 0.3),
        tones: [c.clone().lerp(B, 0.06), c.clone().lerp(W, 0.18), c.clone().lerp(B, 0.12), c.clone().lerp(W, 0.4), c.clone().lerp(W, 0.7)]
    };
}

export function crystalStrands() {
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
            fh.push(4 + Math.floor(rand() * 6)); fr.push((0.4 + rand() * 0.8) * (rand() < 0.5 ? -1 : 1)); fp.push(rand() * Math.PI * 2);
        }
        const lead = s === 0;
        fh.push(lead ? 0.75 : 0.95 + rand() * 0.3);
        fr.push(lead ? 1.15 : 0.8 + rand() * 0.2);
        fp.push(lead ? 1 : 0.7 + rand() * 0.25);
    }
    return { harmonics, rates, phases, fh, fr, fp };
}

export function crystalDust(count) {
    const rand = crRandom(1337);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count * 4);
    const tone = new Float32Array(count);
    let k = 0, guard = 0;
    while (k < count && guard < count * 80) {
        guard++;
        let x, y, t;
        if (rand() < 0.28) {
            const a = rand() * Math.PI * 2; const rad = 0.87 + Math.sqrt(rand()) * 0.105; x = Math.cos(a) * rad; y = Math.sin(a) * rad;
            const q = rand(); t = q < 0.5 ? 3 : (q < 0.8 ? 2 : 1);
        } else {
            x = rand() * 2 - 1; y = rand() * 2 - 1;
            if (Math.hypot(x, y) > 0.975) continue;
            const q = rand(); t = q < 0.32 ? 0 : (q < 0.52 ? 1 : (q < 0.8 ? 2 : 3));
        }
        const chord = Math.sqrt(Math.max(0, 0.95 - x * x - y * y));
        pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = (rand() * 2 - 1) * chord; tone[k] = t;
        seed[k * 4] = 0.16 + rand() * 0.26; seed[k * 4 + 1] = rand(); seed[k * 4 + 2] = 2.5 + rand() * 3.5; seed[k * 4 + 3] = 0.7 + rand() * 0.7;
        k++;
    }
    return { pos: pos.subarray(0, k * 3), seed: seed.subarray(0, k * 4), tone: tone.subarray(0, k), count: k };
}

export const CR_RIM_VERT = ['varying vec2 vUv;', 'void main() {', '  vUv = uv;', '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);', '}'].join('\n');

export const CR_RIM_FRAG = [
    'precision highp float;', 'varying vec2 vUv;', 'uniform float uMargin;', 'uniform float uTime;', 'uniform float uStrands;', 'uniform float uCrackle;', 'uniform float uFlares;', 'uniform float uGlow;', 'uniform float uHaze;', 'uniform float uFill;', 'uniform vec3 uRim;', 'uniform vec3 uRimHot;', 'uniform vec3 uRimMid;', 'uniform vec3 uRimDeep;', 'uniform vec3 uSpark;', 'uniform vec3 uSparkGlow;', 'uniform vec3 uHazeColor;', 'uniform vec3 uEdgeColor;', 'uniform vec4 uHarmonics[8];', 'uniform vec4 uRates[8];', 'uniform vec4 uPhases[8];', 'uniform vec4 uFlareHarmonics[8];', 'uniform vec4 uFlareRates[8];', 'uniform vec4 uFlarePhases[8];', 'uniform vec4 uArcs[4];',
    'float bell(float d, float w) { float x = d / w; return exp(-x * x); }',
    'void main() {',
    '  vec2 q = (vUv - 0.5) * 2.0 * uMargin; float r = length(q); float R = 1.0; float theta = atan(q.y, q.x); float lift = q.y / max(r, 1e-3); float topDim = 1.0 - 0.35 * pow(max(lift, 0.0), 1.5); vec3 col = vec3(0.0);',
    '  if (r < R) {',
    '    vec2 qq = q / R; float chord = sqrt(max(1.0 - dot(qq, qq), 0.0)); float t = length(qq - vec2(0.0, mix(-1.0, -0.66, uFill))) / mix(0.8, 1.35, uFill);',
    '    float pool = t < 0.6 ? mix(0.5, 0.22, t / 0.6) : mix(0.22, 0.0, clamp((t - 0.6) / 0.4, 0.0, 1.0)); col += uHazeColor * (pool * (0.55 + 0.45 * chord)) * uHaze;',
    '    float e = length(qq - vec2(0.0, 0.2)) / 1.2; col += uEdgeColor * (0.5 * pow(smoothstep(0.62, 1.0, e), 1.4)) * (0.5 + 0.5 * uHaze);',
    '  }',
    '  float dr = r - R; float halo = 1.0 - smoothstep(R * 0.05, R * 0.105, abs(dr - R * 0.0213)); col += uRimDeep * (0.18 * halo * topDim) * uGlow; col += uRim * (0.12 * bell(dr + R * 0.0383, R * 0.032)) * uGlow; col += uRim * (0.32 * bell(dr, max(R * 0.0117, 0.006)));',
    '  float amp = R * 0.016 * (0.3 + 1.4 * uCrackle); float jitterAmp = R * 0.0048 * (0.3 + 1.4 * uCrackle); float flareAmp = R * 0.064 * (0.4 + 1.2 * uCrackle) * uFlares * 1.6;',
    '  if (abs(dr) < amp * 2.0 + flareAmp + R * 0.3) {',
    '    for (int k = 0; k < 8; k++) {',
    '      if (float(k) >= uStrands) break; vec4 m = uHarmonics[k]; vec4 lead = uRates[k] * uTime + uPhases[k]; float wave = dot(vec4(0.35, 0.3, 0.22, 0.13), sin(m * theta + lead)); float jit = (fract(sin(theta * 127.1 + uTime * 7.0 + float(k) * 13.7)) - 0.5) * jitterAmp; float rc = R + amp * wave + jit; float d = abs(r - rc);',
    '      float swell = 0.8 + 0.4 * (0.5 + 0.5 * sin(3.0 * theta + uTime * 0.7)); float width = 0.006 * swell; float core = exp(-d * d / (width * width)); float sheath = exp(-d * d / (width * width * 3.0)); col += uRimHot * 0.8 * core + uRim * 0.32 * sheath;',
    '      vec3 fargs = uFlareHarmonics[k].xyz * theta + uFlareRates[k].xyz * uTime + uFlarePhases[k].xyz; float flare = max(0.0, (sin(fargs.x) + sin(fargs.y) + sin(fargs.z)) / 3.0); flare = (flare * flare) * flareAmp; float dw = abs(r - rc - flare); float dm = abs(r - rc - flare * 0.6); float dn = abs(r - rc - flare * 0.25);',
    '      col += uRimDeep * (0.07 * bell(dw, R * 0.09) + 0.16 * bell(dw, R * 0.05)); col += uRimMid * 0.28 * bell(dm, R * 0.027) + uRim * 0.38 * bell(dn, R * 0.013);',
    '    }',
    '  }',
    '  for (int i = 0; i < 4; i++) {',
    '    vec4 arc = uArcs[i]; if (arc.w <= 0.002) continue; float mid = arc.x + arc.y * 0.5; vec2 center = R * 0.93 * vec2(cos(mid), sin(mid)); if (distance(q, center) > R * (abs(arc.y) * 0.6 + 0.1) + 0.2) continue;',
    '    float ar = R * 0.955; vec2 a0 = ar * vec2(cos(arc.x), sin(arc.x)); vec2 a2 = ar * vec2(cos(arc.x + arc.y), sin(arc.x + arc.y)); vec2 a1 = R * (0.955 - arc.z) * vec2(cos(mid), sin(mid)); float dmin = 1e5; float along = 0.0; vec2 prev = a0;',
    '    for (int s = 1; s <= 10; s++) {',
    '      float u = float(s) / 10.0; vec2 b = mix(mix(a0, a1, u), mix(a1, a2, u), u); vec2 pa = q - prev; vec2 ba = b - prev; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0); float dist = length(pa - ba * h); if (dist < dmin) { dmin = dist; along = (float(s) - 1.0 + h) / 10.0; } prev = b;',
    '    }',
    '    float taper = sqrt(max(sin(3.14159265 * along), 0.0)); float arcWidth = 0.006 * (0.55 + 0.6 * taper); float arcCore = exp(-dmin * dmin / (arcWidth * arcWidth)); float arcGlow = exp(-dmin * dmin / (arcWidth * arcWidth * 12.0)); col += (uSpark * 0.95 * arcCore + uSparkGlow * 0.4 * arcGlow) * arc.w * taper;',
    '  }',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
].join('\n');

export const CR_DUST_VERT = [
    'precision highp float;', 'attribute vec4 aSeed;', 'attribute vec3 aColor;', 'varying vec3 vColor;', 'uniform float uTime;', 'uniform float uTwinkle;', 'uniform float uDepth;', 'uniform float uPointScale;', 'uniform float uRadius;', 'uniform float uScale;', 'uniform vec3 uRimTone;',
    'void main() {',
    '  vec3 p = position; float travel = aSeed.x; float phase = aSeed.y; float period = aSeed.z; float sizeSeed = aSeed.w; float u = fract(uTime / period + phase); float life = sin(3.14159265 * u); p.y += travel * (u - 0.5);',
    '  float w1 = 0.8 + 2.4 * fract(phase * 7.0); float w2 = 0.8 + 2.4 * fract(phase * 13.0); p += 0.005 * vec3(sin(uTime * w1 + phase * 40.0), cos(uTime * w2 + phase * 30.0), sin(uTime * (w1 + w2) * 0.5 + phase * 20.0));',
    '  float len = length(p); if (len > 0.975) p *= 0.975 / len; float front = p.z * 0.5 + 0.5; float depthSize = mix(1.0, 0.7 + 0.6 * front, uDepth); float depthLight = mix(1.0, 0.35 + 0.8 * front, uDepth);',
    '  float blink = sin(uTime * (2.0 + 6.0 * fract(phase * 17.0)) + phase * 6.2831853); float twinkle = mix(1.0, smoothstep(-0.9, -0.6, blink), uTwinkle); vec4 mv = modelViewMatrix * vec4(p * uRadius, 1.0); gl_Position = projectionMatrix * mv;',
    '  float size = sizeSeed * uPointScale * (0.35 + 0.95 * life) * depthSize; gl_PointSize = size * (uScale / max(0.1, -mv.z)); float rimLit = smoothstep(0.8, 0.97, length(p.xy)); vec3 color = aColor + uRimTone * rimLit * rimLit * 0.12; vColor = color * (0.6 + 0.4 * fract(phase * 11.0)) * life * twinkle * depthLight;',
    '}'
].join('\n');

export const CR_DUST_FRAG = [
    'precision highp float;', 'varying vec3 vColor;', 'uniform float uShape;',
    'void main() {',
    '  vec2 q = (gl_PointCoord - 0.5) * 2.0; float cover;',
    '  if (uShape < 0.5) { cover = (1.0 - abs(q.x)) * (1.0 - abs(q.y)); } else { cover = 1.0 - length(q); }',
    '  cover = clamp(cover, 0.0, 1.0); if (cover <= 0.0) discard; gl_FragColor = vec4(vColor, 1.0) * cover;',
    '}'
].join('\n');

// 组装水晶球的主函数
export function createCrystalizedBall(baseHex, radius, opts, THREE) {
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

    const hit = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.1, 16, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    group.add(hit);

    const rimUniforms = {
        uMargin: { value: margin }, uTime: { value: 0 }, uStrands: { value: strands }, uCrackle: { value: crackle }, uFlares: { value: flares }, uGlow: { value: glow }, uHaze: { value: haze }, uFill: { value: fill },
        uRim: { value: palette.rim }, uRimHot: { value: palette.rimHot }, uRimMid: { value: palette.rimMid }, uRimDeep: { value: palette.rimDeep }, uSpark: { value: palette.spark }, uSparkGlow: { value: palette.sparkGlow }, uHazeColor: { value: palette.haze }, uEdgeColor: { value: palette.edge },
        uHarmonics: { value: sd.harmonics }, uRates: { value: sd.rates }, uPhases: { value: sd.phases }, uFlareHarmonics: { value: sd.fh }, uFlareRates: { value: sd.fr }, uFlarePhases: { value: sd.fp }, uArcs: { value: new Float32Array(16) }
    };
    const rim = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
        vertexShader: CR_RIM_VERT, fragmentShader: CR_RIM_FRAG, uniforms: rimUniforms, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, side: THREE.DoubleSide
    }));
    rim.scale.set(2 * margin * radius, 2 * margin * radius, 1);
    group.add(rim);

    const dust = crystalDust(particleCount);
    const dustColors = new Float32Array(dust.count * 3);
    for (let i = 0; i < dust.count; i++) {
        const tc = palette.tones[dust.tone[i]];
        dustColors[i * 3] = tc.r; dustColors[i * 3 + 1] = tc.g; dustColors[i * 3 + 2] = tc.b;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dust.pos, 3));
    dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(dust.seed, 4));
    dustGeo.setAttribute('aColor', new THREE.BufferAttribute(dustColors, 3));
    const dustUniforms = {
        uTime: { value: 0 }, uTwinkle: { value: twinkle }, uDepth: { value: depth }, uPointScale: { value: 0.18 }, uRadius: { value: radius }, uScale: { value: 400 }, uShape: { value: 0 }, uRimTone: { value: palette.rim }
    };
    const dustPoints = new THREE.Points(dustGeo, new THREE.ShaderMaterial({
        vertexShader: CR_DUST_VERT, fragmentShader: CR_DUST_FRAG, uniforms: dustUniforms, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true
    }));
    group.add(dustPoints);

    const arcs = [];
    let rimTime = 0, dustTime = 0, nextArc = 0.3;

    return {
        group, hit,
        update(dt, camera, renderer) {
            rimTime += dt * speed * 2; dustTime += dt * dustSpeed;
            if (sparks > 0.01) {
                nextArc -= dt * sparks * 2;
                if (nextArc <= 0) {
                    arcs.push({ start: Math.random() * Math.PI * 2, span: (0.05 + Math.random() * 0.07) * (Math.random() < 0.5 ? -1 : 1), curl: 0.02 + Math.random() * 0.04, life: 0, duration: 0.2 + Math.random() * 0.2, drift: (Math.random() - 0.5) * 0.3, strength: 0.8 + Math.random() * 0.6 });
                    nextArc = 0.15 + Math.random() * 0.6;
                }
            }
            for (let i = arcs.length - 1; i >= 0; i--) {
                const a = arcs[i]; a.life += dt * speed; a.start += a.drift * dt; if (a.life >= a.duration) arcs.splice(i, 1);
            }
            const arcData = rimUniforms.uArcs.value; arcData.fill(0);
            for (let i = 0; i < 4; i++) {
                const a = arcs[i]; if (a) { arcData[i * 4] = a.start; arcData[i * 4 + 1] = a.span; arcData[i * 4 + 2] = a.curl; arcData[i * 4 + 3] = Math.sin((Math.PI * a.life) / a.duration) * a.strength; }
            }
            rimUniforms.uTime.value = rimTime; dustUniforms.uTime.value = dustTime; dustUniforms.uScale.value = renderer.domElement.height * 0.5;
            rim.quaternion.copy(camera.quaternion);
            dustPoints.rotation.x = sway * 0.12 * Math.sin(dustTime * 0.17 + 1.3);
            dustPoints.rotation.z = sway * 0.42 * Math.sin(dustTime * 0.23);
        }
    };
}
