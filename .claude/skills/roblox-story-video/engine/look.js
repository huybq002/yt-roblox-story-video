// Look presets. `?look=anime` (render.mjs: look=anime or env LOOK=anime) switches the whole engine to a bright
// cel-shaded anime look. Default `classic` leaves every existing shot unchanged (LOOK === null).
import * as THREE from 'three';

export const NAME = new URLSearchParams(location.search).get('look') || 'classic';
export const ANIME = NAME === 'anime';

// Sky / sun / fog overrides per time of day, merged over TOD in film.html. Saturated, clean-air anime skies.
const TOD_ANIME = {
  noon: { sky: { zenith: '#1A86FF', horizon: '#BDEEFF', groundSky: '#7FD0FF', sunCol: '#FFFFFF', glowCol: '#FFF4C8', cloudLit: '#FFFFFF', cloudDark: '#A9CBFF', cover: 0.5 }, fog: ['#CFF1FF', 0.00035], sun: ['#FFFFFF', 3.4] },
  morning: { sky: { zenith: '#3E9BFF', horizon: '#FFD9A8', groundSky: '#FFC9A0', sunCol: '#FFF0D0', glowCol: '#FFC98A', cloudLit: '#FFF1DC', cloudDark: '#D6B3F2', cover: 0.5 }, fog: ['#FFE6C7', 0.00035], sun: ['#FFE6BF', 3.2] },
  dusk: { sky: { zenith: '#6A48F0', horizon: '#FF8A5C', groundSky: '#7A3FC0', sunCol: '#FFB070', glowCol: '#FF6A4A', cloudLit: '#FFB08A', cloudDark: '#8A3FD0', cover: 0.5, sunSize: 1.3 }, fog: ['#C0507F', 0.0004], sun: ['#FFB27A', 2.4] },
  wet: { sky: { zenith: '#4C8CF0', horizon: '#CFE6FF', groundSky: '#8FB8E8', sunCol: '#FFFFFF', glowCol: '#FFF4D8', cloudLit: '#FFFFFF', cloudDark: '#8FA8D6', cover: 0.6 }, fog: ['#C4DBF5', 0.0006], sun: ['#FFFFFF', 3.0] },
};

export const LOOK = !ANIME ? null : {
  tone: THREE.NeutralToneMapping, exposure: 1.08,
  grade: { sat: 1.3, con: 1.1, vig: 0.1, gam: 0.86 },    // per-shot grade still overrides these
  aoBlend: 0.3, bloomScale: 0.65, bloomThresholdAdd: 0.06,
  sunScale: 0.36,                              // toon surfaces are not tone-compressed like PBR: keep the sun lower
  hemi: { intensity: 1.8, sky: 0.45, ground: '#FFC9A0' },
  outline: { color: '#2A1646', px: 5, maxWorld: 0.09 },  // line width in output pixels, capped in world units so far crowds stay clean
  tod: TOD_ANIME,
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
  const meshes = []; root.traverse(o => { if (o.isMesh && !o.material.transparent && !['PlaneGeometry', 'BoxGeometry', 'CylinderGeometry'].includes(o.geometry.constructor.name)) meshes.push(o); });
  for (const m of meshes) { const hull = new THREE.Mesh(m.geometry, hullMat); hull.userData.outline = true; m.add(hull); }
}
