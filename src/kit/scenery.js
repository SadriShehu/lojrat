import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { buildObject, objectPictureAddress } from './objects.js'
import { createPictureTexture, loadPicture, pictureSizeInPixels } from './pictures.js'
import { buildProp } from './props.js'
import { createShadeMaker, shadeUnder } from './shade.js'
import { createTilingTexture } from './textures.js'

const LAND_RADIUS = 150
const LAND_RINGS = 46
const LAND_SECTORS = 96
const LAND_GLOW = 0.1
const FLAT_RADIUS = 26
const HILL_RISE_SPAN = 36
const HILL_HEIGHT = 7.5
const HILL_GROWTH_SPAN = 110
const FAR_LAND_TINT = '#b7dcc2'
const MOUNTAIN_COUNT = 9
const MOUNTAIN_DISTANCE = 98
const MOUNTAIN_HEIGHT = 36
const MOUNTAIN_SINK = 3
const HILL_TREE_COUNT = 16
const HILL_TREE_NEAREST = 7
const HILL_TREE_SPREAD = 30
const GOLDEN_TURN = 2.399963
const HAZE = { near: 55, far: 320 }
const CLOUD_DRIFT_SPEED = 0.012
const BUTTERFLY_COUNT = 5
const BUTTERFLY_SPAN = 0.75
const BUTTERFLY_FLIGHT = { nearest: 6, spread: 9, height: 1.5, rise: 0.5, reach: 2.6, speed: 0.55, flapSpeed: 13 }
const PLANT_SWAY = { speed: 1.4, reach: 0.07 }
const ROAD = { width: 2, edge: 0.3, lift: 0.1, steps: 260, strips: 4, color: '#fbe9bd', edgeColor: '#dcbd82' }
const ROLLING_LAND = { cell: 0.6, lift: 0.04, topGlow: 0.05, highest: 4, slopeShade: 0.34, steepest: 0.8 }
const GRASS_TILE_SIZE = 24
const FLOWER_HEIGHT = 0.62
const FLOWER_SPACING = 1.3
const TUFT_HEIGHT = 0.36
const TUFT_SPACING = 0.75
const TUFTS_FOR_EACH_FLOWER = 4
const PLANT_PLACING_ATTEMPTS = 40
const TREE_HEIGHT = 4
const TREE_SHADE = { width: 2.8, depth: 2.2 }
const FULL_TURN = Math.PI * 2
const SKY_CLOUD_COUNT = 10
const SKY_CLOUD_DISTANCE = 44
const SKY_CLOUD_HEIGHT = 15
const SKY_CLOUD_SPAN = 11
const FENCE_SPAN = 1.7
const FENCE_POST = { radius: 0.12, height: 1.05 }
const FENCE_RAIL = { height: 0.15, thickness: 0.09, lifts: [0.42, 0.8] }
const FENCE_POST_COLOR = '#b9773f'
const FENCE_RAIL_COLOR = '#d39a5b'
const POND_WATER_COLOR = '#58c4f5'
const POND_BANK_COLOR = '#d8c08c'
const POND_STONE_COLOR = '#b9bcc0'
const POND_LEAF_COLOR = '#5fb04a'
const BUSH_TINT = '#d9efcf'
const BUSH_FLOWER_COLORS = ['#ff8fb8', '#ffffff', '#ffd54f']
const BUSH_LUMPS = [
  [0, 0.55, 0, 0.62],
  [0.5, 0.4, 0.12, 0.45],
  [-0.48, 0.42, -0.08, 0.47],
  [0.08, 0.38, 0.5, 0.42],
  [-0.06, 0.4, -0.5, 0.44],
]
const SKY_LIGHT_STRENGTH = 1.6
const SUN_LIGHT_STRENGTH = 1.7
const STAR_FIELD = { count: 220, distance: 170, lowest: 0.15, size: 1.5 }
const FIREFLIES = { count: 16, nearest: 4, spread: 13, lowest: 0.6, rise: 1.6, size: 0.34, color: '#fff3a0' }
const GLOW_PIXELS = 32
const skyMoods = {
  day: { top: '#63bdfb', horizon: '#d3f0ff', haze: '#d9f1ff', light: '#ffffff', strength: 1, pictureTint: '#ffffff', hasStars: false },
  sunset: { top: '#6f86d6', horizon: '#ffd2a3', haze: '#ffe2c6', light: '#ffe3c8', strength: 0.96, pictureTint: '#ffe9d9', hasStars: false },
  night: { top: '#17245f', horizon: '#5468b8', haze: '#46579f', light: '#c6d0ff', strength: 0.8, pictureTint: '#b9c2ee', hasStars: true },
  space: { top: '#060a26', horizon: '#131b4d', haze: '#131b4d', light: '#ffffff', strength: 0.9, pictureTint: '#ffffff', hasStars: true },
}
const moodsOfTheDay = ['day', 'day', 'sunset', 'day', 'night']

