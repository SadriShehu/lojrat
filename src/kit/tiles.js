import * as THREE from 'three'
import { part, box } from './parts.js'

const TEXTURE_SIZE = 256
const TILE_SIZE = 1.4
const TILE_DEPTH = 0.3

export function buildGlyphTile(glyph, color, glyphColor = '#ffffff') {
  const tile = new THREE.Group()
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(TILE_SIZE * 0.92, TILE_SIZE * 0.92),
    new THREE.MeshBasicMaterial({ map: drawGlyphTexture(glyph, glyphColor), transparent: true }),
  )
  face.position.z = TILE_DEPTH / 2 + 0.01
  tile.add(part(box(TILE_SIZE, TILE_SIZE, TILE_DEPTH), color), face)
  tile.userData.glyph = glyph
  return tile
}

function drawGlyphTexture(glyph, glyphColor) {
  const canvas = document.createElement('canvas')
  canvas.width = TEXTURE_SIZE
  canvas.height = TEXTURE_SIZE
  const context = canvas.getContext('2d')
  const fontSize = glyph.length > 1 ? 130 : 190
  context.font = `bold ${fontSize}px "Trebuchet MS", "Avenir Next", system-ui, sans-serif`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillStyle = glyphColor
  context.fillText(glyph, TEXTURE_SIZE / 2, TEXTURE_SIZE / 2 + fontSize * 0.04)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}
