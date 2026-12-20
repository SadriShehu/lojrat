import * as THREE from 'three'
import { loadModel } from './models.js'
import { createPictureTexture, loadPicture } from './pictures.js'
import { drawGlow } from './scenery.js'

const SPACE_FOLDER = './space'
const GLOBE_DETAIL = { across: 64, down: 40 }
const GLOBE_GLOW = 0.28
const FULL_TURN = Math.PI * 2
const FACE_THE_VIEWER = -Math.PI / 2
const RING_PIXELS = 512
const RING_STEPS = 128
const STAR_SKY_RADIUS = 240
const HIGHEST_PIXEL_RATIO = 2
const FULL_STAR_SCREEN = { pixels: 800, smallestShare: 0.62 }
const STAR_VIEW_LATITUDE = THREE.MathUtils.degToRad(45)
const STAR_LIST_STEP = 4
const FLAT_SKY_REACH = 0.35
const HALO_PIXELS = 128
const HALO_STEPS = 8
const ORBIT_LINE = { color: '#7f93e6', opacity: 0.4, steps: 128 }
const CRAFT_LIGHTENING = { iss: 0.12, hubble: 0, weatherSatellite: 0.34 }
const METAL = { metalness: 0.15, roughness: 0.55 }
const PANEL_BLUE = '#2f55c4'
const BODY_WHITE = '#e9edf5'
const BODY_GOLD = '#e2b24a'
const FRAME_GREY = '#9aa5ba'
const STARLINK_TRAIN = { count: 6, degreesApart: 8 }

const starSizes = [
  { brighterThan: 1.5, pixels: 13 },
  { brighterThan: 2.6, pixels: 9 },
  { brighterThan: 3.6, pixels: 6 },
  { brighterThan: 99, pixels: 3.6 },
]
const starColors = [
  [-0.3, '#a6bcff'],
  [0, '#cfdcff'],
  [0.4, '#faf8ff'],
  [0.7, '#fff1d6'],
  [1.1, '#ffd7a1'],
  [1.6, '#ffb877'],
]

// Radii in planet radii, from the NASA Saturnian Rings Fact Sheet.
const saturnRings = [
  { from: 1.239, to: 1.526, color: '150, 132, 108', opacity: 0.35 },
  { from: 1.526, to: 1.95, color: '232, 212, 172', opacity: 0.95 },
  { from: 1.95, to: 2.03, color: '120, 106, 88', opacity: 0.12 },
  { from: 2.03, to: 2.214, color: '208, 188, 152', opacity: 0.8 },
  { from: 2.22, to: 2.27, color: '208, 188, 152', opacity: 0.75 },
]
const uranusRings = [{ from: 1.97, to: 2.01, color: '196, 226, 236', opacity: 0.5 }]

// Tilts in degrees, from the NASA Planetary Fact Sheet. A tilt above 90 turns the planet backwards.
const globeDesigns = {
  sun: { map: 'sun', shines: true, halo: { color: '#ffa726', size: 5 }, turnSeconds: 160, tilt: 7.2 },
  mercury: { map: 'mercury', turnSeconds: 300, tilt: 0 },
  venus: { map: 'venus', halo: { color: '#ffe3a3', size: 3 }, turnSeconds: 420, tilt: 177.4 },
  earth: { map: 'earth', halo: { color: '#66b3ff', size: 3.3 }, turnSeconds: 48, tilt: 23.4 },
  moon: { map: 'moon', turnSeconds: 200, tilt: 6.7 },
  mars: { map: 'mars', halo: { color: '#ff9a6b', size: 2.5 }, turnSeconds: 49, tilt: 25.2 },
  jupiter: { map: 'jupiter', turnSeconds: 20, tilt: 3.1 },
  saturn: { map: 'saturn', turnSeconds: 22, tilt: 26.7, rings: saturnRings },
  uranus: {
    color: '#a5e3ea',
    halo: { color: '#9fe9f2', size: 2.5 },
    turnSeconds: 34,
    tilt: 97.8,
    rings: uranusRings,
  },
  neptune: { map: 'neptune', halo: { color: '#5c8dff', size: 2.6 }, turnSeconds: 32, tilt: 28.3 },
  io: { map: 'io', turnSeconds: 40, tilt: 0 },
  europa: { map: 'europa', turnSeconds: 60, tilt: 0 },
  ganymede: { map: 'ganymede', turnSeconds: 90, tilt: 0 },
  titan: { color: '#e5a94a', halo: { color: '#ffb84d', size: 2.9 }, turnSeconds: 120, tilt: 0 },
}

