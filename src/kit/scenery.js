import * as THREE from 'three'
import { buildObject, objectPictureAddress } from './objects.js'
import { createPictureTexture, loadPicture, pictureSizeInPixels } from './pictures.js'
import { createTilingTexture } from './textures.js'

const GROUND_RADIUS = 80
const GRASS_TILE_SIZE = 24
const FLOWER_HEIGHT = 0.62
const FLOWER_SPACING = 1.3
const FLOWER_PLACING_ATTEMPTS = 40
const SKY_TOP_COLOR = '#63bdfb'
const SKY_HORIZON_COLOR = '#d3f0ff'

const flowerIds = ['daisies', 'tulips', 'pinkFlowers']
const skyTexture = drawSkyTexture()

export function paintSky(stage) {
  stage.scene.background = skyTexture
}

export function buildGround() {
  const grass = createTilingTexture('grass')
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(GROUND_RADIUS, 48),
    new THREE.MeshBasicMaterial({ map: grass }),
  )
  grass.repeat.setScalar((GROUND_RADIUS * 2) / GRASS_TILE_SIZE)
  ground.rotation.x = -Math.PI / 2
  return ground
}

export function buildCloud() {
  return buildObject('cloud', { span: 3.4, anchor: 'center' })
}

export function buildTree() {
  return buildObject('tree', { height: 4 })
}

export function buildSun() {
  return buildObject('sun', { span: 3.8, anchor: 'center' })
}

export function buildFlowers({ count, area, keepClear = [] }) {
  const flowers = new THREE.Group()
  const spots = chooseFlowerSpots(count, area, keepClear)
  flowerIds.forEach((flowerId, kind) => {
    const address = objectPictureAddress(flowerId)
    const material = new THREE.SpriteMaterial({ map: createPictureTexture(address), alphaTest: 0.02 })
    const sprites = spots
      .filter((_, index) => index % flowerIds.length === kind)
      .map((spot) => {
        const sprite = new THREE.Sprite(material)
        sprite.position.set(spot.x, 0, spot.z)
        sprite.scale.setScalar(0.001)
        flowers.add(sprite)
        return sprite
      })
    loadPicture(address).then(() => sprites.forEach((sprite) => fitFlower(sprite, pictureSizeInPixels(address))))
  })
  return flowers
}

function fitFlower(sprite, pixels) {
  const height = FLOWER_HEIGHT * (0.8 + Math.random() * 0.45)
  const unitsPerPixel = height / pixels.contentHeight
  sprite.scale.set(pixels.width * unitsPerPixel, pixels.height * unitsPerPixel, 1)
  sprite.position.y = height / 2
}

function chooseFlowerSpots(count, area, keepClear) {
  const spots = []
  for (let attempt = 0; attempt < count * FLOWER_PLACING_ATTEMPTS && spots.length < count; attempt++) {
    const spot = {
      x: area.minX + Math.random() * (area.maxX - area.minX),
      z: area.minZ + Math.random() * (area.maxZ - area.minZ),
    }
    const isInClearPlace = keepClear.some((place) => isInside(spot, place))
    const isTooClose = spots.some((other) => Math.hypot(other.x - spot.x, other.z - spot.z) < FLOWER_SPACING)
    if (!isInClearPlace && !isTooClose) spots.push(spot)
  }
  return spots
}

function isInside(spot, place) {
  return spot.x > place.minX && spot.x < place.maxX && spot.z > place.minZ && spot.z < place.maxZ
}

function drawSkyTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 2
  canvas.height = 256
  const context = canvas.getContext('2d')
  const shade = context.createLinearGradient(0, 0, 0, canvas.height)
  shade.addColorStop(0, SKY_TOP_COLOR)
  shade.addColorStop(1, SKY_HORIZON_COLOR)
  context.fillStyle = shade
  context.fillRect(0, 0, canvas.width, canvas.height)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}
