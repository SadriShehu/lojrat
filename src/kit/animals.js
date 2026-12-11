import * as THREE from 'three'

const PICTURE_FOLDER = './animals'
const PICTURE_PIXELS_TALL = 512
const PICTURE_MARGIN_PIXELS = 12
const PICTURE_MARGIN_SHARE = PICTURE_MARGIN_PIXELS / PICTURE_PIXELS_TALL
const FRONT_ARC = THREE.MathUtils.degToRad(35)
const BACK_ARC = THREE.MathUtils.degToRad(35)
const MOUTH_HEIGHT_SHARE = 0.5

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
export const animalPoses = ['side', 'front', 'back']

const pictures = new Map()
const facing = new THREE.Vector3()

for (const animalId of animalIds) animalPoses.forEach((pose) => pictureOf(animalId, pose))

function pictureOf(animalId, pose) {
  const name = `${animalId}-${pose}`
  if (!pictures.has(name)) {
    const image = new Image()
    const loaded = new Promise((resolve) => image.addEventListener('load', () => resolve(image)))
    image.src = `${PICTURE_FOLDER}/${name}.webp`
    pictures.set(name, { image, loaded })
  }
  return pictures.get(name)
}

export function loadAnimalPicture(animalId, pose = 'side') {
  return pictureOf(animalId, pose).loaded
}

export function createAnimalTexture(animalId, pose = 'side') {
  const { image, loaded } = pictureOf(animalId, pose)
  const texture = new THREE.Texture(image)
  texture.colorSpace = THREE.SRGBColorSpace
  loaded.then(() => {
    texture.needsUpdate = true
  })
  return texture
}

export function pictureWidthShare(animalId, pose = 'side') {
  const { image } = pictureOf(animalId, pose)
  return image.naturalHeight > 0 ? image.naturalWidth / image.naturalHeight : 1
}

export function buildAnimal(animalId) {
  const { height, size } = animalDesigns[animalId]
  const pictureHeight = height / (1 - PICTURE_MARGIN_SHARE * 2)
  const animal = new THREE.Group()
  const mouth = new THREE.Object3D()
  const textures = {}
  const material = new THREE.SpriteMaterial({ map: textureOf('side'), alphaTest: 0.02 })
  const picture = new THREE.Sprite(material)

  function textureOf(pose) {
    textures[pose] ??= createAnimalTexture(animalId, pose)
    return textures[pose]
  }

  function showPose(pose, isMirrored) {
    const texture = textureOf(pose)
    const width = pictureHeight * pictureWidthShare(animalId, pose)
    texture.repeat.x = isMirrored ? -1 : 1
    texture.offset.x = isMirrored ? 1 : 0
    material.map = texture
    if (picture.scale.x === width) return
    picture.scale.x = width
    picture.updateMatrixWorld(true)
  }

  picture.scale.set(pictureHeight, pictureHeight, 1)
  picture.position.y = pictureHeight * (0.5 - PICTURE_MARGIN_SHARE)
  picture.onBeforeRender = (renderer, scene, camera) => {
    const { pose, isMirrored } = poseSeenBy(camera, animal)
    showPose(pose, isMirrored)
    material.rotation = animal.rotation.z
  }
  material.addEventListener('dispose', () => Object.values(textures).forEach((texture) => texture.dispose()))

  mouth.position.y = height * MOUTH_HEIGHT_SHARE
  animal.add(picture, mouth)
  animal.userData.mouth = mouth
  animal.userData.size = size
  animal.userData.height = height
  animal.userData.animalId = animalId
  return animal
}

export function mouthPositionOf(animal) {
  return animal.userData.mouth.getWorldPosition(new THREE.Vector3())
}

function poseSeenBy(camera, animal) {
  facing.set(0, 0, 1).transformDirection(animal.matrixWorld).transformDirection(camera.matrixWorldInverse)
  const turn = Math.atan2(facing.x, facing.z)
  if (Math.abs(turn) < FRONT_ARC) return { pose: 'front', isMirrored: false }
  if (Math.abs(turn) > Math.PI - BACK_ARC) return { pose: 'back', isMirrored: false }
  return { pose: 'side', isMirrored: turn < 0 }
}