const craftBuilders = {
  iss: (span) => buildNasaCraft('iss', span),
  hubble: (span) => buildNasaCraft('hubble', span),
  weatherSatellite: (span) => buildNasaCraft('weatherSatellite', span),
  gps: buildGpsSatellite,
  starlink: buildStarlinkSatellite,
}

let starCatalogue = null

export function bodyPictureAddress(bodyId) {
  return `${SPACE_FOLDER}/pictures/${bodyId}.webp`
}

function modelAddress(craftId) {
  return `${SPACE_FOLDER}/${craftId}.glb`
}

export function letTapsThrough(thing) {
  thing.raycast = () => {}
  return thing
}

function mapAddress(name) {
  return `${SPACE_FOLDER}/${name}.webp`
}

function buildGlobeMap(name) {
  const map = createPictureTexture(mapAddress(name))
  map.wrapS = THREE.RepeatWrapping
  map.anisotropy = 4
  return map
}

export function preloadSpace() {
  for (const { map } of Object.values(globeDesigns)) if (map) loadPicture(mapAddress(map))
  for (const craftId of ['iss', 'hubble', 'weatherSatellite']) loadModel(modelAddress(craftId))
  loadStarCatalogue()
}

export function loadStarCatalogue() {
  starCatalogue ??= fetch(`${SPACE_FOLDER}/stars.json`)
    .then((response) => response.json())
    .catch(() => {
      starCatalogue = null
      return { stars: [], pictures: {} }
    })
  return starCatalogue
}

export function isGlobe(bodyId) {
  return bodyId in globeDesigns
}

export function widthInRadii(bodyId) {
  return Math.max(1, ...(globeDesigns[bodyId]?.rings ?? []).map(({ to }) => to))
}

function drawHalo() {
  const canvas = document.createElement('canvas')
  canvas.width = HALO_PIXELS
  canvas.height = HALO_PIXELS
  const context = canvas.getContext('2d')
  const middle = HALO_PIXELS / 2
  const glow = context.createRadialGradient(middle, middle, 0, middle, middle, middle - 1)
  for (let step = 0; step <= HALO_STEPS; step++) {
    const share = step / HALO_STEPS
    glow.addColorStop(share, `rgba(255, 255, 255, ${(1 - share) ** 1.7})`)
  }
  context.fillStyle = glow
  context.fillRect(0, 0, HALO_PIXELS, HALO_PIXELS)
  return new THREE.CanvasTexture(canvas)
}

export function buildHalo(color, size) {
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: drawHalo(),
      color,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  )
  halo.scale.setScalar(size)
  return letTapsThrough(halo)
}

function buildRings(rings, radius) {
  const inner = rings[0].from
  const outer = rings.at(-1).to
  const canvas = document.createElement('canvas')
  canvas.width = RING_PIXELS
  canvas.height = 1
  const context = canvas.getContext('2d')
  const pixelOf = (distance) => ((distance - inner) / (outer - inner)) * RING_PIXELS
  for (const { from, to, color, opacity } of rings) {
    for (let pixel = Math.floor(pixelOf(from)); pixel < pixelOf(to); pixel++) {
      const grain = rings.length > 1 ? 0.86 + 0.14 * Math.sin(pixel * 0.9) * Math.sin(pixel * 0.23) : 1
      context.fillStyle = `rgba(${color}, ${opacity * grain})`
      context.fillRect(pixel, 0, 1, 1)
    }
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  const shape = new THREE.RingGeometry(inner * radius, outer * radius, RING_STEPS, 1)
  const { position, uv } = shape.attributes
  for (let index = 0; index < position.count; index++) {
    const distance = Math.hypot(position.getX(index), position.getY(index)) / radius
    uv.setXY(index, (distance - inner) / (outer - inner), 0.5)
  }
  const disc = new THREE.Mesh(
    shape,
    new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false }),
  )
  disc.rotation.x = -Math.PI / 2
  return disc
}

function buildGlobe(bodyId, radius) {
  const { map: mapName, color = '#ffffff', shines = false, halo, rings, tilt, turnSeconds } = globeDesigns[bodyId]
  const body = new THREE.Group()
  const axis = new THREE.Group()
  const map = mapName ? buildGlobeMap(mapName) : null
  const material = shines
    ? new THREE.MeshBasicMaterial({ map, fog: false })
    : new THREE.MeshStandardMaterial({
        map,
        color,
        roughness: 0.95,
        emissive: color,
        emissiveMap: map,
        emissiveIntensity: GLOBE_GLOW,
        fog: false,
      })
  const globe = new THREE.Mesh(new THREE.SphereGeometry(radius, GLOBE_DETAIL.across, GLOBE_DETAIL.down), material)
  globe.rotation.y = FACE_THE_VIEWER
  axis.rotation.z = -THREE.MathUtils.degToRad(tilt)
  axis.add(globe)
  if (rings) axis.add(buildRings(rings, radius))
  body.add(axis)
  if (halo) body.add(buildHalo(halo.color, halo.size * radius))
  Object.assign(body.userData, { bodyId, axis, globe, radius, turnSpeed: FULL_TURN / turnSeconds })
  return body
}

