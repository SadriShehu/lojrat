import * as THREE from 'three'
import { part, sphere, cylinder } from './parts.js'
import { grassColor, skyColor } from './palette.js'

export function paintSky(stage) {
  stage.scene.background = new THREE.Color(skyColor)
}

export function buildGround(color = grassColor) {
  const ground = part(new THREE.CircleGeometry(80, 48), color, { rotation: [-Math.PI / 2, 0, 0] })
  return ground
}

export function buildCloud() {
  const cloud = new THREE.Group()
  const puffs = [
    [0, 0, 0, 0.9],
    [-0.9, -0.15, 0, 0.65],
    [0.9, -0.1, 0, 0.7],
    [0.35, 0.4, 0, 0.6],
  ]
  for (const [x, y, z, radius] of puffs) {
    cloud.add(new THREE.Mesh(sphere(radius), new THREE.MeshBasicMaterial({ color: 0xffffff })).translateX(x).translateY(y).translateZ(z))
  }
  return cloud
}

export function buildTree() {
  const tree = new THREE.Group()
  tree.add(part(cylinder(0.3, 1.8), '#8a5a33', { position: [0, 0.9, 0] }))
  tree.add(part(sphere(1.3), '#3f9b46', { position: [0, 2.6, 0] }))
  tree.add(part(sphere(0.9), '#4fb257', { position: [0.7, 2.1, 0.3] }))
  return tree
}

export function buildSun() {
  return new THREE.Mesh(sphere(1.6), new THREE.MeshBasicMaterial({ color: 0xffe45c }))
}
