import * as THREE from 'three'
import { createChubbyShapeGeometry } from './shapes.js'

const BALL_COLOR = '#e53935'
const STAR_COLOR = '#fdd835'
const HEART_COLOR = '#e53935'
const MOON_COLOR = '#ffd54f'
const EGG_COLOR = '#f8ecd4'
const STRING_COLOR = '#f5f5f5'
const BAND_SHADE = 0.72

function toyPart(geometry, color, roughness = 0.55) {
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness }))
}

function buildShapeSolid(shapeId, color) {
  return toyPart(createChubbyShapeGeometry(shapeId), color)
}

function buildBall(color = BALL_COLOR) {
  const ball = new THREE.Group()
  const band = toyPart(new THREE.TorusGeometry(0.5, 0.055, 12, 48), new THREE.Color(color).multiplyScalar(BAND_SHADE))
  band.rotation.x = Math.PI / 2
  ball.add(toyPart(new THREE.SphereGeometry(0.5, 40, 28), color, 0.45), band)
  return ball
}

function buildEgg() {
  const egg = toyPart(new THREE.SphereGeometry(0.5, 40, 28), EGG_COLOR, 0.6)
  const position = egg.geometry.attributes.position
  for (let index = 0; index < position.count; index++) {
    const height = position.getY(index)
    const taper = 1 - Math.max(height, 0) * 0.42
    position.setXYZ(index, position.getX(index) * taper, height * 1.32, position.getZ(index) * taper)
  }
  egg.geometry.computeVertexNormals()
  return egg
}

function buildBalloon(color = BALL_COLOR) {
  const balloon = new THREE.Group()
  const body = toyPart(new THREE.SphereGeometry(0.5, 40, 28), color, 0.25)
  const knot = toyPart(new THREE.ConeGeometry(0.07, 0.11, 16), color, 0.25)
  const string = toyPart(new THREE.CylinderGeometry(0.008, 0.008, 0.55, 6), STRING_COLOR, 0.8)
  body.scale.set(1, 1.2, 1)
  knot.position.y = -0.64
  string.position.y = -0.95
  balloon.add(body, knot, string)
  return balloon
}

export const solidBuilders = {
  ball: () => buildBall(),
  balloon: buildBalloon,
  egg: buildEgg,
  heart: () => buildShapeSolid('heart', HEART_COLOR),
  moon: () => buildShapeSolid('moon', MOON_COLOR),
  star: () => buildShapeSolid('star', STAR_COLOR),
  whiteBall: buildBall,
  whiteCircle: (color) => buildShapeSolid('circle', color),
  whiteDiamond: (color) => buildShapeSolid('diamond', color),
  whiteHeart: (color) => buildShapeSolid('heart', color),
  whiteMoon: (color) => buildShapeSolid('moon', color),
  whiteSquare: (color) => buildShapeSolid('square', color),
  whiteStar: (color) => buildShapeSolid('star', color),
  whiteTriangle: (color) => buildShapeSolid('triangle', color),
}