function buildNasaCraft(craftId, span) {
  const craft = new THREE.Group()
  loadModel(modelAddress(craftId)).then((model) => {
    if (!model) return
    const { size } = model.userData
    const shown = model.clone()
    const middle = new THREE.Box3().setFromObject(shown).getCenter(new THREE.Vector3())
    shown.position.sub(middle)
    shown.traverse((piece) => {
      if (!piece.isMesh) return
      piece.material = Object.assign(piece.material.clone(), METAL, { fog: false })
      piece.material.color.lerp(new THREE.Color('#ffffff'), CRAFT_LIGHTENING[craftId])
    })
    craft.add(new THREE.Group().add(shown))
    craft.children.at(-1).scale.setScalar(span / Math.max(size.x, size.y, size.z))
  })
  return craft
}

function panel(width, height, depth, color, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.4, ...METAL, fog: false }),
  )
  mesh.position.set(x, y, z)
  return mesh
}

function buildGpsSatellite(span) {
  const satellite = new THREE.Group()
  satellite.add(panel(0.2, 0.22, 0.2, BODY_GOLD), panel(0.94, 0.02, 0.02, FRAME_GREY))
  for (const side of [-1, 1]) {
    for (const x of [0.24, 0.4]) satellite.add(panel(0.15, 0.24, 0.012, PANEL_BLUE, side * x))
  }
  for (const [x, z] of [[-0.05, 0.05], [0.05, 0.05], [0, -0.05]]) {
    const antenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.034, 0.1, 12),
      new THREE.MeshStandardMaterial({ color: BODY_WHITE, emissive: BODY_WHITE, emissiveIntensity: 0.3, fog: false }),
    )
    antenna.position.set(x, -0.15, z)
    satellite.add(antenna)
  }
  satellite.scale.setScalar(span)
  return satellite
}

function buildStarlinkSatellite(span) {
  const satellite = new THREE.Group()
  satellite.add(panel(0.34, 0.035, 0.2, BODY_WHITE), panel(0.02, 0.1, 0.02, FRAME_GREY, 0, 0.06))
  for (let row = 0; row < 4; row++) satellite.add(panel(0.26, 0.17, 0.012, PANEL_BLUE, 0, 0.2 + row * 0.185))
  satellite.scale.setScalar(span)
  return satellite
}

export function buildBody(bodyId, size) {
  if (isGlobe(bodyId)) return buildGlobe(bodyId, size)
  const body = new THREE.Group().add(craftBuilders[bodyId](size))
  Object.assign(body.userData, { bodyId, radius: size / 2, turnSpeed: 0 })
  return body
}

export function trainPlaces(bodyId) {
  if (bodyId !== 'starlink') return [0]
  return Array.from({ length: STARLINK_TRAIN.count }, (_, index) =>
    THREE.MathUtils.degToRad((index - (STARLINK_TRAIN.count - 1) / 2) * STARLINK_TRAIN.degreesApart),
  )
}

export function buildOrbitLine(distance) {
  const points = Array.from({ length: ORBIT_LINE.steps }, (_, step) => {
    const along = (step / ORBIT_LINE.steps) * FULL_TURN
    return new THREE.Vector3(Math.cos(along) * distance, 0, -Math.sin(along) * distance)
  })
  const { color, opacity } = ORBIT_LINE
  return letTapsThrough(
    new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false }),
    ),
  )
}

export function starColor(colorIndex) {
  const next = starColors.findIndex(([index]) => index > colorIndex)
  if (next === -1) return new THREE.Color(starColors.at(-1)[1])
  if (next === 0) return new THREE.Color(starColors[0][1])
  const [lowIndex, lowColor] = starColors[next - 1]
  const [highIndex, highColor] = starColors[next]
  return new THREE.Color(lowColor).lerp(new THREE.Color(highColor), (colorIndex - lowIndex) / (highIndex - lowIndex))
}

function listStars(stars) {
  return Array.from({ length: stars.length / STAR_LIST_STEP }, (_, index) => {
    const [ascension, declination, magnitude, colorIndex] = stars.slice(index * STAR_LIST_STEP, (index + 1) * STAR_LIST_STEP)
    return {
      ascension: THREE.MathUtils.degToRad(ascension),
      declination: THREE.MathUtils.degToRad(declination),
      magnitude,
      colorIndex,
    }
  })
}

