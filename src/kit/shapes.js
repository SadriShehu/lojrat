import * as THREE from 'three'

const outlineBuilders = {
  circle: () => new THREE.Shape().absarc(0, 0, 0.5, 0, Math.PI * 2),
  square: () =>
    new THREE.Shape().moveTo(-0.45, -0.45).lineTo(0.45, -0.45).lineTo(0.45, 0.45).lineTo(-0.45, 0.45),
  triangle: () => new THREE.Shape().moveTo(0, 0.5).lineTo(-0.55, -0.42).lineTo(0.55, -0.42),
  star: buildStarOutline,
  heart: () =>
    new THREE.Shape()
      .moveTo(0, -0.5)
      .bezierCurveTo(-0.95, 0.05, -0.45, 0.8, 0, 0.3)
      .bezierCurveTo(0.45, 0.8, 0.95, 0.05, 0, -0.5),
  diamond: () => new THREE.Shape().moveTo(0, 0.6).lineTo(-0.44, 0).lineTo(0, -0.6).lineTo(0.44, 0),
  moon: () =>
    new THREE.Shape()
      .moveTo(0.15, 0.5)
      .absarc(0.15, 0, 0.5, Math.PI / 2, (Math.PI * 3) / 2, false)
      .bezierCurveTo(-0.1, -0.25, -0.1, 0.25, 0.15, 0.5),
}

function buildStarOutline() {
  const outline = new THREE.Shape()
  const pointCount = 5
  for (let corner = 0; corner < pointCount * 2; corner++) {
    const radius = corner % 2 === 0 ? 0.58 : 0.26
    const angle = Math.PI / 2 + (corner * Math.PI) / pointCount
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (corner === 0) outline.moveTo(x, y)
    else outline.lineTo(x, y)
  }
  return outline
}

export const shapeIds = Object.keys(outlineBuilders)

export function createChubbyShapeGeometry(shapeId) {
  const geometry = new THREE.ExtrudeGeometry(outlineBuilders[shapeId](), {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 5,
    curveSegments: 24,
  })
  geometry.center()
  return geometry
}

export function createShapeGeometry(shapeId, depth = 0.25) {
  const geometry = new THREE.ExtrudeGeometry(outlineBuilders[shapeId](), {
    depth,
    bevelEnabled: false,
    curveSegments: 24,
  })
  geometry.center()
  return geometry
}
