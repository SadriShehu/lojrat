import * as THREE from 'three'
import { buildObject } from './objects.js'
import { grassColor, skyColor } from './palette.js'
import { part } from './parts.js'

export function paintSky(stage) {
  stage.scene.background = new THREE.Color(skyColor)
}

export function buildGround(color = grassColor) {
  const ground = part(new THREE.CircleGeometry(80, 48), color, { rotation: [-Math.PI / 2, 0, 0] })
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
