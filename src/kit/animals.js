import * as THREE from 'three'
import { createPictureTexture, loadPicture, pictureSizeInPixels } from './pictures.js'
import { shadeUnder } from './shade.js'

const PICTURE_FOLDER = './animals'
const EIGHTH_TURN = Math.PI / 4
const POSE_HOLD = 0.08
const MOUTH_HEIGHT_SHARE = 0.5
const SHADE_WIDTH_SHARE = 0.8
const SHADE_DEPTH_SHARE = 0.46

const animalDesigns = {
  cow: { height: 2.2, size: 1 },
  dog: { height: 1.9, size: 1 },
  cat: { height: 1.75, size: 1 },
  sheep: { height: 2.0, size: 1 },
  pig: { height: 1.9, size: 1 },
  horse: { height: 2.35, size: 1.05 },
  goat: { height: 1.9, size: 1 },
  rabbit: { height: 1.65, size: 0.8 },
  mouse: { height: 1.15, size: 0.7 },
  bear: { height: 2.3, size: 1.1 },
  lion: { height: 2.1, size: 1.05 },
  elephant: { height: 2.5, size: 1.2 },
  duck: { height: 1.8, size: 1 },
  hen: { height: 1.9, size: 1 },
  rooster: { height: 2.15, size: 1.1 },
  chick: { height: 1.2, size: 0.6 },
}

export const animalIds = Object.keys(animalDesigns)
export const animalPoses = ['front', 'frontSide', 'side', 'backSide', 'back']

const facing = new THREE.Vector3()
const towardViewer = new THREE.Vector3()

for (const animalId of animalIds) {
  animalPoses.forEach((pose) => loadPicture(animalPictureAddress(animalId, pose)))
}

export function animalPictureAddress(animalId, pose = 'side') {
  return `${PICTURE_FOLDER}/${animalId}-${pose}.webp`
}

export function buildAnimal(animalId) {
  const { height, size } = animalDesigns[animalId]
  const animal = new THREE.Group()
  const mouth = new THREE.Object3D()
  const textures = {}
  const material = new THREE.SpriteMaterial({ map: textureOf('side'), alphaTest: 0.02 })
  const picture = new THREE.Sprite(material)
  let shownStep = null

  function textureOf(pose) {
    textures[pose] ??= createPictureTexture(animalPictureAddress(animalId, pose))
    return textures[pose]
  }

  function showPose(pose, isMirrored) {
    const texture = textureOf(pose)
    const pixels = pictureSizeInPixels(animalPictureAddress(animalId, pose))
    const unitsPerPixel = pixels ? height / pixels.contentHeight : 0
    const width = pixels ? pixels.width * unitsPerPixel : height
    const tall = pixels ? pixels.height * unitsPerPixel : height
    texture.repeat.x = isMirrored ? -1 : 1
    texture.offset.x = isMirrored ? 1 : 0
    material.map = texture
    if (picture.scale.x === width && picture.scale.y === tall) return
    picture.scale.set(width, tall, 1)
    picture.updateMatrixWorld(true)
  }

  picture.scale.set(height, height, 1)
  picture.position.y = height / 2
  picture.onBeforeRender = (renderer, scene, camera) => {
    const { step, isMirrored } = turnSeenBy(camera, animal, shownStep)
    shownStep = step
    showPose(animalPoses[step], isMirrored && step > 0 && step < animalPoses.length - 1)
    material.rotation = animal.rotation.z
  }
  material.addEventListener('dispose', () => Object.values(textures).forEach((texture) => texture.dispose()))

  mouth.position.y = height * MOUTH_HEIGHT_SHARE
  animal.add(picture, mouth)
  shadeUnder(animal, height * SHADE_WIDTH_SHARE, height * SHADE_DEPTH_SHARE)
  animal.userData.mouth = mouth
  animal.userData.size = size
  animal.userData.height = height
  animal.userData.animalId = animalId
  return animal
}

export function mouthPositionOf(animal) {
  return animal.userData.mouth.getWorldPosition(new THREE.Vector3())
}

function turnSeenBy(camera, animal, shownStep) {
  facing.set(0, 0, 1).transformDirection(animal.matrixWorld)
  towardViewer.setFromMatrixColumn(camera.matrixWorld, 2)
  const turn = Math.atan2(
    facing.x * towardViewer.z - facing.z * towardViewer.x,
    facing.x * towardViewer.x + facing.z * towardViewer.z,
  )
  const steps = Math.abs(turn) / EIGHTH_TURN
  const staysOnShownStep = shownStep !== null && Math.abs(steps - shownStep) < 0.5 + POSE_HOLD
  return { step: staysOnShownStep ? shownStep : Math.round(steps), isMirrored: turn < 0 }
}
