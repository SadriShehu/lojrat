import * as THREE from 'three'
import { buildObject } from './objects.js'

const TEXTURE_SIZE = 256
const TILE_SIZE = 1.4
const GLYPH_SIZE = TILE_SIZE * 0.78
const GLYPH_DROP = TILE_SIZE * 0.03

export function buildGlyphTile(glyph, color, glyphColor = '#ffffff') {
  const tile = buildObject('whiteBlock', { span: TILE_SIZE, anchor: 'center', color, upright: true })
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(GLYPH_SIZE, GLYPH_SIZE),
    new THREE.MeshBasicMaterial({ map: drawGlyphTexture(glyph, glyphColor), transparent: true }),
  )
  face.position.set(0, -GLYPH_DROP, 0.02)
  face.renderOrder = 1
  tile.add(face)
  tile.userData.glyph = glyph
  return tile
}

function drawGlyphTexture(glyph, glyphColor) {
  const canvas = document.createElement('canvas')
  canvas.width = TEXTURE_SIZE
  canvas.height = TEXTURE_SIZE
  const context = canvas.getContext('2d')
  const fontSize = glyph.length > 1 ? 130 : 190
  context.font = `bold ${fontSize}px ui-rounded, "Arial Rounded MT Bold", "Trebuchet MS", "Avenir Next", system-ui, sans-serif`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillStyle = glyphColor
  context.fillText(glyph, TEXTURE_SIZE / 2, TEXTURE_SIZE / 2 + fontSize * 0.04)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}
