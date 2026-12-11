import * as THREE from 'three'
import { buildObject, objectPictureAddress } from './objects.js'
import { createPictureTexture, loadPicture, pictureSizeInPixels } from './pictures.js'
import { createTilingTexture } from './textures.js'

const GROUND_RADIUS = 80
const GRASS_TILE_SIZE = 24
const FLOWER_HEIGHT = 0.62
const FLOWER_SPACING = 1.3
const TUFT_HEIGHT = 0.36
const TUFT_SPACING = 0.75
const TUFTS_FOR_EACH_FLOWER = 4
const PLANT_PLACING_ATTEMPTS = 40
const BACKDROP_FOLDER = './backdrops'
const BACKDROP_SHAPES = ['wide', 'tall']
const SKY_TOP_COLOR = '#63bdfb'
const SKY_HORIZON_COLOR = '#d3f0ff'

const flowerIds = ['daisies', 'tulips', 'pinkFlowers']
const tuftIds = ['grassTuftLow', 'grassTuftTall']
const skyTexture = drawSkyTexture()

export function paintSky(stage) {
  stage.scene.background = skyTexture
}

export function paintBackdrop(stage, backdropId, zoom = { wide: 1, tall: 1 }) {
  const pictures = Object.fromEntries(
    BACKDROP_SHAPES.map((shape) => {
      const address = `${BACKDROP_FOLDER}/${backdropId}-${shape}.webp`
      return [shape, { address, texture: createPictureTexture(address) }]
    }),
  )

  function showFittingPicture() {
    const shape = stage.isPortrait() ? 'tall' : 'wide'
    const { address, texture } = pictures[shape]
    const size = pictureSizeInPixels(address)
    if (!size) return
    const screenShape = stage.canvas.clientWidth / Math.max(stage.canvas.clientHeight, 1)
    const pictureShape = size.width / size.height
    const shownWidth = Math.min(1, screenShape / pictureShape) / zoom[shape]
    const shownHeight = Math.min(1, pictureShape / screenShape) / zoom[shape]
    texture.repeat.set(shownWidth, shownHeight)
    texture.offset.set((1 - shownWidth) / 2, 0)
    stage.scene.background = texture
  }

  Object.values(pictures).forEach(({ address }) => loadPicture(address).then(showFittingPicture))
  stage.onResize(showFittingPicture)
  stage.onDispose(() => Object.values(pictures).forEach(({ texture }) => texture.dispose()))
  showFittingPicture()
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

export function buildMeadowPlants({ flowerCount, area, keepClear = [] }) {
  const plants = new THREE.Group()
  const flowerSpots = choosePlantSpots(flowerCount, area, keepClear, FLOWER_SPACING)
  const tuftSpots = choosePlantSpots(flowerCount * TUFTS_FOR_EACH_FLOWER, area, keepClear, TUFT_SPACING)
  plants.add(...buildPlants(flowerIds, flowerSpots, FLOWER_HEIGHT), ...buildPlants(tuftIds, tuftSpots, TUFT_HEIGHT))
  return plants
}

function buildPlants(plantIds, spots, plantHeight) {
  return plantIds.flatMap((plantId, kind) => {
    const address = objectPictureAddress(plantId)
    const material = new THREE.SpriteMaterial({ map: createPictureTexture(address), alphaTest: 0.02 })
    const sprites = spots
      .filter((_, index) => index % plantIds.length === kind)
      .map((spot) => {
        const sprite = new THREE.Sprite(material)
        sprite.position.set(spot.x, 0, spot.z)
        sprite.scale.setScalar(0.001)
        return sprite
      })
    loadPicture(address).then(() => {
      sprites.forEach((sprite) => fitPlant(sprite, pictureSizeInPixels(address), plantHeight))
    })
    return sprites
  })
}

function fitPlant(sprite, pixels, plantHeight) {
  const height = plantHeight * (0.8 + Math.random() * 0.45)
  const unitsPerPixel = height / pixels.contentHeight
  sprite.scale.set(pixels.width * unitsPerPixel, pixels.height * unitsPerPixel, 1)
  sprite.position.y = height / 2
}

function choosePlantSpots(count, area, keepClear, spacing) {
  const spots = []
  for (let attempt = 0; attempt < count * PLANT_PLACING_ATTEMPTS && spots.length < count; attempt++) {
    const spot = {
      x: area.minX + Math.random() * (area.maxX - area.minX),
      z: area.minZ + Math.random() * (area.maxZ - area.minZ),
    }
    const isInClearPlace = keepClear.some((place) => isInside(spot, place))
    const isTooClose = spots.some((other) => Math.hypot(other.x - spot.x, other.z - spot.z) < spacing)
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
