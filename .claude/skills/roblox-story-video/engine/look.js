// Look presets. `?look=anime` (render.mjs: look=anime or env LOOK=anime) switches the whole engine to a bright
// cel-shaded anime look. Default `classic` leaves every existing shot unchanged (LOOK === null).
import * as THREE from 'three';

export const NAME = new URLSearchParams(location.search).get('look') || 'classic';
export const ANIME = NAME === 'anime';

// Palettes (`?pal=clear|soft|cream`, render.mjs: pal=... or env PAL=...). Each one sets the sky/sun/fog per time of day (merged over TOD
// in film.html), the grade and the fill-light colour. Keep saturation moderate: bright, not glaring.
export const PAL = new URLSearchParams(location.search).get('pal') || 'clear';
const PALETTES = {
  // clear: cool, calm daylight (user asked for cold colours only, not glaring). Neutral-white sun, steel/sky blue, white clouds,
  // blue-grey shadows. No warm accents.
  clear: {
    grade: { sat: 1.05, con: 1.04, vig: 0.12, gam: 1.0, tint: [1.0, 1.0, 1.02] }, exposure: 1.0, hemi: { intensity: 2.6, sky: 0.6, ground: '#F0EEE6' },
    tod: {
      noon: { sky: { zenith: '#3F80D6', horizon: '#B9D8F2', groundSky: '#8FB8E0', sunCol: '#F4F8FF', glowCol: '#EAF2FF', cloudLit: '#FFFFFF', cloudDark: '#9DB4D8', cover: 0.5 }, fog: ['#BBD6EE', 0.0004], sun: ['#F4F8FF', 3.4] },
      morning: { sky: { zenith: '#5590DC', horizon: '#C6DDF2', groundSky: '#9CBEE2', sunCol: '#F4F8FF', glowCol: '#E4EEFF', cloudLit: '#FFFFFF', cloudDark: '#A9BBDC', cover: 0.5 }, fog: ['#C9DEF2', 0.0004], sun: ['#F2F7FF', 3.3] },
      dusk: { sky: { zenith: '#2C3E8F', horizon: '#8FA8DC', groundSky: '#5A6AB8', sunCol: '#C8D4FF', glowCol: '#A9B8F0', cloudLit: '#B5C3EE', cloudDark: '#5A6AB8', cover: 0.5, sunSize: 1.3 }, fog: ['#7C8CC4', 0.0004], sun: ['#C8D4FF', 2.4] },
      wet: { sky: { zenith: '#5E86C8', horizon: '#C9D9EC', groundSky: '#8FA8CC', sunCol: '#F4F8FF', glowCol: '#EEF4FF', cloudLit: '#F6F8FC', cloudDark: '#8A9CC0', cover: 0.62 }, fog: ['#B9CBE2', 0.0006], sun: ['#F4F8FF', 3.0] },
    },
  },
  // soft: airy pastel sky, cool shadows, clean daylight
  soft: {
    grade: { sat: 1.1, con: 1.04, vig: 0.1, gam: 0.9 }, exposure: 1.04, hemi: { intensity: 1.7, sky: 0.5, ground: '#FFE2CC' },
    tod: {
      noon: { sky: { zenith: '#5BAEFF', horizon: '#E3F4FF', groundSky: '#A9D9FF', sunCol: '#FFFFFF', glowCol: '#FFF6D8', cloudLit: '#FFFFFF', cloudDark: '#BFD6F5', cover: 0.5 }, fog: ['#DDF1FF', 0.00035], sun: ['#FFFFFF', 3.4] },
      morning: { sky: { zenith: '#7FBCFF', horizon: '#FFE3C4', groundSky: '#FFD8B8', sunCol: '#FFF3DC', glowCol: '#FFD3A0', cloudLit: '#FFF4E6', cloudDark: '#DCC4EE', cover: 0.5 }, fog: ['#FFEBD2', 0.00035], sun: ['#FFEBCF', 3.2] },
      dusk: { sky: { zenith: '#8F7FE6', horizon: '#FFC1A0', groundSky: '#B79AE0', sunCol: '#FFD0A0', glowCol: '#FFA58A', cloudLit: '#FFD3BE', cloudDark: '#B79AE0', cover: 0.5, sunSize: 1.3 }, fog: ['#E6A5B8', 0.0004], sun: ['#FFCFA0', 2.4] },
      wet: { sky: { zenith: '#7BA8E8', horizon: '#DCEBFA', groundSky: '#A9C4E8', sunCol: '#FFFFFF', glowCol: '#FFF4D8', cloudLit: '#FFFFFF', cloudDark: '#A9B8D4', cover: 0.6 }, fog: ['#D3E3F4', 0.0006], sun: ['#FFFFFF', 3.0] },
    },
  },
  // cream: warm honey sunlight, creamy highlights, teal-lavender shadows
  cream: {
    grade: { sat: 1.14, con: 1.06, vig: 0.12, gam: 0.92 }, exposure: 1.02, hemi: { intensity: 1.6, sky: 0.35, ground: '#FFD9B0' },
    tod: {
      noon: { sky: { zenith: '#4AA3E8', horizon: '#F6EBD0', groundSky: '#CFE6D8', sunCol: '#FFF6DC', glowCol: '#FFE6A8', cloudLit: '#FFFDF4', cloudDark: '#C9D8EA', cover: 0.5 }, fog: ['#F3E8CE', 0.00035], sun: ['#FFF1D0', 3.3] },
      morning: { sky: { zenith: '#6FB1E8', horizon: '#FFD9A8', groundSky: '#F2D2B0', sunCol: '#FFEBC4', glowCol: '#FFC47E', cloudLit: '#FFF0DA', cloudDark: '#D3BFDE', cover: 0.5 }, fog: ['#FBE3C2', 0.00035], sun: ['#FFE2B0', 3.1] },
      dusk: { sky: { zenith: '#6F5BC8', horizon: '#FFA97A', groundSky: '#9A78C8', sunCol: '#FFC080', glowCol: '#FF9468', cloudLit: '#FFC4A0', cloudDark: '#8E72C8', cover: 0.5, sunSize: 1.3 }, fog: ['#D8908C', 0.0004], sun: ['#FFC08A', 2.3] },
      wet: { sky: { zenith: '#6C9AD8', horizon: '#E8E4D4', groundSky: '#B4C4D8', sunCol: '#FFF6E0', glowCol: '#FFF0D0', cloudLit: '#FBF8EE', cloudDark: '#A6B2C8', cover: 0.6 }, fog: ['#DDE0D6', 0.0006], sun: ['#FFF2D8', 2.9] },
    },
  },
};

