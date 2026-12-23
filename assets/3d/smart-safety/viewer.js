// Smart Safety goggles, interactive viewer (three.js r187, bundled next to this file).
// goggles.glb is the model; ao.bin holds one baked ambient occlusion byte per vertex, in mesh order.

const asset = (path) => new URL(path, import.meta.url).href;
const DEG = Math.PI / 180;
const MM = 0.001;
const MAX_PITCH = 35 * DEG;
const HOME_YAW = 30 * DEG;
const HOME_PITCH = 4 * DEG;
const TURN_SECONDS = 24;
const ANGLES = 72;
const MODEL_BYTES = 1820080; // size of goggles.glb, for the loading bar

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const angleDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
// Same curve as partShift() in the shaders.
const partProgress = (explode, delay) => smooth(clamp((explode - delay * 0.4) / 0.6, 0, 1));

// span: the area, in metres, that has to fit on screen once the camera has moved in.
const VISOR = 1;
const HAZARDS = 3;
const EXPLODED = 5;
const FEATURES = [
  { key: "camera", part: "Camera", point: [0, 0.0304, 0.0871], yaw: 14, pitch: 7, normal: [0, 0, 1], span: [0.1, 0.06], focus: [0, 0.024, 0.087] },
  { key: "visor", part: "Visor", point: [-0.036, 0.005, 0.0742], yaw: -7, pitch: 2, normal: [-0.28, 0, 0.96], span: [0.182, 0.098], focus: [0, -0.004, 0.07] },
  { key: "sensors", part: "R | corner", point: [0.0664, 0.0249, 0.0606], yaw: 34, pitch: 8, normal: [0.65, 0, 0.76], span: [0.084, 0.05] },
  { key: "hazards", part: "Right | hazard", point: [0.0808, -0.014, 0.037], yaw: 66, pitch: -4, normal: [1, 0, 0.03], span: [0.1, 0.06] },
  { key: "strap", part: "Harness", point: [0.057, -0.0047, -0.083], yaw: 146, pitch: 10, normal: [0.66, 0, -0.75], span: [0.13, 0.078] },
  { key: "explode", yaw: 62, pitch: 13 },
];

// Exploded view: offset in millimetres (x points away from the centre) and a 0..1 delay. First match wins.
const PARTS = [
  [/^Camera/, [0, 6, 100], 0],
  [/^[LR] \| (swept|worklight|indicator)/, [2, 9, 76], 0.2],
  [/^[LR] \| (corner|sensor)/, [9, 11, 80], 0.1],
  [/^Light guide/, [0, 0, 58], 0.35],
  [/^Visor/, [0, 0, 37], 0.55],
  [/^Aperture/, [0, 0, 15], 0.8],
  [/nose saddle/, [0, -13, 8], 0.6],
  [/^Face seal/, [0, 0, -36], 0.6],
  [/hazard/, [17, -5, 0], 0.3],
  [/plate screw/, [29, 0, 0], 0],
  [/service plate/, [17, 0, 0], 0.3],
  [/keyed amber/, [30, 0, -40], 0],
  [/aft electronics|inlay socket/, [16, 0, -40], 0.3],
  [/parting gasket/, [8, 0, -20], 0.5],
  [/interior harness/, [-8, 0, -40], 0.3],
  [/captive anchor|strap pivot/, [10, 0, -60], 0.2],
  [/elastic keeper/, [5, 0, -72], 0.1],
  [/^Harness/, [0, 0, -84], 0],
  [/^Adjuster/, [0, 0, -104], 0],
];

const COPY = {
  en: {
    title: "AR goggles",
    language: "Language",
    scene: "Interactive view of the Smart Safety AR goggles",
    hint: "Drag to rotate",
    keyboard: "Use the arrow keys to rotate. Press Escape to close a detail.",
    pause: "Pause rotation",
    play: "Start rotation",
    reset: "Reset view",
    close: "Close detail",
    parts: "Explore the goggles",
    loading: "Loading 3D model",
    unavailable: "Static product view",
    poster: "Graphite Smart Safety AR goggles with a curved smoked visor and a woven strap.",
    names: ["Camera", "AR lens", "Voice & sensors", "Hazard LEDs", "Strap", "Exploded view"],
    text: [
      "Image and sound analysis help diagnose machinery.",
      "Visual guidance appears in the field of view.",
      "The goggles support voice commands and connect with other equipment.",
      "Hazard detection pairs warnings with evacuation routing.",
      "The woven elastic strap wraps around the back of the head.",
      "Camera, light guide, lens, frame, face seal and strap, piece by piece.",
    ],
    scenes: ["Exit route", "Floor alert"],
    scenesLabel: "What the lens shows",
    ar: { turn: "50ft", exit: "Exit", time: "Est. TTE", minutes: "7 min", caution: "Caution", floor: "Slippery floor ahead" },
  },
  pt: {
    title: "Óculos de RA",
    language: "Idioma",
    scene: "Vista interativa dos óculos de realidade aumentada Smart Safety",
    hint: "Arraste para girar",
    keyboard: "Use as setas para girar. Pressione Escape para fechar um detalhe.",
    pause: "Pausar rotação",
    play: "Iniciar rotação",
    reset: "Restaurar vista",
    close: "Fechar detalhe",
    parts: "Explorar os óculos",
    loading: "Carregando modelo 3D",
    unavailable: "Vista estática do produto",
    poster: "Óculos Smart Safety na cor grafite com visor curvo fumê e tira de elástico trançado.",
    names: ["Câmera", "Lente de RA", "Voz e sensores", "LEDs de alerta", "Tira elástica", "Vista explodida"],
    text: [
      "A análise de imagens e sons auxilia no diagnóstico de máquinas.",
      "As orientações visuais aparecem no campo de visão.",
      "Os óculos aceitam comandos de voz e se conectam a outros equipamentos.",
      "A detecção de riscos combina alertas com rotas de evacuação.",
      "A tira de elástico trançado contorna a parte de trás da cabeça.",
      "Câmera, guia de luz, lente, armação, vedação e tira, peça por peça.",
    ],
    scenes: ["Rota de saída", "Alerta de piso"],
    scenesLabel: "O que a lente mostra",
    ar: { turn: "15 m", exit: "Saída", time: "Tempo est.", minutes: "7 min", caution: "Cuidado", floor: "Piso escorregadio" },
  },
};

