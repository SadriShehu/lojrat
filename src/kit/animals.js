import * as THREE from 'three'
import { part, sphere, cylinder, cone } from './parts.js'

const DARK = '#2b2b2b'
const PINK_NOSE = '#f27a9a'

const quadrupedDesigns = {
  cow: {
    coat: '#ffffff',
    legColor: '#f1f1f1',
    bodyLength: 1.1,
    bodyRadius: 0.6,
    legLength: 0.55,
    headRadius: 0.46,
    headColor: '#ffffff',
    snoutColor: '#f6a9b8',
    snoutRadius: 0.32,
    nose: 'nostrils',
    ears: 'side',
    earColor: DARK,
    horns: true,
    tail: 'long',
    spots: [
      [0.35, 0.3, 0.2, 0.3],
      [-0.4, 0.2, -0.3, 0.34],
      [0.1, 0.45, -0.5, 0.26],
      [-0.3, 0.35, 0.45, 0.22],
    ],
  },
  dog: {
    coat: '#b5763a',
    legColor: '#b5763a',
    bodyLength: 0.9,
    bodyRadius: 0.45,
    legLength: 0.5,
    headRadius: 0.44,
    headColor: '#b5763a',
    snoutColor: '#ecd2ad',
    snoutRadius: 0.25,
    nose: 'button',
    noseColor: DARK,
    ears: 'floppy',
    earColor: '#6b3f1d',
    tail: 'long',
  },
  cat: {
    coat: '#f29a3a',
    legColor: '#f29a3a',
    bodyLength: 0.8,
    bodyRadius: 0.38,
    legLength: 0.4,
    headRadius: 0.42,
    headColor: '#f29a3a',
    snoutColor: '#ffffff',
    snoutRadius: 0.17,
    nose: 'button',
    noseColor: PINK_NOSE,
    ears: 'pointy',
    earColor: '#f29a3a',
    tail: 'long',
  },
  sheep: {
    coat: '#f7f3ea',
    legColor: '#3a3a3a',
    bodyLength: 0.8,
    bodyRadius: 0.6,
    legLength: 0.45,
    headRadius: 0.36,
    headColor: '#3a3a3a',
    snoutColor: '#4a4a4a',
    snoutRadius: 0.2,
    ears: 'side',
    earColor: '#3a3a3a',
    tail: 'tuft',
    wool: true,
  },
  pig: {
    coat: '#f4a6b8',
    legColor: '#ee93a8',
    bodyLength: 0.8,
    bodyRadius: 0.6,
    legLength: 0.35,
    headRadius: 0.48,
    headColor: '#f4a6b8',
    snoutColor: '#e8829b',
    snoutRadius: 0.22,
    nose: 'nostrils',
    ears: 'pointy',
    earColor: '#ee93a8',
    tail: 'curly',
  },
  horse: {
    size: 1.05,
    coat: '#9c5a2d',
    legColor: '#8a4d25',
    bodyLength: 1.3,
    bodyRadius: 0.55,
    legLength: 0.85,
    headRadius: 0.42,
    headColor: '#9c5a2d',
    snoutColor: '#c98f5f',
    snoutRadius: 0.3,
    nose: 'nostrils',
    ears: 'pointy',
    earColor: '#9c5a2d',
    tail: 'long',
    tailColor: '#3b2314',
    mane: 'crest',
    maneColor: '#3b2314',
  },
  goat: {
    coat: '#e9dcc3',
    legColor: '#d8c8a8',
    bodyLength: 0.85,
    bodyRadius: 0.45,
    legLength: 0.5,
    headRadius: 0.38,
    headColor: '#e9dcc3',
    snoutColor: '#f6efe0',
    snoutRadius: 0.2,
    nose: 'nostrils',
    ears: 'side',
    earColor: '#cdbb98',
    horns: true,
    beardColor: '#cdbb98',
    tail: 'tuft',
  },
  rabbit: {
    size: 0.8,
    coat: '#f4f4f4',
    legColor: '#e6e6e6',
    bodyLength: 0.5,
    bodyRadius: 0.42,
    legLength: 0.22,
    headRadius: 0.4,
    headColor: '#f4f4f4',
    snoutColor: '#ffffff',
    snoutRadius: 0.16,
    nose: 'button',
    noseColor: PINK_NOSE,
    ears: 'tall',
    earColor: '#f4f4f4',
    tail: 'tuft',
  },
  mouse: {
    size: 0.7,
    coat: '#a9a9b3',
    legColor: '#9a9aa5',
    bodyLength: 0.45,
    bodyRadius: 0.36,
    legLength: 0.15,
    headRadius: 0.36,
    headColor: '#a9a9b3',
    snoutColor: '#c9c9d1',
    snoutRadius: 0.15,
    nose: 'button',
    noseColor: PINK_NOSE,
    ears: 'round',
    earColor: '#f2b6c4',
    tail: 'thin',
    tailColor: '#f2b6c4',
  },
  bear: {
    size: 1.1,
    coat: '#7a4a25',
    legColor: '#6b3f1d',
    legRadius: 0.18,
    bodyLength: 1.0,
    bodyRadius: 0.68,
    legLength: 0.5,
    headRadius: 0.5,
    headColor: '#7a4a25',
    snoutColor: '#d9b38c',
    snoutRadius: 0.26,
    nose: 'button',
    noseColor: DARK,
    ears: 'round',
    earColor: '#7a4a25',
    tail: 'tuft',
  },
  lion: {
    size: 1.05,
    coat: '#e3a84a',
    legColor: '#d99b3c',
    bodyLength: 1.0,
    bodyRadius: 0.5,
    legLength: 0.5,
    headRadius: 0.44,
    headColor: '#e3a84a',
    snoutColor: '#f5deb0',
    snoutRadius: 0.22,
    nose: 'button',
    noseColor: DARK,
    ears: 'round',
    earColor: '#e3a84a',
    tail: 'long',
    mane: 'ring',
    maneColor: '#a8601c',
  },
  elephant: {
    size: 1.2,
    coat: '#9aa3ad',
    legColor: '#8c959f',
    legRadius: 0.22,
    bodyLength: 1.2,
    bodyRadius: 0.78,
    legLength: 0.6,
    headRadius: 0.56,
    headColor: '#9aa3ad',
    snoutColor: '#9aa3ad',
    snoutRadius: 0.2,
    ears: 'big',
    earColor: '#b3bcc6',
    trunk: true,
    tail: 'thin',
  },
}