export const LOOK = !ANIME ? null : {
  tone: THREE.NeutralToneMapping,
  aoBlend: 0.3, bloomScale: 0.65, bloomThresholdAdd: 0.06,
  sunScale: 0.36,                              // toon surfaces are not tone-compressed like PBR: keep the sun lower
  outline: { color: '#000000', px: 5, maxWorld: 0.09 },  // line width in output pixels, capped in world units so far crowds stay clean
  ...(PALETTES[PAL] || PALETTES.clear),
};

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = isObj(b[k]) && isObj(a?.[k]) ? merge(a[k], b[k]) : b[k]; return o; };
export function applyTod(TOD) { if (LOOK) for (const k in LOOK.tod) if (TOD[k]) TOD[k] = merge(TOD[k], LOOK.tod[k]); return TOD; }
export function applyRenderer(renderer) { if (LOOK) { renderer.toneMapping = LOOK.tone; renderer.toneMappingExposure = LOOK.exposure; } }
export function gradeDefaults() { return LOOK ? LOOK.grade : {}; }
export function bloomFor(b) { return LOOK ? [b[0] * LOOK.bloomScale, b[1], Math.min(0.98, b[2] + LOOK.bloomThresholdAdd)] : b; }

// Toon surfaces ignore the environment map, so shadows need an explicit fill light tinted by the fog / horizon colour.
export function finalize(scene) {
  if (!LOOK || scene.userData.lookDone) return; scene.userData.lookDone = true;
  const sky = new THREE.Color(scene.fog ? scene.fog.color : '#BDEEFF').lerp(new THREE.Color('#FFFFFF'), LOOK.hemi.sky);
  const h = new THREE.HemisphereLight(sky, new THREE.Color(LOOK.hemi.ground), LOOK.hemi.intensity); scene.add(h);
}

// Inverted-hull outline for avatars (skips open/flat-normal geometry: plain boxes, planes, cylinders; RoundedBoxGeometry is fine): back faces pushed out along the normal in view space by a constant on-screen width, drawn in one dark colour.
let hullMat;
export function addOutline(root) {
  if (!LOOK) return;
  hullMat ||= new THREE.ShaderMaterial({
    side: THREE.BackSide, fog: false, uniforms: { col: { value: new THREE.Color(LOOK.outline.color) }, px: { value: LOOK.outline.px }, maxW: { value: LOOK.outline.maxWorld }, H: { value: innerHeight } },
    vertexShader: 'uniform float px, maxW, H; void main(){ vec3 p = (modelViewMatrix * vec4(position, 1.0)).xyz; float w = min(maxW, -p.z * px * 2.0 / (H * projectionMatrix[1][1])); p += normalize(normalMatrix * normal) * w; gl_Position = projectionMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform vec3 col; void main(){ gl_FragColor = vec4(col, 1.0); }',
  });
  const meshes = []; root.traverse(o => { if (o.isMesh && !o.material.transparent && !['PlaneGeometry', 'BoxGeometry', 'CylinderGeometry', 'TorusGeometry'].includes(o.geometry.constructor.name)) meshes.push(o); });
  for (const m of meshes) { const hull = new THREE.Mesh(m.geometry, hullMat); hull.userData.outline = true; m.add(hull); }
}
