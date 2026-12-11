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