const flowerIds = ['daisies', 'tulips', 'pinkFlowers']
const tuftIds = ['grassTuftLow', 'grassTuftTall']
const skyTextures = new Map()
let outdoorVisits = 0
let mood = skyMoods.day
const buildGroundShade = createShadeMaker()

function skyTextureOf({ top, horizon }) {
  if (!skyTextures.has(top)) skyTextures.set(top, drawSkyTexture(top, horizon))
  return skyTextures.get(top)
}

function buildStars() {
  const places = []
  for (let index = 0; index < STAR_FIELD.count; index++) {
    const around = index * GOLDEN_TURN
    const lift = STAR_FIELD.lowest + (1 - STAR_FIELD.lowest) * ((index * 0.6180339) % 1)
    const flat = Math.sqrt(1 - lift * lift)
    places.push(Math.sin(around) * flat * STAR_FIELD.distance, lift * STAR_FIELD.distance, Math.cos(around) * flat * STAR_FIELD.distance)
  }
  const shape = new THREE.BufferGeometry()
  shape.setAttribute('position', new THREE.Float32BufferAttribute(places, 3))
  return new THREE.Points(shape, new THREE.PointsMaterial({ color: '#ffffff', size: STAR_FIELD.size, fog: false }))
}

export function drawGlow() {
  const canvas = document.createElement('canvas')
  canvas.width = GLOW_PIXELS
  canvas.height = GLOW_PIXELS
  const context = canvas.getContext('2d')
  const middle = GLOW_PIXELS / 2
  const glow = context.createRadialGradient(middle, middle, 0, middle, middle, middle)
  glow.addColorStop(0, 'rgba(255, 255, 255, 1)')
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)')
  context.fillStyle = glow
  context.fillRect(0, 0, GLOW_PIXELS, GLOW_PIXELS)
  return new THREE.CanvasTexture(canvas)
}

export function buildFireflies(stage) {
  const fireflies = new THREE.Group()
  const light = new THREE.SpriteMaterial({
    map: drawGlow(),
    color: FIREFLIES.color,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })
  const flights = Array.from({ length: FIREFLIES.count }, (_, index) => {
    const around = index * GOLDEN_TURN
    const distance = FIREFLIES.nearest + ((index * 7) % FIREFLIES.spread)
    const firefly = new THREE.Sprite(light)
    fireflies.add(firefly)
    return { firefly, home: new THREE.Vector3(Math.sin(around) * distance, FIREFLIES.lowest, Math.cos(around) * distance), phase: index * 2.3 }
  })
  stage.onFrame((_, elapsedSeconds) => {
    for (const { firefly, home, phase } of flights) {
      firefly.position.set(
        home.x + Math.sin(elapsedSeconds * 0.5 + phase) * 1.4,
        home.y + (0.5 + 0.5 * Math.sin(elapsedSeconds * 0.8 + phase)) * FIREFLIES.rise,
        home.z + Math.cos(elapsedSeconds * 0.4 + phase) * 1.4,
      )
      firefly.scale.setScalar(FIREFLIES.size * (0.6 + 0.4 * Math.sin(elapsedSeconds * 2.2 + phase)))
    }
  })
  return fireflies
}