const birdDesigns = {
  duck: { feather: '#ffffff', wing: '#e8eef2', beakColor: '#fb8c00', beak: 'flat' },
  hen: { feather: '#f6efe2', wing: '#e3d6bd', beakColor: '#f9a825', beak: 'pointy', comb: 0.12 },
  rooster: {
    size: 1.1,
    feather: '#b5462a',
    wing: '#7c2d1a',
    beakColor: '#f9a825',
    beak: 'pointy',
    comb: 0.2,
    tailFeathers: ['#1f7a4d', '#1e5fa8', '#1f7a4d'],
  },
  chick: { size: 0.6, feather: '#ffd93b', wing: '#f5c518', beakColor: '#fb8c00', beak: 'pointy' },
}

export const animalIds = [...Object.keys(quadrupedDesigns), ...Object.keys(birdDesigns)]

export function buildAnimal(animalId) {
  const design = quadrupedDesigns[animalId] ?? birdDesigns[animalId]
  const figure = quadrupedDesigns[animalId] ? buildQuadruped(design) : buildBird(design)
  const animal = new THREE.Group()
  const size = design.size ?? 1
  figure.scale.setScalar(size)
  animal.add(figure)
  animal.userData.mouth = figure.userData.mouth
  animal.userData.size = size
  animal.userData.animalId = animalId
  return animal
}

export function mouthPositionOf(animal) {
  return animal.userData.mouth.getWorldPosition(new THREE.Vector3())
}

function buildEye(x, y, z) {
  const eye = new THREE.Group()
  eye.add(part(sphere(0.1), '#ffffff'))
  eye.add(part(sphere(0.055), DARK, { position: [0, 0, 0.065] }))
  eye.position.set(x, y, z)
  return eye
}

function buildQuadruped(design) {
  const animal = new THREE.Group()
  const { bodyLength, bodyRadius, legLength } = design
  const bodyHeight = legLength + bodyRadius * 0.9

  animal.add(
    part(new THREE.CapsuleGeometry(bodyRadius, bodyLength, 8, 20), design.coat, {
      position: [0, bodyHeight, 0],
      rotation: [Math.PI / 2, 0, 0],
    }),
  )

  for (const sideX of [-1, 1]) {
    for (const sideZ of [-1, 1]) {
      animal.add(
        part(cylinder(design.legRadius ?? 0.13, legLength), design.legColor, {
          position: [sideX * bodyRadius * 0.55, legLength / 2, (sideZ * bodyLength) / 2],
        }),
      )
    }
  }

  for (const [x, y, z, radius] of design.spots ?? []) {
    animal.add(
      part(sphere(radius), DARK, {
        position: [x * bodyRadius * 1.6, bodyHeight + y * bodyRadius, z],
      }),
    )
  }

  if (design.wool) addWool(animal, design, bodyHeight)

  animal.add(buildTail(design, bodyHeight))
  animal.add(buildHead(design, bodyHeight, animal))
  return animal
}

