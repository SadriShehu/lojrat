import * as THREE from 'three'

const SHADE_PIXELS = 64
const SHADE_SOFT_SHARE = 0.3
const SHADE_COLOR = '#26340e'
const SHADE_STRENGTH = 0.5
const SHADE_LIFT = 0.012

function createShadeMaterial(color, strength) {
  const pixels = new Uint8Array(SHADE_PIXELS * SHADE_PIXELS * 4)
  const middle = (SHADE_PIXELS - 1) / 2
  const soft = SHADE_PIXELS * SHADE_SOFT_SHARE
  const solidReach = middle - soft
  for (let row = 0; row < SHADE_PIXELS; row++) {
    for (let column = 0; column < SHADE_PIXELS; column++) {
      const outsideAcross = Math.max(Math.abs(column - middle) - solidReach, 0)
      const outsideAlong = Math.max(Math.abs(row - middle) - solidReach, 0)
      const fade = THREE.MathUtils.smoothstep(Math.hypot(outsideAcross, outsideAlong), 0, soft)
      pixels.set([255, 255, 255, Math.round(255 * strength * (1 - fade))], (row * SHADE_PIXELS + column) * 4)
    }
  }
  const softPatch = new THREE.DataTexture(pixels, SHADE_PIXELS, SHADE_PIXELS)
  softPatch.magFilter = THREE.LinearFilter
  softPatch.minFilter = THREE.LinearFilter
  softPatch.needsUpdate = true
  return new THREE.MeshBasicMaterial({ map: softPatch, color, transparent: true, depthWrite: false })
}

export function createShadeMaker({ color = SHADE_COLOR, strength = SHADE_STRENGTH, lying = true } = {}) {
  const material = createShadeMaterial(color, strength)
  return function buildShade(width, depth, x, y, z) {
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material)
    shade.position.set(x, y, z)
    shade.renderOrder = -1
    if (!lying) return shade
    shade.rotation.x = -Math.PI / 2
    shade.position.y += SHADE_LIFT
    return shade
  }
}

const buildGroundShade = createShadeMaker()

export function shadeUnder(figure, width, depth) {
  const shade = buildGroundShade(width, depth, 0, 0, 0)
  figure.add(shade)
  figure.userData.shade = shade
  return figure
}
