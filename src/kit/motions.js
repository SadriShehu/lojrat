import * as THREE from 'three'

export const easeOutCubic = (progress) => 1 - (1 - progress) ** 3
export const easeInQuad = (progress) => progress * progress
export const easeOutBack = (progress) => {
  const overshoot = 1.70158
  return 1 + (overshoot + 1) * (progress - 1) ** 3 + overshoot * (progress - 1) ** 2
}

function restingHeightOf(object) {
  object.userData.restingHeight ??= object.position.y
  return object.userData.restingHeight
}

export function hop(stage, object, { height = 0.6, duration = 0.45 } = {}) {
  const restingHeight = restingHeightOf(object)
  const shade = object.userData.shade
  const shadeRestingHeight = shade ? restingHeightOf(shade) : 0
  return stage.tween({
    duration,
    update: (progress) => {
      const lift = Math.sin(progress * Math.PI) * height
      object.position.y = restingHeight + lift
      if (shade) shade.position.y = shadeRestingHeight - lift / object.scale.y
    },
  })
}

export function wobble(stage, object) {
  return stage.tween({
    duration: 0.5,
    update: (progress) => {
      object.rotation.z = Math.sin(progress * Math.PI * 4) * 0.3 * (1 - progress)
    },
  })
}

export function scaleTo(stage, object, targetScale, { duration = 0.4, ease = easeOutBack } = {}) {
  const startScale = object.scale.x
  return stage.tween({
    duration,
    ease,
    update: (progress) => {
      object.scale.setScalar(Math.max(startScale + (targetScale - startScale) * progress, 0.001))
    },
  })
}

export function flyTo(stage, object, destination, { duration = 0.6, arcHeight = 1 } = {}) {
  const start = object.position.clone()
  const end = new THREE.Vector3().copy(destination)
  return stage.tween({
    duration,
    ease: easeOutCubic,
    update: (progress) => {
      object.position.lerpVectors(start, end, progress)
      object.position.y += Math.sin(progress * Math.PI) * arcHeight
    },
  })
}