function addWool(animal, { coat, bodyRadius, bodyLength }, bodyHeight) {
  const puffCount = 9
  for (let ring = -1; ring <= 1; ring++) {
    for (let puff = 0; puff < puffCount; puff++) {
      const angle = (puff / puffCount) * Math.PI * 2 + ring * 0.35
      animal.add(
        part(sphere(0.3), coat, {
          position: [
            Math.cos(angle) * bodyRadius * 0.85,
            bodyHeight + Math.sin(angle) * bodyRadius * 0.85,
            ring * bodyLength * 0.55,
          ],
        }),
      )
    }
  }
}

function buildTail({ tail, tailColor, coat, bodyRadius, bodyLength }, bodyHeight) {
  const color = tailColor ?? coat
  const tailZ = -(bodyLength / 2 + bodyRadius * 0.9)
  if (tail === 'curly') {
    return part(new THREE.TorusGeometry(0.14, 0.05, 10, 20), color, {
      position: [0, bodyHeight + 0.15, tailZ - 0.08],
      rotation: [0, Math.PI / 2, 0],
    })
  }
  if (tail === 'tuft') {
    return part(sphere(0.2), color, { position: [0, bodyHeight + 0.1, tailZ - 0.05] })
  }
  if (tail === 'thin') {
    return part(cylinder(0.035, 0.9), color, {
      position: [0, bodyHeight + 0.05, tailZ - 0.35],
      rotation: [-1.2, 0, 0],
    })
  }
  return part(cylinder(0.06, 0.9), color, {
    position: [0, bodyHeight + 0.4, tailZ - 0.2],
    rotation: [-0.6, 0, 0],
  })
}

function buildHead(design, bodyHeight, animal) {
  const { headRadius, bodyRadius, bodyLength } = design
  const head = new THREE.Group()
  head.position.set(0, bodyHeight + bodyRadius * 0.55, bodyLength / 2 + bodyRadius * 0.75)

  if (design.mane === 'ring') addManeRing(head, design)
  if (design.mane === 'crest') addManeCrest(head, design)

  head.add(part(sphere(headRadius), design.headColor))
  head.add(buildEye(-headRadius * 0.42, headRadius * 0.3, headRadius * 0.82))
  head.add(buildEye(headRadius * 0.42, headRadius * 0.3, headRadius * 0.82))

  const snoutZ = headRadius * 0.8
  const snoutY = -headRadius * 0.28
  head.add(
    part(sphere(design.snoutRadius), design.snoutColor, {
      position: [0, snoutY, snoutZ],
      scale: [1, 0.75, 0.8],
    }),
  )
  if (design.nose === 'button') {
    head.add(
      part(sphere(0.07), design.noseColor, {
        position: [0, snoutY + design.snoutRadius * 0.35, snoutZ + design.snoutRadius * 0.7],
      }),
    )
  }
  if (design.nose === 'nostrils') {
    for (const side of [-1, 1]) {
      head.add(
        part(sphere(0.04), DARK, {
          position: [side * design.snoutRadius * 0.35, snoutY, snoutZ + design.snoutRadius * 0.78],
        }),
      )
    }
  }
  if (design.trunk) addTrunk(head, design, snoutY, snoutZ)
  if (design.beardColor) {
    head.add(
      part(cone(0.1, 0.32), design.beardColor, {
        position: [0, snoutY - design.snoutRadius - 0.08, snoutZ - 0.02],
        rotation: [Math.PI, 0, 0],
      }),
    )
  }

  for (const side of [-1, 1]) {
    head.add(buildEar(design, side))
    if (design.horns) {
      head.add(
        part(cone(0.07, 0.3), '#efe6cf', {
          position: [side * headRadius * 0.45, headRadius * 1.0, 0],
          rotation: [0, 0, -side * 0.3],
        }),
      )
    }
  }

  if (design.wool) head.add(part(sphere(0.24), design.coat, { position: [0, headRadius * 0.85, 0] }))

  const mouth = new THREE.Object3D()
  mouth.position.set(0, snoutY, snoutZ + design.snoutRadius)
  head.add(mouth)
  animal.userData.mouth = mouth
  return head
}

function addManeRing(head, { headRadius, maneColor }) {
  const tuftCount = 11
  for (let tuft = 0; tuft < tuftCount; tuft++) {
    const angle = (tuft / tuftCount) * Math.PI * 2
    head.add(
      part(sphere(headRadius * 0.48), maneColor, {
        position: [Math.cos(angle) * headRadius * 0.95, Math.sin(angle) * headRadius * 0.95, -headRadius * 0.3],
      }),
    )
  }
}