const ICONS = {
  camera: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="12" cy="12" r="4"/>',
  visor: '<path d="M3 8q8-3 18 0l-1 8q-1 2-5 1l-2-3h-2l-2 3q-4 1-5-1Z"/>',
  sensors: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M6 11a6 6 0 0 0 12 0m-6 6v4m-3 0h6"/>',
  hazards: '<path d="m12 3 9 16H3Z"/><path d="M12 9v4m0 3h.01"/>',
  strap: '<path d="m3 9 6-2m6-1 6-2M3 16l6-2m6-1 6-2"/><rect x="9" y="5" width="6" height="12" rx="1" transform="rotate(-12 12 11)"/>',
  explode: '<path d="m12 3 7.500 3.800L12 10.600 4.500 6.800Z"/><path d="m4.500 12 7.500 3.800 7.500-3.800M4.500 17.200 12 21l7.500-3.800"/>',
  drag: '<path d="m4 9-3 3 3 3m16-6 3 3-3 3M2 12h6m8 0h6"/><circle cx="12" cy="12" r="2"/>',
  reset: '<path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/>',
  play: '<path d="m8 5 10 7-10 7Z"/>',
  pause: '<path d="M9 5v14m6-14v14"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
};
const icon = (name) => `<svg class="ss-icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

/* ---------------------------------------------------------------- shaders */

const SHIFT_GLSL = `
  attribute vec4 partOffset;
  uniform float uExplode;
  vec3 partShift() {
    float t = clamp((uExplode - partOffset.w * 0.4) / 0.6, 0.0, 1.0);
    return partOffset.xyz * (t * t * (3.0 - 2.0 * t));
  }`;

// Two soft pulses, a rest, and a sweep towards the back of the head. Stays under two flashes per second.
const ALERT_GLSL = `
  uniform float uAlert, uAlertTime;
  const vec3 ALERT_RED = vec3(1.0, 0.1, 0.025);
  float alertPulse(float z) {
    float t = fract(uAlertTime * 0.8 + (z - 0.036) * 7.0);
    float a = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.12, 0.24, t));
    float b = smoothstep(0.3, 0.35, t) * (1.0 - smoothstep(0.42, 0.62, t));
    return 0.1 + 0.9 * max(a, b);
  }`;

const NOISE_GLSL = `
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }`;

// Finishes by material-name prefix. edge: colour showing through on worn edges; wear and dust: 0..1;
// grain: how much the roughness varies across the surface.
const FINISHES = {
  S01: { color: [0.052, 0.056, 0.064], metal: 0, rough: 0.95, edge: [0.2, 0.21, 0.22], wear: 0.5, dust: 0.5 },
  S02: { color: [0.095, 0.103, 0.116], metal: 0.72, rough: 0.36, edge: [0.5, 0.52, 0.54], wear: 0.55, dust: 0.2 },
  S03: { color: [0.2, 0.21, 0.225], metal: 0.95, rough: 0.33, edge: [0.62, 0.63, 0.65], wear: 0.14, dust: 0, grain: 0.05 },
  M01: { color: [0.24, 0.245, 0.255], metal: 1, rough: 0.24, edge: [0.7, 0.7, 0.7], wear: 0.4, dust: 0, grain: 0.05 },
  R01: { color: [0.0105, 0.011, 0.012], metal: 0, rough: 0.88, edge: [0.03, 0.03, 0.032], wear: 0.2, dust: 0.55 },
  R02: { color: [0.007, 0.0085, 0.011], metal: 0, rough: 0.46, edge: [0.02, 0.02, 0.02], wear: 0, dust: 0 },
  A01: { color: [0.62, 0.15, 0.008], metal: 0, rough: 0.6, edge: [0.7, 0.24, 0.06], wear: 0.25, dust: 0.3 },
  T01: { color: [0.013, 0.0135, 0.0145], metal: 0, rough: 1, edge: [0, 0, 0], wear: 0, dust: 0.25, gain: 0.62 },
};
const vec3 = (v) => `vec3(${v.map((x) => x.toFixed(5)).join(",")})`;
const float = (x) => x.toFixed(5);

function finishMaterial(material, uniforms) {
  const id = material.name.slice(0, 3);
  const finish = FINISHES[id];
  const hazard = id === "E02";
  if (finish) {
    material.color.setRGB(...finish.color);
    material.metalness = finish.metal;
    material.roughness = finish.rough;
    if (material.metalnessMap) material.metalnessMap = null;
  }
  material.customProgramCacheKey = () => `ss-${id}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        ${SHIFT_GLSL}
        attribute vec2 partSurface;
        varying vec3 vPart, vPartNormal;
        varying vec2 vSurface;`)
      .replace("#include <begin_vertex>", `vec3 transformed = position + partShift();
        vPart = position; vPartNormal = normal; vSurface = partSurface;`);
    let fragment = shader.fragmentShader.replace("#include <common>", `#include <common>
      uniform float uExplode;
      varying vec3 vPart, vPartNormal;
      varying vec2 vSurface;
      ${ALERT_GLSL}
      ${NOISE_GLSL}`);
    if (finish) {
      fragment = fragment.replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
        float grain = noise(vPart * 420.0) * 0.6 + noise(vPart * 1500.0) * 0.4;
        float scuffs = smoothstep(0.7, 0.86, noise(vPart * vec3(260.0, 2400.0, 190.0) + 3.0)) * smoothstep(0.52, 0.75, noise(vPart * 95.0 + 9.0));
        float worn = smoothstep(0.25, 0.95, vSurface.y * (0.55 + 0.9 * grain)) * ${float(finish.wear)};
        diffuseColor.rgb = mix(diffuseColor.rgb, ${vec3(finish.edge)}, clamp(worn + scuffs * ${float(finish.wear * 0.3)}, 0.0, 1.0));
        float dust = smoothstep(0.15, 1.0, normalize(vPartNormal).y) * (0.4 + 0.6 * grain) * ${float(finish.dust)};
        dust += (1.0 - vSurface.x) * grain * ${float(finish.dust * 0.22)};
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.185, 0.16), dust * 0.2);
        roughnessFactor = clamp(roughnessFactor * (1.0 + ${float(finish.grain ?? 0.26)} * (grain - 0.5)) + dust * 0.2 - worn * 0.12, 0.05, 1.0);
        metalnessFactor *= 1.0 - dust * 0.5;`);
    }
    if (hazard) {
      fragment = fragment.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance = mix(totalEmissiveRadiance, ALERT_RED * 5.0 * alertPulse(vPart.z), uAlert);
        diffuseColor.rgb = mix(diffuseColor.rgb, ALERT_RED * 0.3, uAlert);`);
    } else if (!id.startsWith("E")) {
      fragment = fragment.replace("#include <opaque_fragment>", `
        float ao = mix(vSurface.x, 1.0, uExplode * 0.55);
        outgoingLight = (reflectedLight.directDiffuse + reflectedLight.directSpecular) * mix(1.0, ao, 0.45)
          + reflectedLight.indirectDiffuse * ao + reflectedLight.indirectSpecular * mix(ao, 1.0, 0.12);
        vec3 toLed = vec3(abs(vPart.x), vPart.yz) - vec3(0.079, -0.0145, 0.037);
        float spill = exp(-dot(toLed * vec3(1.0, 1.0, 0.75), toLed) * 9000.0) * (1.0 - uExplode);
        outgoingLight += spill * mix(vec3(0.004, 0.022, 0.05), ALERT_RED * 0.3 * alertPulse(vPart.z), uAlert);
        ${finish?.gain ? `outgoingLight *= ${float(finish.gain)};` : ""}
        #include <opaque_fragment>`);
    }
    shader.fragmentShader = fragment;
  };
}

// The part of the visor the interface covers, in metres.
const LENS = { x: -0.07, y: -0.03, w: 0.14, h: 0.054 };

