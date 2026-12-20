import * as THREE from 'three'
import { collectedAnimalIds } from './collection.js'
import { buildProp } from './props.js'

const STORAGE_KEY = 'daba-daba-guide'
const FIRST_GUIDE = 'chick'
const GUIDE_DISTANCE = 1.4
const GUIDE_HEIGHT_SHARE = 0.36
const SLIDE_SECONDS = 0.35
const firstGuideIds = [FIRST_GUIDE, 'cat', 'dog', 'rabbit']
const posesWithOwnModel = ['wave', 'cheer', 'sleep', 'point']
const shownGuides = new WeakMap()

function guideChoices() {
  return [...new Set([...firstGuideIds, ...collectedAnimalIds()])]
}

export function chosenGuideId() {
  try {
    const savedGuide = localStorage.getItem(STORAGE_KEY)
    return guideChoices().includes(savedGuide) ? savedGuide : FIRST_GUIDE
  } catch {
    return FIRST_GUIDE
  }
}

export function chooseGuide(animalId) {
  try {
    localStorage.setItem(STORAGE_KEY, animalId)
  } catch {
    return
  }
}

export function forgetGuide() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    return
  }
}

export function chooseNextGuide() {
  const choices = guideChoices()
  const nextGuide = choices[(choices.indexOf(chosenGuideId()) + 1) % choices.length]
  chooseGuide(nextGuide)
  return nextGuide
}

export function guideModelId(pose) {
  const guideId = chosenGuideId()
  if (guideId === FIRST_GUIDE && posesWithOwnModel.includes(pose)) return `${FIRST_GUIDE}-${pose}`
  return pose === 'cheer' ? `${guideId}-happy` : guideId
}

export function showGuide(stage, pose, seconds) {
  const modelId = guideModelId(pose)
  const shownGuide = shownGuides.get(stage)
  if (shownGuide?.userData.propId === modelId) return
  if (shownGuide) stage.discard(shownGuide)
  const guide = buildProp(modelId, { height: 1, shade: null })
  const halfHeight = GUIDE_DISTANCE * Math.tan(THREE.MathUtils.degToRad(stage.camera.fov / 2))
  const size = halfHeight * 2 * GUIDE_HEIGHT_SHARE
  guide.scale.setScalar(size)
  stage.camera.add(guide)
  shownGuides.set(stage, guide)
  stage
    .tween({
      duration: seconds,
      update: (progress) => {
        const halfWidth = halfHeight * stage.camera.aspect
        const elapsed = progress * seconds
        const shown = Math.max(Math.min(elapsed / SLIDE_SECONDS, (seconds - elapsed) / SLIDE_SECONDS, 1), 0)
        const bounce = Math.abs(Math.sin(elapsed * 6)) * size * 0.08
        const leftEdge = -halfWidth * (1 - stage.safeBands.left * 2)
        guide.position.set(leftEdge + size * 0.7, -halfHeight - size + shown * size * 1.06 + bounce, -GUIDE_DISTANCE)
        guide.rotation.set(0.12, 0.5 + Math.sin(elapsed * 5) * 0.14, 0)
      },
    })
    .then(() => {
      stage.discard(guide)
      if (shownGuides.get(stage) === guide) shownGuides.delete(stage)
    })
}