function addManeCrest(head, { headRadius, maneColor }) {
  for (let tuft = 0; tuft < 5; tuft++) {
    head.add(
      part(sphere(headRadius * 0.34), maneColor, {
        position: [0, headRadius * (0.95 - tuft * 0.22), -tuft * headRadius * 0.42],
      }),
    )
  }
}

function addTrunk(head, { coat }, snoutY, snoutZ) {
  const segmentCount = 5
  for (let segment = 0; segment < segmentCount; segment++) {
    head.add(
      part(sphere(0.19 - segment * 0.02), coat, {
        position: [0, snoutY - segment * 0.2, snoutZ + 0.12 + Math.sin(segment * 0.7) * 0.08],
      }),
    )
  }
}

function buildEar({ ears, earColor, headRadius }, side) {
  if (ears === 'pointy') {
    return part(cone(headRadius * 0.38, headRadius * 0.7, 4), earColor, {
      position: [side * headRadius * 0.6, headRadius * 0.9, 0],
      rotation: [0, Math.PI / 4, -side * 0.3],
    })
  }
  if (ears === 'floppy') {
    return part(sphere(headRadius * 0.6), earColor, {
      position: [side * headRadius * 0.98, -headRadius * 0.15, 0],
      scale: [0.35, 1, 0.6],
    })
  }
  if (ears === 'tall') {
    return part(sphere(headRadius * 0.5), earColor, {
      position: [side * headRadius * 0.42, headRadius * 1.55, 0],
      rotation: [0, 0, -side * 0.15],
      scale: [0.45, 1.9, 0.3],
    })
  }
  if (ears === 'round') {
    return part(sphere(headRadius * 0.4), earColor, {
      position: [side * headRadius * 0.75, headRadius * 0.8, 0],
      scale: [1, 1, 0.5],
    })
  }
  if (ears === 'big') {
    return part(sphere(headRadius * 0.95), earColor, {
      position: [side * headRadius * 1.3, headRadius * 0.1, -headRadius * 0.2],
      scale: [1, 1.15, 0.16],
    })
  }
  return part(sphere(headRadius * 0.45), earColor, {
    position: [side * headRadius * 1.15, headRadius * 0.35, 0],
    scale: [1, 0.5, 0.4],
  })
}

function buildBird(design) {
  const bird = new THREE.Group()
  const { feather, wing, beakColor } = design

  bird.add(part(sphere(0.6), feather, { position: [0, 0.62, 0], scale: [1, 0.85, 1.25] }))
  bird.add(part(sphere(0.4), feather, { position: [0, 1.3, 0.42] }))
  bird.add(buildEye(-0.17, 1.42, 0.74))
  bird.add(buildEye(0.17, 1.42, 0.74))
  bird.add(part(cone(0.22, 0.5), feather, { position: [0, 0.85, -0.75], rotation: [-0.9, 0, 0] }))

  if (design.beak === 'flat') {
    bird.add(part(sphere(0.22), beakColor, { position: [0, 1.22, 0.82], scale: [1, 0.45, 1.2] }))
  } else {
    bird.add(part(cone(0.12, 0.3), beakColor, { position: [0, 1.24, 0.9], rotation: [Math.PI / 2, 0, 0] }))
  }

  if (design.comb) {
    for (const [offset, height] of [[0.18, 0.8], [0, 1], [-0.18, 0.8]]) {
      bird.add(part(sphere(design.comb * height), '#e53935', { position: [0, 1.72, 0.42 + offset] }))
    }
    bird.add(part(sphere(design.comb * 0.6), '#e53935', { position: [0, 1.05, 0.8], scale: [0.8, 1.3, 0.8] }))
  }

  for (const [index, color] of (design.tailFeathers ?? []).entries()) {
    bird.add(
      part(sphere(0.3), color, {
        position: [(index - 1) * 0.2, 1.25, -0.85],
        rotation: [-0.5, 0, (index - 1) * -0.35],
        scale: [0.3, 1.5, 0.3],
      }),
    )
  }

  for (const side of [-1, 1]) {
    bird.add(part(sphere(0.45), wing, { position: [side * 0.56, 0.66, -0.05], scale: [0.25, 0.6, 0.9] }))
    bird.add(part(sphere(0.2), beakColor, { position: [side * 0.25, 0.06, 0.25], scale: [1, 0.3, 1.4] }))
  }

  const mouth = new THREE.Object3D()
  mouth.position.set(0, 1.22, 1.05)
  bird.add(mouth)
  bird.userData.mouth = mouth
  return bird
}