function lensMaterial(T, uniforms) {
  const material = new T.MeshPhysicalMaterial({
    name: "O01 · coated visor", color: 0x000000, metalness: 0, roughness: 0.045, ior: 1.62,
    iridescence: 0.55, iridescenceIOR: 1.42, iridescenceThicknessMaximum: 260,
    envMapIntensity: 1.7, transparent: true, depthWrite: false, side: T.FrontSide,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        ${SHIFT_GLSL}
        varying vec3 vPart, vPartNormal;`)
      .replace("#include <begin_vertex>", "vec3 transformed = position + partShift(); vPart = position; vPartNormal = normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vPart, vPartNormal;
        uniform sampler2D uUi;
        uniform float uUiLevel, uDim, uRoute, uUiTime;
        // Exit route: a path in perspective, narrowing towards its vanishing point near the nose bridge.
        vec4 exitRoute(vec2 p) {
          float t = clamp((p.y + 0.0285) / 0.0345, 0.0, 1.0);
          float centre = mix(-0.047, -0.0225, t) - 0.0085 * t * t * t * t + 0.006 * sin(t * 3.1416);
          float halfWidth = mix(0.0105, 0.0011, pow(t, 0.8));
          float across = (p.x - centre) / halfWidth;
          float aa = fwidth(across) + 0.001;
          float inside = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, abs(across));
          inside *= step(p.y, 0.006) * step(-0.0285, p.y) * smoothstep(-0.0285, -0.021, p.y);
          float along = 2.6 / (1.18 - t);
          float phase = along - uUiTime * 0.9 + abs(across) * 0.42;
          float pa = fwidth(phase) + 0.001;
          float f = fract(phase);
          float chevron = smoothstep(0.0, pa, f) * (1.0 - smoothstep(0.26, 0.26 + pa, f));
          chevron *= (1.0 - smoothstep(0.52, 0.52 + aa, abs(across))) * (1.0 - smoothstep(0.8, 0.95, t));
          float border = smoothstep(0.86 - aa, 0.9, abs(across));
          vec3 color = mix(vec3(0.91, 0.1, 0.36), vec3(1.0, 0.62, 0.74), border);
          color = mix(color, vec3(1.0), chevron);
          float alpha = inside * max(max(0.42, chevron * 0.85), border * 0.7);
          return vec4(color * alpha, alpha);
        }`)
      .replace("#include <opaque_fragment>", `
        float facing = clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0);
        float smoke = mix(0.16, 0.36, smoothstep(-0.028, 0.02, vPart.y)) + 0.26 * pow(1.0 - facing, 3.0);
        smoke = min(mix(smoke, 0.5, uDim), 0.9);
        outgoingLight = reflectedLight.directSpecular + reflectedLight.indirectSpecular * mix(1.0, 0.55, uDim) + vec3(0.012, 0.015, 0.018) * smoke;
        diffuseColor.a = smoke;
        #include <opaque_fragment>`)
      // After tone mapping, so the interface keeps the exact colours of the case.
      .replace("#include <dithering_fragment>", `#include <dithering_fragment>
        if (uUiLevel > 0.001 && abs(vPartNormal.z) > 0.2) {
          // Seen from inside, each element turns around in place: it stays over the same eye and still reads left to right.
          vec2 p = vPart.xy;
          if (vPartNormal.z < 0.0) p.x = (p.x < 0.0 ? -0.074 : 0.074) - p.x;
          vec4 ui = texture2D(uUi, (p - vec2(${LENS.x}, ${LENS.y})) / vec2(${LENS.w}, ${LENS.h}));
          vec4 route = exitRoute(p) * uRoute;
          ui = ui + route * (1.0 - ui.a);
          ui *= uUiLevel;
          gl_FragColor = vec4(gl_FragColor.rgb * (1.0 - ui.a) + ui.rgb, gl_FragColor.a * (1.0 - ui.a) + ui.a);
        }`);
  };
  return material;
}

/* ------------------------------------------------- interface on the lens */

const UI_SCALE = 15; // pixels per millimetre

function drawInterface(canvas, scene, copy, font) {
  const g = canvas.getContext("2d");
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  // From here on, 1 unit is 1 mm on the lens, with the origin where the model has it and y pointing down.
  g.setTransform(UI_SCALE, 0, 0, UI_SCALE, (-LENS.x / MM) * UI_SCALE, ((LENS.y + LENS.h) / MM) * UI_SCALE);
  g.lineCap = g.lineJoin = "round";
  g.textBaseline = "alphabetic";
  const text = (value, x, y, size, weight, color, align = "left") => {
    g.font = `${weight} ${size}px ${font}`;
    g.fillStyle = color;
    g.textAlign = align;
    g.fillText(value, x, y);
    return g.measureText(value).width;
  };
  const panel = (x, y, w, h, stroke) => {
    g.beginPath();
    g.roundRect(x, y, w, h, 1.6);
    g.fillStyle = "rgba(8,26,28,.4)";
    g.fill();
    g.strokeStyle = stroke;
    g.lineWidth = 0.22;
    g.stroke();
  };

  if (scene === 0) {
    // Turn
    g.font = `600 3.7px ${font}`;
    const width = g.measureText(copy.turn).width + 9.4;
    const left = -33 - width / 2;
    g.beginPath();
    g.roundRect(left, -14.6, width, 6.6, 3.3);
    g.fillStyle = "rgba(233,26,91,.72)";
    g.fill();
    text(copy.turn, left + 7, -10, 3.7, 600, "#fff");
    g.strokeStyle = "#fff";
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(left + 3.8, -13);
    g.lineTo(left + 2.3, -11.6);
    g.lineTo(left + 3.8, -10.2);
    g.moveTo(left + 2.5, -11.6);
    g.lineTo(left + 4.6, -11.6);
    g.quadraticCurveTo(left + 5.7, -11.6, left + 5.7, -9.9);
    g.stroke();

    // Mine map
    panel(17, -15.5, 39, 27, "rgba(98,205,190,.55)");
    const tunnels = new Path2D("M22 -7.500H31.500Q36.500 -7.500 36.500 -2.500V4M31 -7.500V-12.500M36.500 -1H25.500V3.500M36.500 -5Q38.500 -10 45 -10H52M45 -10V2M36.500 2H52M50 -10V-2.500");
    for (const [color, size] of [["rgba(116,226,208,.85)", 2.7], ["#123c3d", 2.1]]) {
      g.strokeStyle = color;
      g.lineWidth = size;
      g.stroke(tunnels);
    }
    g.strokeStyle = "#ff2a6c";
    g.lineWidth = 1.05;
    g.stroke(new Path2D("M23 -7.500H31.500Q36.500 -7.500 36.500 -2.500V2.500"));
    g.beginPath();
    g.arc(22, -7.5, 1.7, 0, 7);
    g.fillStyle = "#ff2a6c";
    g.fill();
    g.fillStyle = "#fff";
    g.fill(new Path2D("M36.500 0.600L38.300 5L36.500 4.100L34.700 5Z"));
    text(copy.exit, 20.3, -10.3, 2.5, 600, "#fff");
    text(copy.time, 20, 9.3, 2.7, 400, "#e0f5f1");
    text(copy.minutes, 53, 9.4, 3.7, 600, "#fff", "right");
  } else {
    // Caution card
    panel(-57, -14.5, 42, 13, "rgba(255,190,46,.6)");
    g.fillStyle = "#ffb51f";
    g.strokeStyle = "#ffb51f";
    g.lineWidth = 1.2;
    const sign = new Path2D("M-50.500 -11.300L-46.700 -4.900H-54.300Z");
    g.fill(sign);
    g.stroke(sign);
    text("!", -50.5, -5.4, 5, 700, "#152022", "center");
    text(copy.caution, -43.6, -8.7, 4.1, 600, "#fff");
    let size = 2.9;
    g.font = `400 ${size}px ${font}`;
    size *= Math.min(1, 27 / g.measureText(copy.floor).width);
    text(copy.floor, -43.6, -4.4, size, 400, "#dfe9e7");

    // Outline of the spill
    const spill = new Path2D("M23 11C26 7.500 33 8.200 37 6.600C42 4.800 49 5.600 54 8.200C57 9.800 59 12 56.500 14C54.500 15.600 55.500 18 51 19.600C46 21.400 41 20.300 36 21.600C30 23 25.500 21.500 24.800 18.700C24.300 16.700 20.500 14 23 11Z");
    g.fillStyle = "rgba(255,181,31,.12)";
    g.fill(spill);
    g.shadowColor = "#ffb51f";
    g.shadowBlur = 22;
    g.strokeStyle = "#ffbf33";
    g.lineWidth = 0.75;
    g.stroke(spill);
    g.shadowBlur = 0;
    g.strokeStyle = "rgba(255,226,160,.6)";
    g.lineWidth = 0.35;
    g.stroke(new Path2D("M32 13.500C35 12 38 13.800 41.500 12.300M39 17C42.500 15.600 45.500 17 49 15.300"));
  }
}

/* --------------------------------------------------------------- geometry */

