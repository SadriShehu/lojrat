import * as THREE from 'three'
import { buildObject } from './objects.js'
import { part } from './parts.js'
import { createTilingTexture } from './textures.js'

const GROUND_RADIUS = 80
const GRASS_TILE_SIZE = 5
const SKY_TOP_COLOR = '#63bdfb'
const SKY_HORIZON_COLOR = '#d3f0ff'

const skyTexture = drawSkyTexture()

export function paintSky(stage) {
  stage.scene.background = skyTexture
}

export function buildGround() {
  const grass = createTilingTexture('grass')
  const ground = part(new THREE.CircleGeometry(GROUND_RADIUS, 48), '#ffffff', { rotation: [-Math.PI / 2, 0, 0] })
  grass.repeat.setScalar((GROUND_RADIUS * 2) / GRASS_TILE_SIZE)
  ground.material.map = grass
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