export function paintSky(stage, { isIndoors = false, advancesTime = true, moodName = null } = {}) {
  if (!isIndoors && advancesTime && !moodName) outdoorVisits += 1
  const moodOfTheHour = moodsOfTheDay[Math.max(outdoorVisits - 1, 0) % moodsOfTheDay.length]
  mood = skyMoods[moodName ?? (isIndoors ? 'day' : moodOfTheHour)]
  stage.scene.background = skyTextureOf(mood)
  stage.scene.fog = new THREE.Fog(mood.haze, HAZE.near, HAZE.far)
  shineLights(stage, mood.light, mood.strength)
  if (mood.hasStars && !moodName) stage.root.add(buildStars(), buildFireflies(stage))
}

function shineLights(stage, color, strength) {
  for (const [light, fullStrength] of [
    [stage.lights.sky, SKY_LIGHT_STRENGTH],
    [stage.lights.sun, SUN_LIGHT_STRENGTH],
  ]) {
    light.color.set(color)
    light.intensity = fullStrength * strength
  }
}

export async function fadeSky(stage, moodName, seconds) {
  const from = mood
  const to = skyMoods[moodName]
  const mixed = (name, share) => `#${new THREE.Color(from[name]).lerp(new THREE.Color(to[name]), share).getHexString()}`
  const sky = drawSkyTexture(from.top, from.horizon)
  mood = to
  stage.scene.background = sky
  await stage.tween({
    duration: seconds,
    update: (share) => {
      fillSky(sky.image, mixed('top', share), mixed('horizon', share))
      sky.needsUpdate = true
      stage.scene.fog?.color.set(mixed('haze', share))
      shineLights(stage, mixed('light', share), THREE.MathUtils.lerp(from.strength, to.strength, share))
    },
  })
  stage.scene.background = skyTextureOf(to)
  sky.dispose()
}

export function isNightTime() {
  return mood.hasStars
}

export function landHeightAt(x, z, flatRadius = FLAT_RADIUS) {
  const distance = Math.hypot(x, z)
  const rise = THREE.MathUtils.smoothstep(distance, flatRadius, flatRadius + HILL_RISE_SPAN)
  const around = Math.atan2(x, z)
  const roll =
    0.55 +
    0.25 * Math.sin(around * 3 + 0.7) +
    0.14 * Math.sin(around * 7 + 2.1 + distance * 0.07) +
    0.06 * Math.sin(around * 13 + distance * 0.16)
  return rise * roll * HILL_HEIGHT * (1 + Math.max(distance - flatRadius, 0) / HILL_GROWTH_SPAN)
}

function buildLand(flatRadius) {
  const places = []
  const textureSpots = []
  const tints = []
  const corners = []
  const nearTint = new THREE.Color('#ffffff')
  const farTint = new THREE.Color(FAR_LAND_TINT)
  const tint = new THREE.Color()
  for (let ring = 0; ring <= LAND_RINGS; ring++) {
    const distance = (ring / LAND_RINGS) * LAND_RADIUS
    for (let sector = 0; sector <= LAND_SECTORS; sector++) {
      const around = (sector / LAND_SECTORS) * FULL_TURN
      const x = Math.sin(around) * distance
      const z = Math.cos(around) * distance
      places.push(x, landHeightAt(x, z, flatRadius), z)
      textureSpots.push(x / GRASS_TILE_SIZE, z / GRASS_TILE_SIZE)
      tint.lerpColors(nearTint, farTint, THREE.MathUtils.smoothstep(distance, flatRadius, LAND_RADIUS))
      tints.push(tint.r, tint.g, tint.b)
    }
  }
  for (let ring = 0; ring < LAND_RINGS; ring++) {
    for (let sector = 0; sector < LAND_SECTORS; sector++) {
      const inner = ring * (LAND_SECTORS + 1) + sector
      const outer = inner + LAND_SECTORS + 1
      corners.push(inner, outer, inner + 1, outer, outer + 1, inner + 1)
    }
  }
  const shape = new THREE.BufferGeometry()
  shape.setAttribute('position', new THREE.Float32BufferAttribute(places, 3))
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(textureSpots, 2))
  shape.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3))
  shape.setIndex(corners)
  shape.computeVertexNormals()
  const grass = createTilingTexture('grass')
  return new THREE.Mesh(
    shape,
    new THREE.MeshStandardMaterial({
      map: grass,
      vertexColors: true,
      roughness: 1,
      emissive: '#ffffff',
      emissiveMap: grass,
      emissiveIntensity: LAND_GLOW,
    }),
  )
}