// Convex edges, where paint would wear first: 0 on flat areas, towards 1 on tight bevels.
function edgeWear(position, normal, index) {
  const wear = new Float32Array(position.count);
  const p = position.array, n = normal.array;
  const visit = (a, b) => {
    const i = a * 3, j = b * 3;
    const dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2];
    const length = dx * dx + dy * dy + dz * dz;
    if (length < 1e-14) return;
    const bend = ((n[j] - n[i]) * dx + (n[j + 1] - n[i + 1]) * dy + (n[j + 2] - n[i + 2]) * dz) / length;
    const value = clamp((bend - 180) / 1100, 0, 1);
    if (value > wear[a]) wear[a] = value;
    if (value > wear[b]) wear[b] = value;
  };
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t), b = index.getX(t + 1), c = index.getX(t + 2);
    visit(a, b);
    visit(b, c);
    visit(c, a);
  }
  return wear;
}

// Exploded offset of a mesh: [x, y, z in metres, delay].
function partOffset(name) {
  const [, [x, y, z], delay] = PARTS.find(([pattern]) => pattern.test(name)) || [null, [0, 0, 0], 0];
  const side = /^(L|Left) /.test(name) ? -1 : 1;
  return [x * side * MM, y * MM, z * MM, delay];
}

/* ----------------------------------------------------------------- studio */

// Reflections. The studio turns with the camera, so highlights travel over the goggles as they rotate.
function buildStudio(T) {
  const studio = new T.Scene();
  studio.background = new T.Color(0.2, 0.205, 0.215);
  const box = new T.PlaneGeometry(1, 1);
  const panel = (position, size, power, tint = [1, 1, 1]) => {
    const mesh = new T.Mesh(box, new T.MeshBasicMaterial({ side: T.DoubleSide }));
    mesh.material.color.setRGB(...tint.map((c) => c * power));
    mesh.position.set(...position);
    mesh.scale.set(size[0], size[1], 1);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
  };
  panel([-2.2, 3.4, 1.6], [3.4, 1.9], 6.5, [1, 0.97, 0.93]); // key, above left
  panel([0.4, 4, -1.4], [4.5, 0.7], 6); // top strip
  panel([3.6, 1, -1.6], [0.6, 3.6], 9, [0.9, 0.95, 1]); // right rim
  panel([-3.8, 0.4, -1.4], [0.5, 3], 6, [0.92, 0.96, 1]); // left rim
  panel([-2.5, 0.9, 3.4], [0.45, 2.3], 4.2); // narrow windows, reflected by the lens
  panel([-1.9, 0.9, 3.7], [0.14, 2.3], 3);
  panel([2.9, 0.6, 2.7], [1.5, 2.2], 1.5); // front fill
  panel([0, -3, 0.6], [6, 6], 0.5); // floor
  panel([0.5, 0.2, 4.4], [2.6, 2.4], 0.03); // black flag facing the lens
  return studio;
}

/* ---------------------------------------------------------------- element */

const LOGO = '<svg viewBox="0 0 42 30" aria-hidden="true"><path fill="currentColor" d="M7 4h25l-4 5H10L6 18h7l4-6h18l-5 14H6L1 21zm13 13-3 4h9l2-4z"/><path fill="#ab4b1d" d="m34 4 6 0-4 5h-6z"/></svg>';

