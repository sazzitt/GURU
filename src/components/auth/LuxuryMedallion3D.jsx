import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

// Exact pixel-measured geometry from public/levelup-logo.jpg (1024x1024)
const IMG_OUTER_SPAN = 0.616;     // outer gold octagon spans 19.2% .. 80.8%
const WATCH_FLAT_WIDTH = 3.24;    // world units flat-to-flat diameter
const HW = WATCH_FLAT_WIDTH / 2;  // 1.620
const S_IMG = WATCH_FLAT_WIDTH / IMG_OUTER_SPAN; // 5.2597
const FLAT_HALF = 0.135 * S_IMG;  // 0.710 (measured flat spans 36.5%..63.5%)
const DIAL_HOLE_R = 0.236 * S_IMG; // 1.241 (measured inner ring radius 241.5/1024)

// Exact pixel-measured GLSL UV coordinates inside public/levelup-logo.jpg (origin bottom-left)
const STAR_UV = new THREE.Vector2(0.499, 0.654);
const GEM_UVS = [
  new THREE.Vector2(0.416, 0.345), // mint (Physical)
  new THREE.Vector2(0.457, 0.333), // lavender (Mental)
  new THREE.Vector2(0.499, 0.330), // pearl (College)
  new THREE.Vector2(0.542, 0.332), // sky (AI/ML)
  new THREE.Vector2(0.589, 0.341), // gold (Hackathons)
];
const GEM_COLORS = [
  new THREE.Color(0x8cf5b2),
  new THREE.Color(0xcfc2ff),
  new THREE.Color(0xffffff),
  new THREE.Color(0x8cc8ff),
  new THREE.Color(0xffe082),
];

function createExactOctagonShape(scale = 1) {
  const f = FLAT_HALF * scale;
  const h = HW * scale;
  const s = new THREE.Shape();
  s.moveTo(f, h);
  s.lineTo(h, f);
  s.lineTo(h, -f);
  s.lineTo(f, -h);
  s.lineTo(-f, -h);
  s.lineTo(-h, -f);
  s.lineTo(-h, f);
  s.lineTo(-f, h);
  s.closePath();
  return s;
}

/** Assigns world-space planar UVs aligned pixel-for-pixel to public/levelup-logo.jpg */
function applyLogoPlanarUVs(geometry) {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / S_IMG + 0.5;
    const v = pos.getY(i) / S_IMG + 0.5;
    uv.setXY(i, Math.min(0.998, Math.max(0.002, u)), Math.min(0.998, Math.max(0.002, v)));
  }
  uv.needsUpdate = true;
}

/**
 * Balanced Rolex/Apple macro cyclorama softbox environment:
 * Soft studio emerald-slate wrap (eliminates pitch-black sides at steep angles)
 * paired with gentle calibrated strip softboxes (zero harsh white hotspot glare).
 */
function buildStudioSoftboxScene() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x162920);

  const addPanel = (w, h, color, intensity, pos, rot) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide,
      })
    );
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    s.add(m);
  };

  addPanel(3.4, 13.0, 0xfff8ec, 2.2, [-8.2, 1.4, 5.0], [0, Math.PI * 0.34, 0]);
  addPanel(2.8, 11.5, 0xd4ffea, 1.65, [8.2, 0.4, 4.6], [0, -Math.PI * 0.36, 0]);
  addPanel(12.0, 4.4, 0xfff4df, 1.35, [0, 8.0, 2.8], [Math.PI * 0.42, 0, 0]);
  addPanel(10.0, 3.0, 0x2f7d56, 1.25, [0, -6.8, 3.4], [-Math.PI * 0.4, 0, 0]);
  addPanel(1.8, 9.0, 0xffe6b0, 1.9, [5.4, 3.0, -5.0], [0, Math.PI * 0.78, 0]);
  return s;
}

