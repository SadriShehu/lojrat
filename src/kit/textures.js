import * as THREE from 'three'
import { part } from './parts.js'
import { createPictureTexture } from './pictures.js'

const TEXTURE_FOLDER = './textures'

export function createTilingTexture(textureId) {
  const texture = createPictureTexture(`${TEXTURE_FOLDER}/${textureId}.webp`)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 4
  return texture
}

export function texturedPart(geometry, texture, color, placement) {
  const mesh = part(geometry, color, placement)
  mesh.material.map = texture
  return mesh
}

export function tiledBox(width, height, depth, tileSize) {
  const geometry = new THREE.BoxGeometry(width, height, depth)
  const uv = geometry.attributes.uv
  const faceSizes = [
    [depth, height],
    [depth, height],
    [width, depth],
    [width, depth],
    [width, height],
    [width, height],
  ]
  faceSizes.forEach(([across, up], face) => {
    for (let corner = 0; corner < 4; corner++) {
      const index = face * 4 + corner
      uv.setXY(index, (uv.getX(index) * across) / tileSize, (uv.getY(index) * up) / tileSize)
    }
  })
  return geometry
}

export function drapeTexture(geometry, tileSize, offsetX = 0, offsetZ = 0) {
  geometry.computeBoundingBox()
  const top = geometry.boundingBox.max.y
  const { position, normal, uv } = geometry.attributes
  for (let index = 0; index < position.count; index++) {
    const drop = top - position.getY(index)
    uv.setXY(
      index,
      (offsetX + position.getX(index) + normal.getX(index) * drop) / tileSize,
      (offsetZ + position.getZ(index) + normal.getZ(index) * drop) / tileSize,
    )
  }
  return geometry
}