function buildMountains(flatRadius) {
  return Array.from({ length: MOUNTAIN_COUNT }, (_, index) => {
    const around = ((index + 0.5) / MOUNTAIN_COUNT) * FULL_TURN
    const distance = MOUNTAIN_DISTANCE * (0.9 + ((index * 5) % 4) * 0.07)
    const mountain = buildProp('mountain', { height: MOUNTAIN_HEIGHT * (0.72 + ((index * 7) % 5) * 0.11), shade: null })
    const x = Math.sin(around) * distance
    const z = Math.cos(around) * distance
    mountain.position.set(x, landHeightAt(x, z, flatRadius) - MOUNTAIN_SINK, z)
    mountain.rotation.y = index * 1.9
    return mountain
  })
}

function buildHillTrees(flatRadius) {
  return Array.from({ length: HILL_TREE_COUNT }, (_, index) => {
    const around = index * GOLDEN_TURN
    const distance = flatRadius + HILL_TREE_NEAREST + ((index * 37) % HILL_TREE_SPREAD)
    const tree = buildProp(index % 3 === 2 ? 'appleTree' : 'pine', { height: 4.5 + ((index * 11) % 7) * 0.5 })
    const x = Math.sin(around) * distance
    const z = Math.cos(around) * distance
    tree.position.set(x, landHeightAt(x, z, flatRadius) - 0.1, z)
    tree.rotation.y = index * 1.3
    return tree
  })
}

function buildSkyClouds() {
  return Array.from({ length: SKY_CLOUD_COUNT }, (_, index) => {
    const around = ((index + 0.4) / SKY_CLOUD_COUNT) * FULL_TURN
    const cloud = buildObject('cloud', {
      span: SKY_CLOUD_SPAN * (0.75 + ((index * 3) % 4) * 0.15),
      anchor: 'center',
      color: mood.pictureTint,
    })
    const distance = SKY_CLOUD_DISTANCE * (0.85 + ((index * 5) % 3) * 0.12)
    cloud.position.set(Math.sin(around) * distance, SKY_CLOUD_HEIGHT + ((index * 7) % 5) * 2.2, Math.cos(around) * distance)
    return cloud
  })
}

function buildButterflies() {
  return Array.from({ length: BUTTERFLY_COUNT }, (_, index) => {
    const around = index * GOLDEN_TURN
    const distance = BUTTERFLY_FLIGHT.nearest + ((index * 5) % BUTTERFLY_FLIGHT.spread)
    const body = buildObject('butterfly', { span: BUTTERFLY_SPAN, anchor: 'center' })
    return { body, home: new THREE.Vector3(Math.sin(around) * distance, BUTTERFLY_FLIGHT.height, Math.cos(around) * distance), phase: index * 1.7 }
  })
}