class SmartSafetyViewer extends HTMLElement {
  connectedCallback() {
    if (this.events) return;
    this.events = new AbortController();
    this.yaw = HOME_YAW;
    this.pitch = HOME_PITCH;
    this.speed = this.lift = this.spin = 0;
    this.active = -1;
    this.framed = false; // the camera has moved in on the active part
    this.near = 0; // how far it has moved in, 0..1
    this.shot = null; // part being framed, kept while moving out
    this.explode = 0;
    this.alert = 0;
    this.alertTime = 0;
    this.arScene = this.arShown = 0;
    this.arLevel = this.arDim = this.arTime = 0;
    this.hover = false;
    this.motion = matchMedia("(prefers-reduced-motion: reduce)");
    this.paused = this.motion.matches;

    this.innerHTML = `<div class="ss-wrap">
      <div class="ss-top"><div class="ss-brand">${LOGO}Smart Safety</div>
        <div class="ss-langs" role="group"><button lang="en" data-lang="en" aria-label="English">EN</button><button lang="pt" data-lang="pt" aria-label="Português">PT</button></div></div>
      <p class="ss-title"></p>
      <div class="ss-stage" role="group" tabindex="0">
        <img class="ss-poster" src="${asset("poster.webp?v=5")}" alt="">
        <div class="ss-loader" role="progressbar" aria-valuemin="0" aria-valuemax="100"><span></span><i><b></b></i></div>
        <div class="ss-markers"></div>
        <div class="ss-scenes" role="group" hidden><button></button><button></button></div>
      </div>
      <div class="ss-toolbar"><p class="ss-hint">${icon("drag")}<span></span></p>
        <div class="ss-detail" role="status" hidden><p><strong></strong><span></span></p><button>${icon("close")}</button></div>
        <div class="ss-controls" hidden><button class="ss-action ss-pause"></button><button class="ss-action ss-reset">${icon("reset")}<span></span></button></div>
      </div><div class="ss-features" role="group"></div></div>`;

    this.$ = (selector) => this.querySelector(selector);
    this.stage = this.$(".ss-stage");
    this.markers = [];
    this.buttons = [];
    FEATURES.forEach((feature, i) => {
      const add = (className, parent, list) => {
        const button = document.createElement("button");
        button.className = className;
        this.$(parent).append(button);
        list.push(button);
        this.on(button, "click", () => this.select(i));
        return button;
      };
      if (feature.point) {
        const marker = add("ss-marker", ".ss-markers", this.markers);
        marker.hidden = true;
        this.on(marker, "focus", () => marker.matches(":focus-visible") && this.select(i));
      }
      const button = add("ss-feature", ".ss-features", this.buttons);
      button.innerHTML = `${icon(feature.key)}<span></span>`;
      this.on(button, "focus", () => button.matches(":focus-visible") && this.select(i));
    });
    this.sceneButtons = [...this.querySelectorAll(".ss-scenes button")];
    this.sceneButtons.forEach((button, i) => this.on(button, "click", () => {
      this.arScene = i;
      this.updateCopy();
      this.request();
    }));

    this.on(this.$(".ss-detail button"), "click", () => this.close(true));
    this.on(this.$(".ss-reset"), "click", () => {
      this.close(false);
      this.turnTo(HOME_YAW, HOME_PITCH);
    });
    this.on(this.$(".ss-pause"), "click", () => {
      this.paused = this.active >= 0 ? false : !this.paused;
      if (!this.paused) this.close(false);
      this.updateCopy();
      this.request();
    });
    this.querySelectorAll("[data-lang]").forEach((button) => this.on(button, "click", () => {
      document.documentElement.lang = button.dataset.lang;
    }));
    this.langWatch = new MutationObserver(() => {
      this.updateCopy();
      this.paintInterface();
      this.request();
    });
    this.langWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    this.on(this.motion, "change", () => {
      this.paused = this.motion.matches;
      this.spin = this.speed = this.lift = 0;
      this.updateCopy();
      this.request();
    });
    this.bindRotation();
    this.updateCopy();
    this.visibility = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.schedule();
    });
    this.visibility.observe(this);
    // Load a couple of screens ahead, so the model is usually ready by the time it scrolls in.
    this.approach = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !this.started) this.load();
    }, { rootMargin: "1600px 0px" });
    this.approach.observe(this);
    this.on(document, "visibilitychange", () => this.schedule());
    this.sizing = new ResizeObserver(() => this.resize());
    this.sizing.observe(this.stage);
  }

  on(target, type, listener) {
    target.addEventListener(type, listener, { signal: this.events.signal });
  }

  get copy() {
    return COPY[document.documentElement.lang.toLowerCase().startsWith("pt") ? "pt" : "en"];
  }

  updateCopy() {
    const copy = this.copy;
    this.$(".ss-title").textContent = copy.title;
    this.$(".ss-langs").setAttribute("aria-label", copy.language);
    this.querySelectorAll("[data-lang]").forEach((button) => button.setAttribute("aria-pressed", COPY[button.dataset.lang] === copy));
    this.stage.setAttribute("aria-label", copy.scene);
    this.stage.setAttribute("aria-description", copy.keyboard);
    this.$(".ss-poster").alt = copy.poster;
    this.$(".ss-hint span").textContent = this.failed ? copy.unavailable : this.ready ? copy.hint : copy.loading;
    this.$(".ss-hint").hidden = this.active >= 0 || !(this.ready || this.failed);
    this.$(".ss-loader span").textContent = copy.loading;
    this.$(".ss-loader").setAttribute("aria-label", copy.loading);
    this.$(".ss-controls").hidden = !this.ready;
    const still = this.paused || this.active >= 0;
    const pause = this.$(".ss-pause");
    pause.innerHTML = `${icon(still ? "play" : "pause")}<span></span>`;
    pause.querySelector("span").textContent = still ? copy.play : copy.pause;
    pause.setAttribute("aria-label", still ? copy.play : copy.pause);
    pause.hidden = this.motion.matches;
    this.$(".ss-reset span").textContent = copy.reset;
    this.$(".ss-reset").setAttribute("aria-label", copy.reset);
    this.$(".ss-features").setAttribute("aria-label", copy.parts);
    this.$(".ss-detail").hidden = this.active < 0;
    if (this.active >= 0) {
      this.$(".ss-detail strong").textContent = copy.names[this.active];
      this.$(".ss-detail span").textContent = copy.text[this.active];
      this.$(".ss-detail button").setAttribute("aria-label", copy.close);
    }
    this.$(".ss-scenes").hidden = !this.ready || this.active !== VISOR;
    this.$(".ss-scenes").setAttribute("aria-label", copy.scenesLabel);
    this.sceneButtons.forEach((button, i) => {
      button.textContent = copy.scenes[i];
      button.setAttribute("aria-pressed", i === this.arScene);
    });
    FEATURES.forEach((_, i) => {
      this.buttons[i].querySelector("span").textContent = copy.names[i];
      for (const button of [this.buttons[i], this.markers[i]]) {
        if (!button) continue;
        button.setAttribute("aria-pressed", i === this.active);
        button.setAttribute("aria-label", copy.names[i]);
      }
      if (this.markers[i]) this.markers[i].title = copy.names[i];
    });
    this.buttons[EXPLODED].hidden = !!this.failed;
  }

  select(i) {
    if (this.active !== i) this.alertTime = 0;
    this.active = i;
    this.framed = !!FEATURES[i].span;
    if (this.framed) this.nextShot = FEATURES[i];
    this.turnTo(FEATURES[i].yaw * DEG, FEATURES[i].pitch * DEG);
    this.updateCopy();
  }

  close(refocus) {
    this.active = -1;
    this.framed = false;
    this.goal = null;
    if (refocus) this.stage.focus({ preventScroll: true });
    this.updateCopy();
    this.request();
  }

  // Dragging leaves a close-up. The lens interface and the exploded view stay on, so they can be turned around.
  release() {
    if (this.active === VISOR || this.active === EXPLODED) this.framed = false;
    else if (this.active >= 0) this.close(false);
  }

  turnTo(yaw, pitch) {
    this.goal = { yaw: this.yaw + angleDelta(yaw, this.yaw), pitch: clamp(pitch, -MAX_PITCH, MAX_PITCH) };
    this.speed = this.lift = this.spin = 0;
    this.request();
  }

  bindRotation() {
    const stage = this.stage;
    this.on(this, "keydown", (event) => {
      if (event.key === "Escape") {
        this.close(true);
        return;
      }
      const step = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowDown: [0, -7], ArrowUp: [0, 7] }[event.key];
      if (!step || !this.ready) return;
      event.preventDefault();
      const from = this.goal || this;
      this.release();
      this.turnTo(from.yaw + step[0] * DEG, from.pitch + step[1] * DEG);
    });
    this.on(stage, "pointerenter", (event) => {
      if (event.pointerType !== "touch") {
        this.hover = true;
        this.request();
      }
    });
    this.on(stage, "pointerleave", () => {
      this.hover = false;
      this.request();
    });
    this.on(stage, "pointerdown", (event) => {
      if (!this.ready || !event.isPrimary || event.button !== 0 || event.target.closest("button")) return;
      this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, moved: false };
      stage.setPointerCapture(event.pointerId);
      this.speed = this.lift = this.spin = 0;
      this.goal = null;
    });
    this.on(stage, "pointermove", (event) => {
      const drag = this.drag;
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 3) return;
      if (!drag.moved && event.pointerType === "touch" && Math.abs(dy) > 1.3 * Math.abs(dx)) return;
      if (!drag.moved) this.release();
      drag.moved = true;
      stage.dataset.dragging = "";
      const seconds = clamp((event.timeStamp - drag.time) / 1000, 0.008, 0.1);
      const turn = 3.9 / Math.max(360, stage.clientWidth);
      this.yaw -= dx * turn;
      this.pitch = clamp(this.pitch + dy * turn, -MAX_PITCH, MAX_PITCH);
      this.speed = clamp((-dx * turn) / seconds, -3.6, 3.6);
      this.lift = clamp((dy * turn) / seconds, -2, 2);
      Object.assign(drag, { x: event.clientX, y: event.clientY, time: event.timeStamp });
      this.request();
    });
    const end = (event) => {
      if (!this.drag || event.pointerId !== this.drag.id) return;
      if (event.type === "pointercancel" || this.motion.matches || event.timeStamp - this.drag.time > 90) this.speed = this.lift = 0;
      this.drag = null;
      delete stage.dataset.dragging;
      if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
      this.request();
    };
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) this.on(stage, type, end);
  }

  // Loading bar, 0..1. It only moves forward.
  progress(value) {
    this.loaded = Math.max(this.loaded || 0, value);
    this.$(".ss-loader b").style.transform = `scaleX(${this.loaded})`;
    this.$(".ss-loader").setAttribute("aria-valuenow", Math.round(this.loaded * 100));
  }

  async load() {
    this.started = true;
    this.loaded = 0;
    const events = this.events;
    // onChunk gets the bytes received so far. Sizes are not read from Content-Length, which counts compressed bytes.
    const download = async (path, onChunk) => {
      const response = await fetch(asset(path), { signal: events.signal });
      if (!response.ok) throw new Error(`${path} request failed (${response.status})`);
      if (!onChunk || !response.body) return response.arrayBuffer();
      const chunks = [];
      let bytes = 0;
      const reader = response.body.getReader();
      for (let part = await reader.read(); !part.done; part = await reader.read()) {
        chunks.push(part.value);
        onChunk((bytes += part.value.length));
      }
      return new Blob(chunks).arrayBuffer();
    };
    // The preparation is cut into short steps, with room between them for the page to scroll and paint.
    const stopped = async (progress) => {
      if (!events.signal.aborted) this.progress(progress);
      await new Promise((resolve) => setTimeout(resolve, 16));
      return events.signal.aborted || this.failed;
    };
    try {
      const [T, { GLTFLoader }, { mergeGeometries }, model, occlusion] = await Promise.all([
        import("./three-6S5IAQ2M.js"),
        import("./three-ISJ5VSF3.js"),
        import("./three-4J4NAY4I.js"),
        download("goggles.glb", (bytes) => events.signal.aborted || this.progress(0.7 * Math.min(1, bytes / MODEL_BYTES))),
        download("ao.bin").catch(() => null),
      ]);
      if (await stopped(0.72)) return;
      this.T = T;
      this.buildRenderer(T);
      if (await stopped(0.78)) return;
      const gltf = await new GLTFLoader().parseAsync(model, asset("./"));
      if (await stopped(0.82)) {
        disposeModel(gltf.scene);
        return;
      }
      this.source = gltf.scene;
      this.buildProduct(T, mergeGeometries, occlusion && new Uint8Array(occlusion));
      if (await stopped(0.86)) return;
      this.measure();
      if (await stopped(0.9)) return;
      // Compiles the shaders off the main thread where the browser can.
      await this.renderer.compileAsync(this.scene, this.camera);
      if (await stopped(0.96)) return;
      this.anchors = FEATURES.filter((feature) => feature.point).map((feature) => ({
        point: new T.Vector3(...feature.point),
        at: new T.Vector3(),
        normal: new T.Vector3(...feature.normal).normalize(),
        offset: partOffset(feature.part),
        visible: false,
      }));
      this.projected = new T.Vector3();
      this.eyeDirection = new T.Vector3();
      this.ray = new T.Raycaster();
      this.hits = [];
      this.ndc = new T.Vector2();
      this.paintInterface();
      this.ready = true;
      this.resize();
      this.draw(true); // even off screen: the first frame uploads everything to the graphics chip
      if (await stopped(1)) return;
      this.stage.dataset.ready = ""; // fades from the still image to the model
      document.fonts?.load("600 40px Geist").then(() => this.ready && this.paintInterface(), () => {});
      this.updateCopy();
      this.schedule();
    } catch (error) {
      if (events.signal.aborted) return;
      console.warn("Smart Safety viewer:", error);
      this.fallback();
    }
  }

  buildRenderer(T) {
    const renderer = (this.renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" }));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.domElement.setAttribute("aria-hidden", "true");
    this.stage.prepend(renderer.domElement);
    this.on(renderer.domElement, "webglcontextlost", (event) => {
      event.preventDefault();
      this.fallback();
    });

    const scene = (this.scene = new T.Scene());
    scene.background = new T.Color("#e8e8e8");
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 2);
    const studio = buildStudio(T);
    const pmrem = new T.PMREMGenerator(renderer);
    try {
      this.environment = pmrem.fromScene(studio, 0.012);
      scene.environment = this.environment.texture;
      scene.environmentIntensity = 0.8;
    } finally {
      studio.children[0].geometry.dispose();
      studio.children.forEach((mesh) => mesh.material.dispose());
      pmrem.dispose();
    }

    // The lights hang from a rig that follows the camera, like a turntable in a fixed studio.
    this.rig = new T.Group();
    scene.add(this.rig);
    const key = new T.DirectionalLight(0xfff4e6, 3.1);
    key.position.set(-0.32, 0.46, 0.34);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -0.2, right: 0.2, top: 0.2, bottom: -0.2, near: 0.2, far: 1.1 });
    key.shadow.normalBias = 0.0006;
    key.shadow.bias = -0.0004;
    key.shadow.radius = 3;
    const rim = new T.DirectionalLight(0xdce9ff, 2.4);
    rim.position.set(0.5, 0.22, -0.4);
    this.rig.add(key, key.target, rim, rim.target);
  }

  buildProduct(T, mergeGeometries, occlusion) {
    this.source.updateMatrixWorld(true);
    this.uniforms = {
      uExplode: { value: 0 }, uAlert: { value: 0 }, uAlertTime: { value: 0 },
      uUi: { value: null }, uUiLevel: { value: 0 }, uDim: { value: 0 }, uRoute: { value: 1 }, uUiTime: { value: 0 },
    };
    this.occluders = [];
    const byMaterial = new Map();
    const glow = [];
    const meshes = [];
    this.source.traverse((object) => object.isMesh && meshes.push(object));
    const vertices = meshes.reduce((sum, mesh) => sum + mesh.geometry.attributes.position.count, 0);
    if (occlusion?.length !== vertices) occlusion = null;
    let first = 0;

    for (const mesh of meshes) {
      const material = mesh.material;
      const id = material.name.slice(0, 3);
      const name = (mesh.parent.isMesh || mesh.parent === this.source ? mesh.name : mesh.parent.name).replace(/_/g, " ");
      const offset = partOffset(name);
      const count = mesh.geometry.attributes.position.count;

      if (mesh.userData.guideCenterline) {
        const line = mesh.userData.guideCenterline;
        for (let i = 0; i < line.length; i += 3) {
          const a = new T.Vector3().fromArray(line, i).applyMatrix4(mesh.matrixWorld);
          const b = new T.Vector3().fromArray(line, (i + 3) % line.length).applyMatrix4(mesh.matrixWorld);
          const steps = Math.max(1, Math.ceil(a.distanceTo(b) / 65e-5));
          for (let k = 0; k < steps; k++) glow.push({ at: a.clone().lerp(b, k / steps), size: 0.0032, color: [0.008, 0.56, 0.75], gain: 0.22, offset, hazard: 0 });
        }
      } else if (/^E0[124]/.test(id)) {
        mesh.geometry.computeBoundingBox();
        const at = mesh.geometry.boundingBox.getCenter(new T.Vector3()).applyMatrix4(mesh.matrixWorld);
        const color = { E01: [1, 0.89, 0.66], E02: [0.055, 0.52, 1], E04: [0.25, 0.88, 1] }[id];
        glow.push({ at, size: id === "E02" ? 0.0052 : 0.0045, color, gain: 0.78, offset, hazard: id === "E02" ? 1 : 0 });
      }

      if (id !== "O01" && !/screw|emitter|indicator|diffuser|coupling|finger rib/i.test(name)) {
        this.occluders.push(mesh);
        mesh.userData.offset = offset;
      }

      const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
      if (!geometry.attributes.uv) geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(2 * count), 2));
      const offsets = new Float32Array(4 * count);
      const surface = new Float32Array(2 * count);
      const wear = edgeWear(geometry.attributes.position, geometry.attributes.normal, geometry.index);
      for (let v = 0; v < count; v++) {
        offsets.set(offset, 4 * v);
        surface[2 * v] = occlusion ? occlusion[first + v] / 255 : 1;
        surface[2 * v + 1] = wear[v];
      }
      first += count;
      geometry.setAttribute("partOffset", new T.BufferAttribute(offsets, 4));
      geometry.setAttribute("partSurface", new T.BufferAttribute(surface, 2));
      if (!byMaterial.has(material)) byMaterial.set(material, []);
      byMaterial.get(material).push(geometry);
    }

    const depth = new T.MeshDepthMaterial({ side: T.DoubleSide });
    depth.onBeforeCompile = (shader) => {
      shader.uniforms.uExplode = this.uniforms.uExplode;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${SHIFT_GLSL}`)
        .replace("#include <begin_vertex>", "vec3 transformed = position + partShift();");
    };
    this.lens = lensMaterial(T, this.uniforms);
    this.product = new T.Group();
    for (const [material, geometries] of byMaterial) {
      const merged = mergeGeometries(geometries);
      geometries.forEach((geometry) => geometry.dispose());
      if (!merged) throw new Error("Incompatible mesh attributes");
      const isLens = material.name.startsWith("O01");
      if (!isLens) finishMaterial(material, this.uniforms);
      if (material.name.startsWith("T01")) {
        for (const map of new Set([material.normalMap, material.roughnessMap])) {
          if (!map) continue;
          map.generateMipmaps = true;
          map.minFilter = T.LinearMipmapLinearFilter;
          map.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
        }
      }
      const mesh = new T.Mesh(merged, isLens ? this.lens : material);
      mesh.name = material.name;
      mesh.frustumCulled = false;
      mesh.renderOrder = isLens ? 1 : 0;
      mesh.castShadow = mesh.receiveShadow = !isLens && !material.name.startsWith("E");
      mesh.customDepthMaterial = depth;
      this.product.add(mesh);
    }
    this.depth = depth;
    this.scene.add(this.product);
    this.addGlow(T, glow);

    this.canvas = document.createElement("canvas");
    this.canvas.width = Math.round((LENS.w / MM) * UI_SCALE);
    this.canvas.height = Math.round((LENS.h / MM) * UI_SCALE);
    const texture = (this.uniforms.uUi.value = new T.CanvasTexture(this.canvas));
    texture.premultiplyAlpha = true;
    texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
  }

  addGlow(T, points) {
    const geometry = new T.BufferGeometry();
    const attribute = (name, size, pick) => geometry.setAttribute(name, new T.Float32BufferAttribute(points.flatMap(pick), size));
    attribute("position", 3, (p) => p.at.toArray());
    attribute("color", 3, (p) => p.color);
    attribute("partOffset", 4, (p) => p.offset);
    attribute("spot", 3, (p) => [p.size, p.gain, p.hazard]);
    const material = new T.ShaderMaterial({
      uniforms: { pixelsPerMetre: { value: 1 }, uExplode: this.uniforms.uExplode, uAlert: this.uniforms.uAlert, uAlertTime: this.uniforms.uAlertTime },
      vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
      vertexShader: `
        attribute vec3 spot;
        uniform float pixelsPerMetre;
        varying vec4 light;
        ${SHIFT_GLSL}
        ${ALERT_GLSL}
        void main() {
          float alert = uAlert * spot.z;
          light = vec4(mix(color, ALERT_RED, alert), spot.y * mix(1.0, alertPulse(position.z), alert) * (1.0 - 0.65 * uExplode));
          vec4 centre = modelViewMatrix * vec4(position + partShift(), 1.0);
          centre.z += 0.00075;
          gl_Position = projectionMatrix * centre;
          gl_PointSize = max(1.0, spot.x * mix(1.0, 1.7, alert) * pixelsPerMetre);
        }`,
      fragmentShader: `
        varying vec4 light;
        void main() {
          vec2 xy = gl_PointCoord * 2.0 - 1.0;
          float d = dot(xy, xy);
          gl_FragColor = vec4(light.rgb, light.a * exp(-3.8 * d) * (1.0 - smoothstep(0.5, 1.0, d)));
        }`,
    });
    this.glow = new T.Points(geometry, material);
    this.glow.frustumCulled = false;
    this.glow.renderOrder = 2;
    this.scene.add(this.glow);
  }

  // Silhouette [left, right] at every 5 degrees, assembled and exploded, used to keep the goggles centred.
  measure() {
    this.outline = [0, 1].map((exploded) => {
      const outline = [];
      const meshes = this.product.children.map((mesh) => mesh.geometry.attributes);
      for (let i = 0; i < ANGLES; i++) {
        const c = Math.cos((i * 2 * Math.PI) / ANGLES), s = -Math.sin((i * 2 * Math.PI) / ANGLES);
        let low = Infinity, high = -Infinity;
        for (const { position, partOffset: shift } of meshes) {
          for (let v = 0; v < position.count; v += 3) {
            const x = position.array[3 * v] + exploded * shift.array[4 * v];
            const z = position.array[3 * v + 2] + exploded * shift.array[4 * v + 2];
            const across = x * c + z * s;
            if (across < low) low = across;
            if (across > high) high = across;
          }
        }
        outline.push([low, high]);
      }
      return outline;
    });
  }

  outlineAt(state, yaw) {
    const at = (((yaw / (2 * Math.PI)) % 1) + 1) % 1 * ANGLES;
    const i = Math.floor(at) % ANGLES;
    const a = this.outline[state][i], b = this.outline[state][(i + 1) % ANGLES];
    return [mix(a[0], b[0], at - i), mix(a[1], b[1], at - i)];
  }

  paintInterface() {
    if (!this.canvas) return;
    const font = getComputedStyle(this).fontFamily || "Arial, sans-serif";
    drawInterface(this.canvas, this.arShown, this.copy.ar, font);
    this.uniforms.uUi.value.needsUpdate = true;
    this.uniforms.uRoute.value = this.arShown === 0 ? 1 : 0;
  }

  resize() {
    if (!this.ready) return;
    this.w = this.stage.clientWidth;
    this.h = this.stage.clientHeight;
    if (!this.w || !this.h) return;
    this.renderer.setSize(this.w, this.h, false);
    this.lastOcclusion = -Infinity;
    this.request();
  }

  schedule() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.lastTime = 0;
    this.request();
  }

  request() {
    if (this.ready && this.visible && !document.hidden && !this.frame) this.frame = requestAnimationFrame((time) => this.tick(time));
  }

  tick(time) {
    this.frame = 0;
    if (!this.ready || !this.visible || document.hidden) return;
    const seconds = this.lastTime ? Math.min(0.05, (time - this.lastTime) / 1000) : 1 / 60;
    this.lastTime = time;
    const moving = this.advance(seconds);
    this.draw(false, time);
    if (moving) this.request();
    else this.lastTime = 0;
  }

  // Moves everything forward and returns whether another frame is needed.
  advance(seconds) {
    const still = this.motion.matches;
    const ease = (rate) => (still ? 1 : 1 - Math.exp(-rate * seconds));

    if (this.goal) {
      this.yaw += (this.goal.yaw - this.yaw) * ease(5.2);
      this.pitch += (this.goal.pitch - this.pitch) * ease(5.2);
      if (Math.abs(this.goal.yaw - this.yaw) + Math.abs(this.goal.pitch - this.pitch) < 6e-4) {
        Object.assign(this, this.goal);
        this.goal = null;
      }
    } else if (!this.drag) {
      const target = this.paused || this.hover || still || this.active >= 0 ? 0 : (2 * Math.PI) / TURN_SECONDS;
      this.spin += (target - this.spin) * (1 - Math.exp(-(this.hover ? 12 : 2.3) * seconds));
      this.yaw += (this.spin + this.speed) * seconds;
      this.pitch = clamp(this.pitch + this.lift * seconds, -MAX_PITCH, MAX_PITCH);
      this.speed *= Math.exp(-5.2 * seconds);
      this.lift *= Math.exp(-5.2 * seconds);
    }

    let settling = false;
    const approach = (key, target, rate) => {
      if (this[key] === target) return;
      const next = this[key] + (target - this[key]) * ease(rate);
      this[key] = Math.abs(target - next) < 0.0015 ? target : next;
      settling ||= this[key] !== target;
    };

    // Close-up: slide from one part to the next, or in from the full view.
    if (this.nextShot) {
      const { point, focus = point, part, span } = this.nextShot;
      const shot = [...focus, ...span];
      this.shotOffset = partOffset(part);
      if (!this.shot || this.near < 0.01) this.shot = shot;
      this.shotGoal = shot;
      this.nextShot = null;
    }
    if (this.shotGoal) {
      const k = ease(5.2);
      let rest = 0;
      this.shot = this.shot.map((value, i) => {
        rest += Math.abs(this.shotGoal[i] - value);
        return mix(value, this.shotGoal[i], k);
      });
      if (rest < 1e-4) {
        this.shot = this.shotGoal;
        this.shotGoal = null;
      } else settling = true;
    }
    approach("near", this.framed ? 1 : 0, 4.6);

    // Exploded view, on a fixed duration because the pieces leave one after the other.
    const open = this.active === EXPLODED ? 1 : 0;
    if (this.explode !== open) {
      const step = still ? 1 : seconds / 1.5;
      this.explode = open ? Math.min(1, this.explode + step) : Math.max(0, this.explode - step * 1.3);
      settling = true;
    }

    // Hazard LEDs. Without motion they hold a steady red.
    approach("alert", this.active === HAZARDS ? 1 : 0, 6);
    if (this.alert > 0) this.alertTime = still ? 0.11 : this.alertTime + seconds;

    // Interface on the lens: fade out, swap the scene, fade in.
    const showing = this.active === VISOR;
    const swap = showing && this.arScene !== this.arShown;
    approach("arDim", showing ? 1 : 0, 4.5);
    approach("arLevel", showing && !swap && this.arDim > 0.35 ? 1 : 0, swap ? 14 : 6);
    if (swap && this.arLevel < 0.02) {
      this.arShown = this.arScene;
      this.paintInterface();
    }
    if (this.arLevel > 0 && !still) this.arTime += seconds;

    const turning = !!this.goal || Math.abs(this.speed) + Math.abs(this.lift) + Math.abs(this.spin) > 4e-4;
    const idle = !this.paused && !this.hover && !still && this.active < 0 && !this.drag;
    const live = !still && (this.active === HAZARDS || showing);
    return settling || swap || (showing && this.arLevel < 1) || turning || idle || live;
  }

  draw(force = false, time = performance.now()) {
    if (!this.w || !this.h) return;
    const camera = this.camera;
    const aspect = this.w / this.h;
    const open = smooth(this.explode);
    const [left, right] = this.outlineAt(0, this.yaw);
    let height = Math.max(0.106 + 0.13 * Math.abs(Math.sin(this.pitch)), 0.226 / aspect);
    let x = (left + right) / 2;
    let y = 0;

    if (open > 0) {
      const [l, r] = this.outlineAt(1, this.yaw);
      const [back, front] = this.outlineAt(1, this.yaw - Math.PI / 2);
      const tall = 0.108 * Math.cos(this.pitch) + (front - back) * Math.abs(Math.sin(this.pitch));
      height = mix(height, Math.max(tall * 1.04, ((r - l) * 1.07) / aspect), open);
      x = mix(x, (l + r) / 2, open);
      y = mix(y, -((front + back) / 2) * Math.sin(this.pitch), open);
    }

    const cosPitch = Math.cos(this.pitch);
    camera.position.set(0.6 * Math.sin(this.yaw) * cosPitch, 0.6 * Math.sin(this.pitch), 0.6 * Math.cos(this.yaw) * cosPitch);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    if (this.near > 0 && this.shot) {
      const [px, py, pz, spanX, spanY] = this.shot;
      const near = smooth(this.near);
      const shift = partProgress(this.explode, this.shotOffset[3]);
      this.projected.set(px + this.shotOffset[0] * shift, py + this.shotOffset[1] * shift, pz + this.shotOffset[2] * shift).applyMatrix4(camera.matrixWorldInverse);
      height = mix(height, Math.max(spanY, spanX / aspect), near);
      x = mix(x, this.projected.x, near);
      y = mix(y, this.projected.y, near);
    }
    camera.top = y + height / 2;
    camera.bottom = y - height / 2;
    camera.right = x + (height / 2) * aspect;
    camera.left = x - (height / 2) * aspect;
    camera.updateProjectionMatrix();
    this.eyeDirection.copy(camera.position).normalize();

    this.rig.rotation.y = this.yaw;
    this.scene.environmentRotation.y = this.yaw;
    const u = this.uniforms;
    u.uExplode.value = this.explode;
    u.uAlert.value = this.alert;
    u.uAlertTime.value = this.alertTime;
    u.uUiLevel.value = this.arLevel;
    u.uDim.value = this.arDim;
    u.uUiTime.value = this.arTime;
    this.glow.material.uniforms.pixelsPerMetre.value = this.renderer.domElement.height / height;
    this.renderer.render(this.scene, camera);
    this.placeMarkers(force, time);
  }

  placeMarkers(force, time) {
    const calm = !this.drag && !this.goal && Math.abs(this.spin) + Math.abs(this.speed) < 0.001;
    const check = force || time - (this.lastOcclusion ?? -Infinity) > 60 || calm;
    if (check) {
      this.lastOcclusion = time;
      if (this.occludersAt !== this.explode) {
        this.occludersAt = this.explode;
        for (const mesh of this.occluders) {
          const [x, y, z, delay] = mesh.userData.offset;
          mesh.matrixWorld.makeTranslation(...[x, y, z].map((value) => value * partProgress(this.explode, delay)));
        }
      }
    }
    this.anchors.forEach((anchor, i) => {
      const marker = this.markers[i];
      const [x, y, z, delay] = anchor.offset;
      const shift = partProgress(this.explode, delay);
      anchor.at.set(anchor.point.x + x * shift, anchor.point.y + y * shift, anchor.point.z + z * shift);
      this.projected.copy(anchor.at).project(this.camera);
      if (check) {
        anchor.visible = anchor.normal.dot(this.eyeDirection) > 0.13 && Math.abs(this.projected.x) < 1 && Math.abs(this.projected.y) < 1;
        if (anchor.visible) {
          this.ndc.set(this.projected.x, this.projected.y);
          this.ray.setFromCamera(this.ndc, this.camera);
          this.ray.far = anchor.at.clone().sub(this.ray.ray.origin).dot(this.ray.ray.direction) - 0.0016;
          this.hits.length = 0;
          this.ray.intersectObjects(this.occluders, false, this.hits);
          anchor.visible = !this.hits.length;
        }
      }
      marker.hidden = !anchor.visible;
      if (anchor.visible) marker.style.transform = `translate(${(((this.projected.x + 1) * this.w) / 2).toFixed(1)}px,${(((1 - this.projected.y) * this.h) / 2).toFixed(1)}px)`;
    });
  }

  fallback() {
    this.ready = false;
    this.failed = true;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    delete this.stage.dataset.ready;
    this.$(".ss-loader").hidden = true;
    this.markers.forEach((marker) => (marker.hidden = true));
    this.releaseGraphics();
    this.updateCopy();
  }

  releaseGraphics() {
    this.product?.children.forEach((mesh) => mesh.geometry.dispose());
    disposeModel(this.source);
    this.uniforms?.uUi.value?.dispose();
    this.lens?.dispose();
    this.depth?.dispose();
    this.glow?.geometry.dispose();
    this.glow?.material.dispose();
    this.environment?.dispose();
    this.rig?.children.forEach((light) => light.isLight && light.dispose());
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
    this.product = this.source = this.glow = this.scene = this.environment = this.renderer = this.canvas = this.uniforms = this.lens = this.depth = this.rig = null;
    this.occluders = [];
  }

  disconnectedCallback() {
    if (!this.events) return;
    this.events.abort();
    this.events = null;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.sizing.disconnect();
    this.visibility.disconnect();
    this.approach.disconnect();
    this.langWatch.disconnect();
    this.releaseGraphics();
    this.started = this.ready = this.visible = this.failed = false;
    this.goal = this.drag = this.shot = this.shotGoal = this.nextShot = null;
    this.occludersAt = undefined;
    this.innerHTML = `<img class="ss-no-script" src="${asset("poster.webp?v=5")}" alt="Smart Safety AR">`;
  }
}

function disposeModel(root) {
  if (!root) return;
  const geometries = new Set(), materials = new Set(), textures = new Set(), images = new Set();
  root.traverse((object) => {
    if (!object.isMesh) return;
    geometries.add(object.geometry);
    for (const material of [].concat(object.material)) {
      materials.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    }
  });
  for (const texture of textures) {
    if (texture.source?.data?.close) images.add(texture.source.data);
    texture.dispose();
  }
  images.forEach((image) => image.close());
  materials.forEach((material) => material.dispose());
  geometries.forEach((geometry) => geometry.dispose());
}

if (!customElements.get("smart-safety-viewer")) customElements.define("smart-safety-viewer", SmartSafetyViewer);
export { SmartSafetyViewer };
