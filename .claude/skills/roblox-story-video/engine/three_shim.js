// Drop-in replacement for 'three' (see importmap in film.html / scene.html).
// look=classic (default): re-exports three untouched.
// look=anime: MeshStandardMaterial / MeshPhysicalMaterial become cel-shaded MeshToonMaterial, so every
// shot, prop and avatar picks up the anime look without editing each material. PBR-only props are dropped.
import * as Real from 'three-real';
export * from 'three-real';

const ANIME = new URLSearchParams(location.search).get('look') === 'anime';

// Hard-edged light ramp over N.L (left half = facing away): shadow | shadow | lit | bright lit. Values scale the direct light.
let ramp;
function gradient() {
  if (ramp) return ramp;
  const d = new Uint8Array([0, 0, 0, 255, 0, 0, 0, 255, 205, 205, 205, 255, 255, 255, 255, 255]);
  ramp = new Real.DataTexture(d, 4, 1, Real.RGBAFormat); ramp.minFilter = ramp.magFilter = Real.NearestFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true;
  return ramp;
}
const PBR_ONLY = ['roughness', 'metalness', 'envMapIntensity', 'envMap', 'clearcoat', 'clearcoatRoughness', 'sheen', 'sheenRoughness', 'sheenColor',
  'transmission', 'thickness', 'ior', 'reflectivity', 'specularIntensity', 'specularColor', 'iridescence', 'roughnessMap', 'metalnessMap', 'attenuationColor', 'attenuationDistance'];

class ToonLike extends Real.MeshToonMaterial {
  constructor(p = {}) {
    const q = { ...p }; for (const k of PBR_ONLY) delete q[k];
    super({ gradientMap: gradient(), ...q });
  }
}
export const MeshStandardMaterial = ANIME ? class MeshStandardMaterial extends ToonLike {} : Real.MeshStandardMaterial;
export const MeshPhysicalMaterial = ANIME ? class MeshPhysicalMaterial extends ToonLike {} : Real.MeshPhysicalMaterial;