function flutter({ body, home, phase }, elapsedSeconds, heightAt) {
  const along = elapsedSeconds * BUTTERFLY_FLIGHT.speed + phase
  const before = body.position.clone()
  const x = home.x + Math.sin(along) * BUTTERFLY_FLIGHT.reach
  const z = home.z + Math.sin(along * 0.7 + phase) * BUTTERFLY_FLIGHT.reach
  body.position.set(x, heightAt(x, z) + home.y + Math.sin(along * 2.3) * BUTTERFLY_FLIGHT.rise, z)
  body.rotation.y = Math.atan2(body.position.x - before.x, body.position.z - before.z)
  body.scale.x = 0.3 + 0.7 * Math.abs(Math.sin(elapsedSeconds * BUTTERFLY_FLIGHT.flapSpeed + phase))
}

export function buildLandscape({
  stage = null,
  flatRadius = FLAT_RADIUS,
  hasButterflies = true,
  hasClouds = true,
  heightAt = () => 0,
} = {}) {
  const landscape = new THREE.Group()
  const clouds = new THREE.Group()
  const butterflies = stage && hasButterflies ? buildButterflies() : []
  if (hasClouds) clouds.add(...buildSkyClouds())
  landscape.add(
    buildLand(flatRadius),
    ...buildMountains(flatRadius),
    ...buildHillTrees(flatRadius),
    clouds,
    ...butterflies.map(({ body }) => body),
  )
  stage?.onFrame((deltaSeconds, elapsedSeconds) => {
    clouds.rotation.y += CLOUD_DRIFT_SPEED * deltaSeconds
    butterflies.forEach((butterfly) => flutter(butterfly, elapsedSeconds, heightAt))
  })
  return landscape
}

function buildRibbon(places, width, lift, material, heightAt) {
  const corners = []
  const textureSpots = []
  const order = []
  let travelled = 0
  places.forEach((place, index) => {
    const ahead = places[Math.min(index + 1, places.length - 1)]
    const behind = places[Math.max(index - 1, 0)]
    const along = new THREE.Vector3().subVectors(ahead, behind).setY(0).normalize()
    const aside = new THREE.Vector3(-along.z, 0, along.x).multiplyScalar(width / 2)
    if (index > 0) travelled += place.distanceTo(places[index - 1])
    for (let strip = 0; strip <= ROAD.strips; strip++) {
      const side = 1 - (strip / ROAD.strips) * 2
      const x = place.x + aside.x * side
      const z = place.z + aside.z * side
      corners.push(x, heightAt(x, z) + lift, z)
      textureSpots.push(strip / ROAD.strips, travelled / width)
    }
    if (index === places.length - 1) return
    for (let strip = 0; strip < ROAD.strips; strip++) {
      const first = index * (ROAD.strips + 1) + strip
      const next = first + ROAD.strips + 1
      order.push(first, first + 1, next, first + 1, next + 1, next)
    }
  })
  const shape = new THREE.BufferGeometry()
  shape.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3))
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(textureSpots, 2))
  shape.setIndex(order)
  shape.computeVertexNormals()
  return new THREE.Mesh(shape, material)
}

function roadMaterial(settings) {
  return new THREE.MeshStandardMaterial({
    ...settings,
    roughness: 1,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })
}

export function buildRoad(waypoints, heightAt = () => 0) {
  const road = new THREE.Group()
  const places = new THREE.CatmullRomCurve3(waypoints, false, 'catmullrom', 0.5).getSpacedPoints(ROAD.steps)
  const gravel = createTilingTexture('path')
  road.add(
    buildRibbon(places, ROAD.width + ROAD.edge * 2, ROAD.lift, roadMaterial({ color: ROAD.edgeColor }), heightAt),
    buildRibbon(places, ROAD.width, ROAD.lift * 1.5, roadMaterial({ map: gravel, color: ROAD.color }), heightAt),
  )
  return road
}

