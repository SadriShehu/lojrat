import * as THREE from 'three'
import { buildFigure } from './figures.js'
import { loadModel } from './models.js'
import { loadPicture } from './pictures.js'
import { shadeUnder } from './shade.js'

const PICTURE_FOLDER = './animals'
const MODEL_FOLDER = './models'
const MOUTH_HEIGHT_SHARE = 0.5
const MOUTH_REACH_SHARE = 0.4
const SHADE_WIDTH_SHARE = 0.8
const SHADE_DEPTH_SHARE = 0.46
const BREATH = { speed: 0.0022, depth: 0.018 }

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

for (const animalId of animalIds) {
  loadPicture(animalPictureAddress(animalId))
  loadModel(animalModelAddress(animalId))
}

export function animalPictureAddress(animalId) {
  return `${PICTURE_FOLDER}/${animalId}.webp`
}

function animalModelAddress(animalId) {
  return `${MODEL_FOLDER}/${animalId}.glb`
}

function happyModelAddress(animalId) {
  return `${MODEL_FOLDER}/${animalId}-happy.glb`
}

function buildHappyBody(animalId, height) {
  const happyBody = new THREE.Group()
  happyBody.visible = false
  loadModel(happyModelAddress(animalId)).then((model) => {
    if (!model) return
    const body = model.clone()
    body.scale.setScalar(height)
    happyBody.add(body)
  })
  return happyBody
}

export function whenAnimalLoads(animalId) {
  return loadModel(animalModelAddress(animalId))
}

export function buildAnimal(animalId) {
  const { height, size } = animalDesigns[animalId]
  const animal = buildFigure({
    modelAddress: animalModelAddress(animalId),
    pictureAddress: animalPictureAddress(animalId),
    height,
  })
  const mouth = new THREE.Object3D()
  const happyBody = buildHappyBody(animalId, height)

  mouth.position.set(0, height * MOUTH_HEIGHT_SHARE, height * MOUTH_REACH_SHARE)
  animal.add(mouth, happyBody)
  shadeUnder(animal, height * SHADE_WIDTH_SHARE, height * SHADE_DEPTH_SHARE)
  animal.userData.mouth = mouth
  animal.userData.happyBody = happyBody
  animal.userData.shade.onBeforeRender = () => breathe(animal)
  animal.userData.size = size
  animal.userData.height = height
  animal.userData.animalId = animalId
  return animal
}

function breathe(animal) {
  const { mouth, shade } = animal.userData
  const swell = 1 + Math.sin(performance.now() * BREATH.speed + animal.id) * BREATH.depth
  for (const piece of animal.children) {
    if (piece !== mouth && piece !== shade) piece.scale.y = piece.scale.x * swell
  }
}

export function showHappy(animal, isHappy) {
  const { happyBody, mouth, shade } = animal.userData
  if (happyBody.children.length === 0) return
  for (const piece of animal.children) {
    if (piece === mouth || piece === shade) continue
    piece.visible = piece === happyBody ? isHappy : !isHappy
  }
}

export function mouthPositionOf(animal) {
  return animal.userData.mouth.getWorldPosition(new THREE.Vector3())
}