function buildStarPoints(stars, placeOf) {
  const points = new THREE.Group()
  const screenShare = Math.min(window.innerWidth, window.innerHeight) / FULL_STAR_SCREEN.pixels
  const pixelSize =
    Math.min(window.devicePixelRatio, HIGHEST_PIXEL_RATIO) *
    THREE.MathUtils.clamp(screenShare, FULL_STAR_SCREEN.smallestShare, 1)
  let remaining = stars
  for (const { brighterThan, pixels } of starSizes) {
    const shown = remaining.filter(({ magnitude }) => magnitude < brighterThan)
    remaining = remaining.filter(({ magnitude }) => magnitude >= brighterThan)
    const shape = new THREE.BufferGeometry()
    shape.setAttribute('position', new THREE.Float32BufferAttribute(shown.flatMap((star) => placeOf(star).toArray()), 3))
    shape.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(shown.flatMap(({ colorIndex }) => starColor(colorIndex).toArray()), 3),
    )
    points.add(
      new THREE.Points(
        shape,
        new THREE.PointsMaterial({
          map: drawGlow(),
          size: pixels * pixelSize,
          sizeAttenuation: false,
          vertexColors: true,
          transparent: true,
          depthWrite: false,
          fog: false,
        }),
      ),
    )
  }
  return points
}

export function setStarOpacity(points, opacity) {
  points.traverse((piece) => {
    if (piece.isPoints) piece.material.opacity = opacity
  })
}

// The sky of the NASA HEASARC Bright Star Catalog, seen from the inside: north is up and east is left.
export async function buildStarSky(stage) {
  const { stars } = await loadStarCatalogue()
  const sky = new THREE.Group()
  const points = buildStarPoints(listStars(stars), ({ ascension, declination }) => {
    const flat = Math.cos(declination) * STAR_SKY_RADIUS
    return new THREE.Vector3(
      -Math.sin(ascension) * flat,
      Math.sin(declination) * STAR_SKY_RADIUS,
      -Math.cos(ascension) * flat,
    )
  })
  points.rotation.x = -STAR_VIEW_LATITUDE
  points.children.forEach((group) => {
    group.frustumCulled = false
  })
  sky.add(points)
  stage.onFrame(() => sky.position.copy(stage.camera.position))
  return sky
}

function middleOf(stars) {
  const sum = new THREE.Vector3()
  for (const { ascension, declination } of stars) {
    sum.add(
      new THREE.Vector3(
        Math.cos(declination) * Math.cos(ascension),
        Math.cos(declination) * Math.sin(ascension),
        Math.sin(declination),
      ),
    )
  }
  sum.normalize()
  return { ascension: Math.atan2(sum.y, sum.x), declination: Math.asin(sum.z) }
}

function flatPlace({ ascension, declination }, middle) {
  const turn = ascension - middle.ascension
  const depth =
    Math.sin(middle.declination) * Math.sin(declination) +
    Math.cos(middle.declination) * Math.cos(declination) * Math.cos(turn)
  if (depth < FLAT_SKY_REACH) return null
  const across = Math.cos(declination) * Math.sin(turn)
  const above =
    Math.cos(middle.declination) * Math.sin(declination) -
    Math.sin(middle.declination) * Math.cos(declination) * Math.cos(turn)
  return new THREE.Vector3(-across / depth, above / depth, 0)
}

export async function buildStarPicture(pictureId, span) {
  const { stars, pictures } = await loadStarCatalogue()
  const picture = pictures[pictureId]
  if (!picture) return null
  const members = listStars(picture.stars.flat())
  const middle = middleOf(members)
  const places = members.map((star) => flatPlace(star, middle))
  const box = new THREE.Box3().setFromPoints(places)
  const size = box.getSize(new THREE.Vector3())
  const scale = span / Math.max(size.x, size.y)
  const center = box.getCenter(new THREE.Vector3())
  const put = (place) => place.clone().sub(center).multiplyScalar(scale)
  const memberKeys = new Set(members.map(({ ascension, declination }) => `${ascension.toFixed(2)},${declination.toFixed(2)}`))
  const neighbours = listStars(stars).filter((star) => {
    const isMember = memberKeys.has(`${star.ascension.toFixed(2)},${star.declination.toFixed(2)}`)
    return !isMember && flatPlace(star, middle)
  })
  return {
    sky: buildStarPoints(neighbours, (star) => put(flatPlace(star, middle))),
    stars: members.map((star, index) => ({ ...star, place: put(places[index]) })),
    lines: picture.lines,
    size: size.multiplyScalar(scale),
  }
}