export function buildRollingLand({ minX, maxX, minZ, maxZ, heightAt }) {
  const columns = Math.ceil((maxX - minX) / ROLLING_LAND.cell)
  const rows = Math.ceil((maxZ - minZ) / ROLLING_LAND.cell)
  const corners = []
  const textureSpots = []
  const order = []
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const x = minX + ((maxX - minX) * column) / columns
      const z = minZ + ((maxZ - minZ) * row) / rows
      corners.push(x, heightAt(x, z) + ROLLING_LAND.lift, z)
      textureSpots.push(x / GRASS_TILE_SIZE, z / GRASS_TILE_SIZE)
    }
  }
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const first = row * (columns + 1) + column
      const below = first + columns + 1
      order.push(first, below, first + 1, below, below + 1, first + 1)
    }
  }
  const shape = new THREE.BufferGeometry()
  shape.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3))
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(textureSpots, 2))
  shape.setIndex(order)
  shape.computeVertexNormals()
  const { normal } = shape.attributes
  const tints = []
  for (let index = 0; index < normal.count; index++) {
    const height = THREE.MathUtils.clamp(corners[index * 3 + 1] - ROLLING_LAND.lift, 0, ROLLING_LAND.highest)
    const flatness = THREE.MathUtils.smoothstep(normal.getY(index), ROLLING_LAND.steepest, 1)
    const light = (1 + ROLLING_LAND.topGlow * height) * (1 - ROLLING_LAND.slopeShade * (1 - flatness))
    tints.push(light * (1 + height * 0.012), light, light * (1 - height * 0.02))
  }
  shape.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3))
  const grass = createTilingTexture('grass')
  return new THREE.Mesh(
    shape,
    new THREE.MeshStandardMaterial({
      map: grass,
      vertexColors: true,
      roughness: 1,
      emissive: '#ffffff',
      emissiveMap: grass,
      emissiveIntensity: LAND_GLOW,
    }),
  )
}

export function buildPlaza(radius) {
  const plaza = new THREE.Group()
  const lying = -Math.PI / 2
  const gravelShape = new THREE.CircleGeometry(radius, 48)
  const { uv } = gravelShape.attributes
  for (let index = 0; index < uv.count; index++) {
    uv.setXY(index, (uv.getX(index) * radius * 2) / ROAD.width, (uv.getY(index) * radius * 2) / ROAD.width)
  }
  const edge = new THREE.Mesh(new THREE.CircleGeometry(radius + ROAD.edge, 48), roadMaterial({ color: ROAD.edgeColor }))
  const gravel = new THREE.Mesh(gravelShape, roadMaterial({ map: createTilingTexture('path'), color: ROAD.color }))
  edge.rotation.x = lying
  edge.position.y = ROAD.lift * 0.9
  gravel.rotation.x = lying
  gravel.position.y = ROAD.lift * 1.6
  plaza.add(edge, gravel)
  return plaza
}

export function buildFence(corners) {
  const fence = new THREE.Group()
  const postShape = new THREE.CylinderGeometry(FENCE_POST.radius * 0.85, FENCE_POST.radius, FENCE_POST.height, 12)
  const postMaterial = new THREE.MeshStandardMaterial({ color: FENCE_POST_COLOR, roughness: 0.85 })
  const railMaterial = new THREE.MeshStandardMaterial({ color: FENCE_RAIL_COLOR, roughness: 0.85 })
  const buildPost = (x, z) => {
    const post = new THREE.Mesh(postShape, postMaterial)
    post.position.set(x, FENCE_POST.height / 2, z)
    return post
  }
  corners.slice(1).forEach(([endX, endZ], index) => {
    const [startX, startZ] = corners[index]
    const length = Math.hypot(endX - startX, endZ - startZ)
    const spanCount = Math.max(Math.round(length / FENCE_SPAN), 1)
    const railShape = new RoundedBoxGeometry(length + FENCE_RAIL.thickness, FENCE_RAIL.height, FENCE_RAIL.thickness, 2, 0.04)
    for (const lift of FENCE_RAIL.lifts) {
      const rail = new THREE.Mesh(railShape, railMaterial)
      rail.position.set((startX + endX) / 2, lift, (startZ + endZ) / 2)
      rail.rotation.y = -Math.atan2(endZ - startZ, endX - startX)
      fence.add(rail)
    }
    for (let step = index === 0 ? 0 : 1; step <= spanCount; step++) {
      const share = step / spanCount
      fence.add(buildPost(startX + (endX - startX) * share, startZ + (endZ - startZ) * share))
    }
  })
  return fence
}

