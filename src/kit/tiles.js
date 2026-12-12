import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const TEXTURE_SIZE = 256
const TILE_SIZE = 1.4
const TILE_ROUNDING = TILE_SIZE * 0.13
const GLYPH_SIZE = TILE_SIZE * 0.78
const GLYPH_DROP = TILE_SIZE * 0.03
const GLYPH_LIFT = 0.012
const QUARTER_TURN = Math.PI / 2

const glyphSides = [
  { turn: [0, 0, 0] },
  { turn: [0, QUARTER_TURN, 0] },
  { turn: [0, QUARTER_TURN * 2, 0] },
  { turn: [0, -QUARTER_TURN, 0] },
  { turn: [-QUARTER_TURN, 0, 0], isTop: true },
]

export function buildGlyphTile(glyph, color, glyphColor = '#ffffff') {
  const tile = new THREE.Group()
  const block = new THREE.Mesh(
    new RoundedBoxGeometry(TILE_SIZE, TILE_SIZE, TILE_SIZE, 5, TILE_ROUNDING),
    new THREE.MeshStandardMaterial({ color, roughness: 0.6 }),
  )
  const glyphMaterial = new THREE.MeshBasicMaterial({
    map: drawGlyphTexture(glyph, glyphColor),
    transparent: true,
    depthWrite: false,
  })
  tile.add(block)
  for (const { turn, isTop } of glyphSides) {
    const side = new THREE.Group()
    const face = new THREE.Mesh(new THREE.PlaneGeometry(GLYPH_SIZE, GLYPH_SIZE), glyphMaterial)
    face.position.set(0, isTop ? 0 : -GLYPH_DROP, TILE_SIZE / 2 + GLYPH_LIFT)
    side.rotation.set(...turn)
    side.add(face)
    tile.add(side)
  }
  tile.userData.glyph = glyph
  tile.userData.isSolid = true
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
