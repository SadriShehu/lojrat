import * as THREE from 'three'

export function part(geometry, color, { position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1] } = {}) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }))
  mesh.position.set(...position)
  mesh.rotation.set(...rotation)
  mesh.scale.set(...scale)
  return mesh
}

export const sphere = (radius) => new THREE.SphereGeometry(radius, 24, 16)
export const cylinder = (radius, height) => new THREE.CylinderGeometry(radius, radius, height, 20)
export const cone = (radius, height, sides = 20) => new THREE.ConeGeometry(radius, height, sides)
export const box = (width, height, depth) => new THREE.BoxGeometry(width, height, depth)

export function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)]
}

export function pickRandomExcept(items, excluded) {
  return pickRandom(items.filter((item) => item !== excluded))
}

export function shuffled(items) {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[swapIndex]] = [result[swapIndex], result[index]]
  }
  return result
}