export function buildPond(radius) {
  const pond = new THREE.Group()
  const lying = -Math.PI / 2
  const bank = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 1.16, 40),
    new THREE.MeshStandardMaterial({ color: POND_BANK_COLOR, roughness: 1 }),
  )
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 40),
    new THREE.MeshStandardMaterial({ color: POND_WATER_COLOR, roughness: 0.2 }),
  )
  const stoneShape = new THREE.SphereGeometry(1, 14, 10)
  const stoneMaterial = new THREE.MeshStandardMaterial({ color: POND_STONE_COLOR, roughness: 0.9 })
  const leafMaterial = new THREE.MeshStandardMaterial({ color: POND_LEAF_COLOR, roughness: 0.8 })
  bank.rotation.x = lying
  bank.position.y = 0.02
  water.rotation.x = lying
  water.position.y = 0.04
  pond.add(bank, water)
  const stoneCount = Math.round(radius * 7)
  for (let index = 0; index < stoneCount; index++) {
    const around = (index / stoneCount) * FULL_TURN
    const size = radius * (0.1 + ((index * 5) % 4) * 0.025)
    const stone = new THREE.Mesh(stoneShape, stoneMaterial)
    stone.position.set(Math.sin(around) * radius * 1.06, size * 0.35, Math.cos(around) * radius * 1.06)
    stone.scale.set(size * 1.25, size * 0.7, size)
    stone.rotation.y = index * 1.7
    pond.add(stone)
  }
  for (let index = 0; index < 3; index++) {
    const around = index * GOLDEN_TURN + 0.6
    const leaf = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.16, 20, 0.5, FULL_TURN - 0.9), leafMaterial)
    leaf.rotation.set(lying, 0, index * 2.1)
    leaf.position.set(Math.sin(around) * radius * 0.5, 0.06, Math.cos(around) * radius * 0.5)
    pond.add(leaf)
  }
  return pond
}

export function buildBush(height = 1) {
  const bush = new THREE.Group()
  const body = new THREE.Group()
  const lumpShape = new THREE.SphereGeometry(1, 20, 14)
  const flowerShape = new THREE.SphereGeometry(0.07, 8, 6)
  const leaves = new THREE.MeshStandardMaterial({ map: createTilingTexture('hedge'), color: BUSH_TINT, roughness: 0.85 })
  const flowers = BUSH_FLOWER_COLORS.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.7 }))
  BUSH_LUMPS.forEach(([x, y, z, radius], lumpIndex) => {
    const lump = new THREE.Mesh(lumpShape, leaves)
    lump.position.set(x, y, z)
    lump.scale.set(radius, radius * 0.9, radius)
    body.add(lump)
    for (let index = 0; index < 4; index++) {
      const around = index * GOLDEN_TURN + lumpIndex
      const lift = 0.25 + ((index * 3 + lumpIndex) % 4) * 0.17
      const reach = Math.sqrt(1 - lift * lift) * radius
      const flower = new THREE.Mesh(flowerShape, flowers[(index + lumpIndex) % flowers.length])
      flower.position.set(x + Math.sin(around) * reach, y + lift * radius * 0.9, z + Math.cos(around) * reach)
      body.add(flower)
    }
  })
  body.add(buildGroundShade(2.1, 1.9, 0, 0, 0))
  body.scale.setScalar(height / 1.15)
  bush.add(body)
  bush.userData.propId = 'bush'
  bush.userData.reach = height
  bush.userData.height = height
  return bush
}

export function buildCloud() {
  return buildObject('cloud', { span: 3.4, anchor: 'center', color: mood.pictureTint })
}