/** Fine anisotropic CNC brushed metal bump map for the solid 3D titanium & gold chassis flanks */
function createBrushedMetalBump(maxAniso) {
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y++) {
    const v = 108 + Math.floor(Math.random() * 40);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, S, 1);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Extracts real pixel-accurate PBR maps (roughness, metalness, relief normal)
 * directly from the actual Nano Banana master render (public/levelup-logo.jpg),
 * so every gold chamfer and brushed titanium grain catches real 3D studio light!
 */
function synthesizeLogoPBRMaps(img, maxAniso) {
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0, S, S);
  const src = ctx.getImageData(0, 0, S, S).data;

  const metalC = document.createElement('canvas');
  metalC.width = S; metalC.height = S;
  const mCtx = metalC.getContext('2d');
  const mImg = mCtx.createImageData(S, S);

  const roughC = document.createElement('canvas');
  roughC.width = S; roughC.height = S;
  const rCtx = roughC.getContext('2d');
  const rImg = rCtx.createImageData(S, S);

  const height = new Float32Array(S * S);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const r = src[i] / 255;
      const g = src[i + 1] / 255;
      const b = src[i + 2] / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const goldness = Math.max(0, Math.min(1, (r - b - 0.08) * 3.8)) * Math.max(0, Math.min(1, (lum - 0.24) * 3.0));

      // Gold bevels = satin-bright metalness, balanced roughness
      // Emerald titanium = rich readable satin finish at every viewing angle
      // Engraved dark compass ticks = subtle recessed shadow
      const metal = lum < 0.09 ? 0.12 : 0.32 + goldness * 0.38;
      const rough = lum < 0.09 ? 0.65 : 0.42 - goldness * 0.18;

      const mv = Math.round(metal * 255);
      const rv = Math.round(Math.max(0.08, Math.min(0.85, rough)) * 255);
      mImg.data[i] = mv; mImg.data[i + 1] = mv; mImg.data[i + 2] = mv; mImg.data[i + 3] = 255;
      rImg.data[i] = rv; rImg.data[i + 1] = rv; rImg.data[i + 2] = rv; rImg.data[i + 3] = 255;

      // Height relief: bright gold bevels & engraved highlights pop cleanly
      height[y * S + x] = lum * 0.65 + goldness * 0.35;
    }
  }
  mCtx.putImageData(mImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  // Convert height field -> tangent-space Normal map via Sobel gradients
  const normC = document.createElement('canvas');
  normC.width = S; normC.height = S;
  const nCtx = normC.getContext('2d');
  const nImg = nCtx.createImageData(S, S);
  const strength = 2.6;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(S - 1, x + 1);
      const ym = Math.max(0, y - 1);
      const yp = Math.min(S - 1, y + 1);
      const dx = (height[y * S + xp] - height[y * S + xm]) * strength;
      const dy = (height[yp * S + x] - height[ym * S + x]) * strength;
      let nx = -dx;
      let ny = dy;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen; ny *= invLen; nz *= invLen;

      const i = (y * S + x) * 4;
      nImg.data[i] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nImg.data[i + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  const metalMap = new THREE.CanvasTexture(metalC);
  const roughMap = new THREE.CanvasTexture(roughC);
  const normalMap = new THREE.CanvasTexture(normC);
  [metalMap, roughMap, normalMap].forEach((t) => {
    t.anisotropy = maxAniso;
    t.needsUpdate = true;
  });

  return { metalMap, roughMap, normalMap };
}

/**
 * Custom GLSL Photorealistic Inner Dial Shader:
 * - Uses the real raytraced Nano Banana artwork (public/levelup-logo.jpg)
 * - Adds real-time stereo 3D height parallax as the watch rotates & follows the cursor
 *   (so the emerald crystal chevron, Polaris star, and 5 baguette gems float physically
 *    inside the recessed circular cavity beneath the curved sapphire dome!)
 * - Adds crisp travelling softbox caustic sweep, sequential diamond gem fire, and
 *   seamless crystal transparency during Act II (`aperture`)!
 */
function createParallaxDialMaterial(logoTex) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTex: { value: logoTex },
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uSweep: { value: -0.5 },
      uStarGlow: { value: 0.0 },
      uGemGlows: { value: [0, 0, 0, 0, 0] },
      uGemUvs: { value: GEM_UVS },
      uGemCols: { value: GEM_COLORS },
      uStarUv: { value: STAR_UV },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vViewTangent;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vec3 toCamWorld = normalize(cameraPosition - worldPos.xyz);
        // Project view ray cleanly into the watch face local XY space for true 3D stereo parallax!
        vec3 tRight = normalize((modelMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
        vec3 tUp = normalize((modelMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        vec3 tNorm = normalize((modelMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
        float nz = max(0.35, dot(toCamWorld, tNorm));
        vViewTangent = vec3(dot(toCamWorld, tRight) / nz, dot(toCamWorld, tUp) / nz, nz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      varying vec3 vViewTangent;

      uniform sampler2D uTex;
      uniform float uTime;
      uniform float uOpacity;
      uniform float uSweep;
      uniform float uStarGlow;
      uniform float uGemGlows[5];
      uniform vec2 uGemUvs[5];
      uniform vec3 uGemCols[5];
      uniform vec2 uStarUv;

      void main() {
        vec2 centered = vUv - 0.5;
        float r = length(centered);

        // Two-pass stereo height parallax sampling (deep obsidian recessed behind crystal peak!)
        float rawH = dot(texture2D(uTex, vUv).rgb, vec3(0.299, 0.587, 0.114));
        float depthOffset = (smoothstep(0.08, 0.72, rawH) - 0.42) * 0.017;
        vec2 pUv = clamp(vUv + vViewTangent.xy * depthOffset, 0.002, 0.998);

        // Slight inner refraction edge curve near the sapphire bezel rim
        float rimLens = smoothstep(0.18, 0.242, r);
        pUv = mix(pUv, pUv - centered * 0.025, rimLens);

        vec3 col = texture2D(uTex, pUv).rgb;

        // Delicate warm-gold softbox specular ribbon (no washed-out hotspot!)
        float diag = (pUv.x - 0.5) * 0.8 + (pUv.y - 0.5) * 0.6;
        float dBand = (diag - uSweep) * 9.5;
        float band = exp(-(dBand * dBand));
        float facetMask = smoothstep(0.18, 0.78, dot(col, vec3(0.299, 0.587, 0.114)));
        col += vec3(1.0, 0.95, 0.84) * band * facetMask * 0.16;

        // Subtle internal emerald fire breath across the faceted crystal chevron
        float peakMask = smoothstep(0.39, 0.46, pUv.y) * (1.0 - smoothstep(0.56, 0.62, pUv.y)) *
                         smoothstep(0.34, 0.41, pUv.x) * (1.0 - smoothstep(0.59, 0.66, pUv.x));
        float gFire = max(0.0, col.g - col.r * 0.78) * peakMask;
        col += vec3(0.32, 0.96, 0.58) * gFire * (0.1 + 0.06 * sin(uTime * 1.9));

        // Precision sequential diamond glint centered dead-on each of the 5 baguette gemstones!
        for (int i = 0; i < 5; i++) {
          vec2 d = (pUv - uGemUvs[i]) * vec2(1.0, 0.78);
          float dist = length(d);
          float halo = exp(-dist * dist * 6800.0);
          float crossRay = exp(-abs(d.x) * 340.0) * exp(-abs(d.y) * 110.0) +
                           exp(-abs(d.y) * 340.0) * exp(-abs(d.x) * 110.0);
          col += mix(uGemCols[i], vec3(1.0), 0.55) * (halo * 0.48 + crossRay * 0.3) * uGemGlows[i];
        }

        // Crisp restrained Polaris star optical awakening centered at (0.499, 0.654)
        vec2 sd = pUv - uStarUv;
        float sDist = length(sd);
        float sCore = exp(-sDist * sDist * 2600.0);
        float sCross = exp(-abs(sd.x) * 165.0) * exp(-abs(sd.y) * 42.0) +
                       exp(-abs(sd.y) * 165.0) * exp(-abs(sd.x) * 42.0);
        col += vec3(1.0, 0.92, 0.72) * (sCore * 0.28 + sCross * 0.18) * uStarGlow;

        // Soft physical ambient occlusion shadow right inside the circular gold bezel lip
        float ao = 1.0 - smoothstep(0.214, 0.242, r) * 0.28;
        col *= ao;

        // Clean circular alpha trim matching the recessed bezel aperture
        float mask = 1.0 - smoothstep(0.236, 0.246, r);
        gl_FragColor = vec4(col, mask * uOpacity);
      }
    `,
  });
}

/**
 * PHOTOREALISTIC 3D WATCH MEDALLION
 * Combines the actual Nano Banana 1024px raytraced masterpiece with real physical 3D
 * machined case thickness, chamfered gold flanks, PBR normal/metalness/roughness maps,
 * stereo inner-dial height parallax, curved domed sapphire glass, and live studio reflections.
 */
export default function LuxuryMedallion3D({ stage, onFallback }) {
  const hostRef = useRef(null);
  const stageRef = useRef(stage);
  const stageAtRef = useRef(performance.now());
  const mouseRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  useEffect(() => {
    stageRef.current = stage;
    stageAtRef.current = performance.now();
  }, [stage]);

  const active = stage === 'medallion' || stage === 'aperture';

  useEffect(() => {
    if (!active) return undefined;
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onFallback?.();
      return undefined;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 1);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, w / Math.max(h, 1), 0.1, 45);
    camera.position.set(0, 0, 9.4);

    // Custom studio macro softbox HDR environment
    let pmrem = null;
    let envRT = null;
    let softboxScene = null;
    try {
      pmrem = new THREE.PMREMGenerator(renderer);
      softboxScene = buildStudioSoftboxScene();
      envRT = pmrem.fromScene(softboxScene, 0.04);
      scene.environment = envRT.texture;
    } catch {
      // safe fallback
    }

    // Balanced macro studio lighting rig (keeps dial & bezel richly matched with zero glare!)
    const amb = new THREE.AmbientLight(0xeef8f2, 0.95);
    const key = new THREE.DirectionalLight(0xfff6e6, 1.35);
    key.position.set(3.8, 4.2, 6.8);
    const fill = new THREE.DirectionalLight(0xd4f2e1, 0.75);
    fill.position.set(-4.6, -1.2, 5.2);
    const rim = new THREE.DirectionalLight(0xc2f7da, 0.95);
    rim.position.set(-5.0, 1.5, -2.5);
    const sweep = new THREE.PointLight(0xfff8e6, 0, 16);
    sweep.position.set(-4.2, 1.2, 4.4);
    scene.add(amb, key, fill, rim, sweep);

    // Whisper-light optical bloom (kiss of sheen, ZERO glare!)
    let composer = null;
    try {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.08, 0.3, 0.96));
      composer.addPass(new OutputPass());
    } catch {
      composer = null;
    }

    // Soft studio radial velvet emerald halo behind the watch seal
    const haloCv = document.createElement('canvas');
    haloCv.width = 256; haloCv.height = 256;
    const hCtx = haloCv.getContext('2d');
    const hGrad = hCtx.createRadialGradient(128, 128, 14, 128, 128, 128);
    hGrad.addColorStop(0, 'rgba(28, 92, 62, 0.44)');
    hGrad.addColorStop(0.42, 'rgba(12, 44, 30, 0.18)');
    hGrad.addColorStop(1, 'rgba(5, 13, 9, 0)');
    hCtx.fillStyle = hGrad;
    hCtx.fillRect(0, 0, 256, 256);
    const haloTex = new THREE.CanvasTexture(haloCv);
    const haloMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(8.8, 8.8),
      new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, opacity: 0.92, depthWrite: false })
    );
    haloMesh.position.z = -1.7;
    scene.add(haloMesh);

    const watchGroup = new THREE.Group();
    watchGroup.visible = false; // Stay hidden until photorealistic texture is uploaded (zero black-dial flash!)
    scene.add(watchGroup);

    const brushedBump = createBrushedMetalBump(maxAniso);
    let alive = true;
    let texReady = false;
    let texReadyAt = performance.now();
    const pbrMaps = [];

    // Load the actual 1024px Nano Banana master render
    const logoTex = new THREE.TextureLoader().load('/levelup-logo.jpg', (tex) => {
      if (!alive) return;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      texReady = true;
      texReadyAt = performance.now();
      watchGroup.visible = true;
      try {
        const maps = synthesizeLogoPBRMaps(tex.image, maxAniso);
        pbrMaps.push(maps.metalMap, maps.roughMap, maps.normalMap);
        bezelFaceMat.metalnessMap = maps.metalMap;
        bezelFaceMat.roughnessMap = maps.roughMap;
        bezelFaceMat.normalMap = maps.normalMap;
        bezelFaceMat.normalScale = new THREE.Vector2(0.75, 0.75);
        bezelFaceMat.needsUpdate = true;
      } catch {
        // graceful fallback keeping base photorealistic map
      }
    });
    logoTex.colorSpace = THREE.SRGBColorSpace;
    logoTex.anisotropy = maxAniso;

    // 1. Real 3D extruded octagonal bezel chassis with solid CNC brushed titanium & gold flanks
    const bodyShape = createExactOctagonShape(1.0);
    const hole = new THREE.Path();
    hole.absarc(0, 0, DIAL_HOLE_R, 0, Math.PI * 2, true);
    bodyShape.holes.push(hole);

    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.036,
      bevelSize: 0.022,
      bevelSegments: 5,
      curveSegments: 72,
    });
    bodyGeo.translate(0, 0, -0.28);

    const sideGoldMat = new THREE.MeshStandardMaterial({
      color: 0xd9b86c,
      metalness: 0.98,
      roughness: 0.16,
      bumpMap: brushedBump,
      bumpScale: 0.012,
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, sideGoldMat);
    watchGroup.add(bodyMesh);

    // Outer solid brushed emerald-titanium mid-case collar around the flanks
    const collarShape = createExactOctagonShape(1.012);
    collarShape.holes.push(createExactOctagonShape(0.985));
    const collarGeo = new THREE.ExtrudeGeometry(collarShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.014,
      bevelSegments: 3,
    });
    collarGeo.translate(0, 0, -0.23);
    const sideTiMat = new THREE.MeshStandardMaterial({
      color: 0x1a4d36,
      metalness: 0.9,
      roughness: 0.26,
      bumpMap: brushedBump,
      bumpScale: 0.014,
    });
    watchGroup.add(new THREE.Mesh(collarGeo, sideTiMat));

    // 2. Photorealistic front octagonal bezel face (exact Nano Banana pixels + synthesized PBR!)
    const faceShape = createExactOctagonShape(1.004);
    const faceHole = new THREE.Path();
    faceHole.absarc(0, 0, DIAL_HOLE_R, 0, Math.PI * 2, true);
    faceShape.holes.push(faceHole);
    const faceGeo = new THREE.ShapeGeometry(faceShape, 72);
    applyLogoPlanarUVs(faceGeo);

    const bezelFaceMat = new THREE.MeshStandardMaterial({
      map: logoTex,
      metalness: 0.5,
      roughness: 0.48,
      envMapIntensity: 0.72,
      emissive: 0x0b2217,
      emissiveIntensity: 0.12,
    });
    const bezelFace = new THREE.Mesh(faceGeo, bezelFaceMat);
    bezelFace.position.z = 0.04;
    watchGroup.add(bezelFace);

    // Inner circular dark brushed barrel wall so sharp 3D angles never show a gap
    const barrelMat = new THREE.MeshStandardMaterial({
      color: 0x0b2418,
      metalness: 0.75,
      roughness: 0.35,
      side: THREE.BackSide,
    });
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(DIAL_HOLE_R, DIAL_HOLE_R, 0.14, 72, 1, true),
      barrelMat
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = -0.02;
    watchGroup.add(barrel);

    // Solid brushed titanium caseback disc so angled edges look like a real machined watch
    const backShape = createExactOctagonShape(0.99);
    const backMat = new THREE.MeshStandardMaterial({
      color: 0x0b2117,
      metalness: 0.88,
      roughness: 0.3,
      bumpMap: brushedBump,
      bumpScale: 0.01,
    });
    const backPlate = new THREE.Mesh(new THREE.ShapeGeometry(backShape), backMat);
    backPlate.rotation.y = Math.PI;
    backPlate.position.z = -0.32;
    watchGroup.add(backPlate);

    // 3. Recessed Photorealistic Inner Dial with REAL Stereo 3D Parallax & Sequential Gem Glints!
    const dialGeo = new THREE.CircleGeometry(DIAL_HOLE_R + 0.04, 96);
    applyLogoPlanarUVs(dialGeo);
    const dialMat = createParallaxDialMaterial(logoTex);
    const dialMesh = new THREE.Mesh(dialGeo, dialMat);
    dialMesh.position.z = -0.055;
    watchGroup.add(dialMesh);

    // 4. Double AR-coated curved sapphire rim glint ONLY at grazing edges!
    // Center stays 100% crystal-clear obsidian (eliminates milky washed-out dial glare!).
    const domeGeo = new THREE.SphereGeometry(2.58, 64, 32, 0, Math.PI * 2, 0, 0.495);
    domeGeo.rotateX(Math.PI / 2);
    const domeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uOpacity: { value: 1.0 },
      },
      vertexShader: `
        varying vec3 vNorm;
        varying vec3 vView;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vNorm = normalize(mat3(modelMatrix) * normal);
          vView = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        precision highp float;
        varying vec3 vNorm;
        varying vec3 vView;
        uniform float uOpacity;
        void main() {
          float ndv = clamp(dot(normalize(vNorm), normalize(vView)), 0.0, 1.0);
          float fres = pow(max(1.0 - ndv, 0.0001), 3.4);
          // Delicate anti-reflective sapphire cyan-emerald rim kiss only near curved edge
          vec3 arCol = mix(vec3(0.75, 0.98, 0.88), vec3(0.95, 0.98, 1.0), fres);
          gl_FragColor = vec4(arCol, fres * 0.24 * uOpacity);
        }
      `,
    });
    const domeMesh = new THREE.Mesh(domeGeo, domeMat);
    domeMesh.position.z = -2.23;
    watchGroup.add(domeMesh);

    const bezelMats = [sideGoldMat, sideTiMat, bezelFaceMat, barrelMat, backMat];

    const onResize = () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      camera.aspect = nw / Math.max(nh, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      composer?.setSize(nw, nh);
    };
    const onMove = (e) => {
      mouseRef.current.tx = e.clientX / Math.max(window.innerWidth, 1) - 0.5;
      mouseRef.current.ty = e.clientY / Math.max(window.innerHeight, 1) - 0.5;
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('mousemove', onMove, { passive: true });

    let raf = 0;
    let aperturePrepped = false;

    const renderFrame = (now) => {
      if (!alive) return;
      const t = texReady ? Math.max(0, (now - texReadyAt) / 1000) : 0;
      const st = stageRef.current;
      const stT = Math.max(0, (now - stageAtRef.current) / 1000);

      const m = mouseRef.current;
      m.x += (m.tx - m.x) * 0.058;
      m.y += (m.ty - m.y) * 0.058;

      const turn = Math.min(1, t / 1.55);
      const turnEase = 1 - Math.pow(1 - turn, 4);

      dialMat.uniforms.uTime.value = t;

      if (st === 'medallion') {
        // Seated slightly higher (+0.34) so LEVEL UP / 2027 sits cleanly beneath with museum spacing!
        watchGroup.position.set(0, 0.34, 0);
        watchGroup.scale.setScalar(0.9 + turnEase * 0.08);
        // Controlled showcase angle shows real 3D chamfered gold flanks while keeping face fully lit!
        watchGroup.rotation.y = (1 - turnEase) * -0.44 + Math.sin(t * 0.65) * 0.07 + m.x * 0.32;
        watchGroup.rotation.x = (1 - turnEase) * 0.12 - m.y * 0.2;

        // Silky studio softbox sheen sweep (no hotspot blobs!)
        const sp = Math.max(0, Math.min(1, (t - 0.15) / 1.55));
        sweep.position.set(-5.0 + sp * 10.0, 1.8 - sp * 1.1, 4.4);
        sweep.intensity = Math.sin(sp * Math.PI) * 6.5;
        dialMat.uniforms.uSweep.value = -0.55 + sp * 1.1;

        // Sequential crisp diamond glints hitting the exact 5 measured baguette gemstone UVs
        const glows = dialMat.uniforms.uGemGlows.value;
        for (let i = 0; i < 5; i++) {
          const gp = Math.max(0, Math.min(1, (t - (0.3 + i * 0.16)) / 0.5));
          glows[i] = Math.sin(gp * Math.PI) * 0.65 + (gp >= 1 ? 0.14 : 0);
        }

        // Restrained Polaris star awakening right after the 5th gem sparkles
        const starP = Math.max(0, Math.min(1, (t - 1.1) / 0.58));
        dialMat.uniforms.uStarGlow.value = 0.2 + Math.sin(starP * Math.PI * 0.5) * 0.36 + Math.sin(t * 2.8) * 0.05;

        camera.position.set(m.x * 0.28, 0.12 - m.y * 0.16, 9.45 - turnEase * 0.42);
        camera.lookAt(0, 0.12, 0);

        renderer.setClearColor(0x050d09, 1);
        if (composer) composer.render();
        else renderer.render(scene, camera);
      } else if (st === 'aperture') {
        // Inner photorealistic dial + dome melt crystal clear FIRST so the live waterfall pours
        // right through the real solid 3D octagonal titanium & 18K gold watch frame!
        if (!aperturePrepped) {
          aperturePrepped = true;
          haloMesh.visible = false;
          backPlate.visible = false;
          bezelMats.forEach((mat) => { mat.transparent = true; mat.needsUpdate = true; });
        }

        const p = Math.min(1, stT / 1.45);
        const ease = p * p * (3 - 2 * p);
        const innerFade = Math.max(0, 1 - Math.max(0, (p - 0.04) / 0.42));
        const bezelFade = Math.max(0, 1 - Math.max(0, (p - 0.44) / 0.5));

        dialMat.uniforms.uOpacity.value = innerFade;
        domeMat.uniforms.uOpacity.value = innerFade;
        bezelMats.forEach((mat) => { mat.opacity = bezelFade; });

        watchGroup.position.set(0, 0.34 * (1 - ease), 0);
        watchGroup.rotation.y = m.x * 0.12;
        watchGroup.rotation.x = -m.y * 0.08;
        watchGroup.scale.setScalar(0.98 + Math.pow(p, 1.75) * 5.2);
        sweep.intensity = Math.max(0, (1 - p) * 5);

        camera.position.set(0, 0, 9.03 - ease * 5.2);
        camera.lookAt(0, 0, 0);

        renderer.setRenderTarget(null);
        renderer.setClearColor(0x000000, 0);
        renderer.clear(true, true, true);
        renderer.render(scene, camera);
      }

      raf = requestAnimationFrame(renderFrame);
    };

    raf = requestAnimationFrame(renderFrame);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mousemove', onMove);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose?.();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach((mm) => mm.dispose?.());
          else o.material.dispose?.();
        }
      });
      softboxScene?.traverse((o) => {
        o.geometry?.dispose?.();
        o.material?.dispose?.();
      });
      pbrMaps.forEach((t) => t.dispose());
      logoTex.dispose();
      brushedBump.dispose();
      haloTex.dispose();
      envRT?.dispose?.();
      pmrem?.dispose?.();
      composer?.dispose?.();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [active, onFallback]);

  if (!active) return null;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[26] h-full w-full"
    />
  );
}