export function buildTree() {
  const tree = shadeUnder(buildObject('tree', { height: TREE_HEIGHT }), TREE_SHADE.width, TREE_SHADE.depth)
  tree.userData.propId = 'tree'
  return tree
}

export function buildSun() {
  return buildObject(mood.hasStars ? 'moon' : 'sun', { span: 3.8, anchor: 'center', color: mood.pictureTint })
}

export function buildMeadowPlants({ stage = null, flowerCount, area, keepClear = [], heightAt = () => 0 }) {
  const plants = new THREE.Group()
  const onTheLand = (spot) => ({ ...spot, y: heightAt(spot.x, spot.z) })
  const flowerSpots = choosePlantSpots(flowerCount, area, keepClear, FLOWER_SPACING).map(onTheLand)
  const tuftSpots = choosePlantSpots(flowerCount * TUFTS_FOR_EACH_FLOWER, area, keepClear, TUFT_SPACING).map(onTheLand)
  plants.add(...buildPlants(flowerIds, flowerSpots, FLOWER_HEIGHT), ...buildPlants(tuftIds, tuftSpots, TUFT_HEIGHT))
  stage?.onFrame((_, elapsedSeconds) => {
    const swayingKinds = new Set(plants.children.map((plant) => plant.material))
    let kind = 0
    for (const material of swayingKinds) {
      material.rotation = Math.sin(elapsedSeconds * PLANT_SWAY.speed + kind++) * PLANT_SWAY.reach
    }
  })
  return plants
}

function buildPlants(plantIds, spots, plantHeight) {
  return plantIds.flatMap((plantId, kind) => {
    const address = objectPictureAddress(plantId)
    const material = new THREE.SpriteMaterial({ map: createPictureTexture(address), alphaTest: 0.02, color: mood.pictureTint })
    const sprites = spots
      .filter((_, index) => index % plantIds.length === kind)
      .map((spot) => {
        const sprite = new THREE.Sprite(material)
        sprite.center.set(0.5, 0)
        sprite.position.set(spot.x, spot.y, spot.z)
        sprite.scale.setScalar(0.001)
        return sprite
      })
    loadPicture(address).then(() => {
      sprites.forEach((sprite) => fitPlant(sprite, pictureSizeInPixels(address), plantHeight))
    })
    return sprites
  })
}

function fitPlant(sprite, pixels, plantHeight) {
  const height = plantHeight * (0.8 + Math.random() * 0.45)
  const unitsPerPixel = height / pixels.contentHeight
  sprite.scale.set(pixels.width * unitsPerPixel, pixels.height * unitsPerPixel, 1)
}

function choosePlantSpots(count, area, keepClear, spacing) {
  const spots = []
  for (let attempt = 0; attempt < count * PLANT_PLACING_ATTEMPTS && spots.length < count; attempt++) {
    const spot = {
      x: area.minX + Math.random() * (area.maxX - area.minX),
      z: area.minZ + Math.random() * (area.maxZ - area.minZ),
    }
    const isInClearPlace = keepClear.some((place) => isInside(spot, place))
    const isTooClose = spots.some((other) => Math.hypot(other.x - spot.x, other.z - spot.z) < spacing)
    if (!isInClearPlace && !isTooClose) spots.push(spot)
  }
  return spots
}

function isInside(spot, place) {
  return spot.x > place.minX && spot.x < place.maxX && spot.z > place.minZ && spot.z < place.maxZ
}

function drawSkyTexture(topColor, horizonColor) {
  const canvas = document.createElement('canvas')
  canvas.width = 2
  canvas.height = 256
  fillSky(canvas, topColor, horizonColor)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function fillSky(canvas, topColor, horizonColor) {
  const context = canvas.getContext('2d')
  const shade = context.createLinearGradient(0, 0, 0, canvas.height)
  shade.addColorStop(0, topColor)
  shade.addColorStop(1, horizonColor)
  context.fillStyle = shade
  context.fillRect(0, 0, canvas.width, canvas.height)
}
