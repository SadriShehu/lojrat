import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { buildAnimal } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { collectedAnimalIds } from '../kit/collection.js'
import { languageCode } from '../kit/language.js'
import { chooseNextGuide, guideModelId } from '../kit/mascot.js'
import { easeOutCubic, hop, scaleTo } from '../kit/motions.js'
import { buildObject, objectPictureAddress } from '../kit/objects.js'
import { brightColors } from '../kit/palette.js'
import { buildPicture } from '../kit/pictures.js'
import { buildProp, buildProps, keepViewClear, makePlayful } from '../kit/props.js'
import {
  buildBush,
  buildLandscape,
  buildMeadowPlants,
  buildPond,
  buildRoad,
  buildRollingLand,
  isNightTime,
  landHeightAt,
  paintSky,
} from '../kit/scenery.js'
import { bodyPictureAddress } from '../kit/space.js'
import { boxCorners } from '../kit/stage.js'
import { burstStars } from '../kit/stars.js'
import { buildGlyphTile } from '../kit/tiles.js'

const LOGO_FOLDER = `./ui/logos/${languageCode}`
const GRAND_PLACE_ID = 'castle'
const LANES = {
  wide: { columns: 7, across: 5, apart: 9.6, rise: 2.2 },
  long: { columns: 7, across: 6.4, apart: 8.8, rise: 1.8 },
  tall: { columns: 2, across: 6.2, apart: 7.8, rise: 0.9 },
}
const LONG_SCREEN_ASPECT = 1.9
const ROAD_AHEAD = 2.8
const ROAD_TURN_REACH = 5.4
const FIRST_LANE_HEIGHT = 0.5
const GRAND_PLACE_PEAK = 1.5
const LANE_BAND = { behind: 2.2, ahead: ROAD_AHEAD + 1.1 }
const LAND_FADE = { front: 4.5, back: 12, sideStart: 4.5, side: 9 }
const LAND_REACH = { side: 20, back: 22, front: 9 }
const LAND_FLAT_RADIUS = 46
const LEVEL_SPOT_BLEND = 2
const PLATE = { color: '#f6e7b8', edgeColor: '#e2c98a', edge: 0.18, lift: 0.05, rings: 8, depthPull: -4 }
const SIGN_SWAY = { speed: 1.6, reach: 0.08 }
const TILE_SCALE = 0.72
const CARD_SIZE = { width: 1.2, height: 1.5, depth: 0.12 }
const GUIDE = { height: 2.3, hopSeconds: 0.6, reach: 1.2 }
const STAR_GATE = { span: 4.8, aside: 3.4, ahead: 3.2, reach: 2.5, roadBefore: 7 }
const POND_RADIUS = 1.4
const FLOATING = { bobSpeed: 0.8, bobReach: 0.35, turnSpeed: 0.12, spinSeconds: 0.9, wrap: 34 }
const PICK_SECONDS = 0.6
const FLOWER_COUNT = 70
const VIEW_DIRECTION = new THREE.Vector3(0, 0.95, 1)
const TITLE_BAND_SHARE = { wide: 0.19, tall: 0.11 }
const VIEW_BOTTOM_SHARE = 0.03
const VIEW_SIDE_SHARE = 0.02

const usualPlace = {
  reach: { across: 2.1, along: 1.6, height: 3.8 },
  hitArea: { radius: 1.9, height: 1.3 },
  plateRadius: 2.2,
  signHeight: 3.1,
  signSpan: 2.9,
}
const grandPlace = {
  reach: { across: 3.4, along: 2.4, height: 7 },
  hitArea: { radius: 3, height: 2.4 },
  plateRadius: 3.5,
  signHeight: 6.1,
  signSpan: 3.4,
}
const placeBumps = [0, 0.6, 0.2, 0.7, 0.1, 0.5]
const tileColors = [brightColors.pink, brightColors.blue, brightColors.orange]
const bankItems = {
  wide: ['sunflower', 'mushroomHouse', 'unicorn', 'crystals', 'pond'],
  tall: ['mushroomHouse', 'crystals', 'unicorn', 'pond', 'sunflower'],
}
const bankItemSizes = {
  mushroomHouse: { height: 2.1, turnDegrees: 10 },
  unicorn: { height: 1.5, turnDegrees: 25 },
  crystals: { height: 1.3 },
  sunflower: { height: 1.3 },
}

function buildTileStack(glyphs) {
  const stack = new THREE.Group()
  const places = [
    [-0.55, 0, 0.1, -0.2],
    [0.55, 0, 0, 0.25],
    [0, 1, 0.05, 0.1],
  ]
  glyphs.forEach((glyph, index) => {
    const [x, level, z, turn] = places[index]
    const tile = buildGlyphTile(glyph, tileColors[index])
    tile.scale.setScalar(TILE_SCALE)
    tile.position.set(x, (level + 0.5) * 1.4 * TILE_SCALE, z)
    tile.rotation.y = turn
    stack.add(tile)
  })
  return stack
}

function buildBalloonBunch() {
  const bunch = new THREE.Group()
  const places = [
    [-0.65, 1.45, 0, brightColors.red],
    [0, 1.85, 0.1, brightColors.yellow],
    [0.65, 1.5, -0.1, brightColors.blue],
  ]
  for (const [x, y, z, color] of places) {
    const balloon = buildObject('balloon', { height: 1.45, color, anchor: 'center' })
    balloon.position.set(x, y, z)
    bunch.add(balloon)
  }
  return bunch
}

function buildCardPair() {
  const pair = new THREE.Group()
  const places = [
    [-0.55, -0.22, brightColors.pink],
    [0.55, 0.22, brightColors.blue],
  ]
  for (const [x, turn, color] of places) {
    const card = new THREE.Group()
    const face = new THREE.Mesh(
      new RoundedBoxGeometry(CARD_SIZE.width, CARD_SIZE.height, CARD_SIZE.depth, 3, 0.05),
      new THREE.MeshStandardMaterial({ color, roughness: 0.7 }),
    )
    const star = buildObject('star', { span: 0.8, anchor: 'center' })
    star.position.z = CARD_SIZE.depth
    card.add(face, star)
    card.position.set(x, CARD_SIZE.height / 2 + 0.05, 0)
    card.rotation.set(-0.25, turn, 0)
    pair.add(card)
  }
  return pair
}

function buildPuzzleTable() {
  const table = buildProps([{ id: 'kidsTable', height: 1.3 }])
  const piece = buildPicture(objectPictureAddress('puzzle'), { height: 1.3 })
  piece.position.y = 1.3
  table.add(piece)
  return table
}

function buildTrainStop() {
  const stop = new THREE.Group()
  const engine = buildObject('train', { height: 1.8 })
  engine.rotation.y = -0.7
  stop.add(engine)
  return stop
}

function buildMazeGate() {
  const gate = buildProps([{ id: 'gardenArch', height: 2.3 }])
  for (const side of [-1, 1]) {
    const bush = buildBush(0.8)
    bush.position.set(side * 1.5, 0, 0.2)
    gate.add(bush)
  }
  return gate
}

function buildSpacePort() {
  const port = buildProps([{ id: 'rocket', height: 2.2, x: -0.75, z: 0.3, turnDegrees: 15 }])
  const planet = buildPicture(bodyPictureAddress('saturn'), { span: 2.2, anchor: 'center' })
  planet.position.set(0.85, 1.5, -0.2)
  port.add(planet)
  return port
}

function buildTrophyStand() {
  const stand = new THREE.Group()
  const shown = collectedAnimalIds().slice(-3)
  const step = new THREE.Mesh(
    new RoundedBoxGeometry(3.4, 0.45, 1.8, 3, 0.1),
    new THREE.MeshStandardMaterial({ color: '#edd3a4', roughness: 0.85 }),
  )
  step.position.y = 0.225
  stand.add(step)
  if (shown.length === 0) {
    const trophy = buildPicture(objectPictureAddress('trophy'), { height: 1.5 })
    trophy.position.y = 0.45
    stand.add(trophy)
  }
  shown.forEach((animalId, index) => {
    const animal = buildAnimal(animalId)
    animal.scale.setScalar(1.15 / animal.userData.height)
    animal.position.set((index - (shown.length - 1) / 2) * 1.1, 0.45, 0)
    stand.add(animal)
  })
  return stand
}

const placeBuilders = {
  farm: () => buildProps([
    { id: 'barn', height: 2.6, z: -0.3 },
    { id: 'hayBale', height: 0.75, x: 1.5, z: 0.9, turnDegrees: 30 },
  ]),
  balloons: buildBalloonBunch,
  feed: () => buildProps([
    { id: 'basket', height: 1.3 },
    { id: 'wheelbarrow', height: 1.05, x: -1.4, z: -0.3, turnDegrees: 120 },
  ]),
  train: buildTrainStop,
  letters: () => buildTileStack(['A', 'B', 'C']),
  numbers: () => buildTileStack(['1', '2', '3']),
  maze: buildMazeGate,
  puzzle: buildPuzzleTable,
  memory: buildCardPair,
  solar: buildSpacePort,
  castle: () => buildProps([
    { id: 'castle', height: 5, z: -0.6 },
    { id: 'dragon', height: 1.8, x: 2.7, z: 1.5, turnDegrees: -30 },
  ]),
  collection: buildTrophyStand,
}

function sizesOf(placeId) {
  return placeId === GRAND_PLACE_ID ? grandPlace : usualPlace
}

function buildPlate(radius, x, z, heightAt) {
  const plate = new THREE.Group()
  const discs = [
    [radius, PLATE.edgeColor, PLATE.lift],
    [radius - PLATE.edge, PLATE.color, PLATE.lift * 1.5],
  ]
  for (const [discRadius, color, lift] of discs) {
    const shape = new THREE.RingGeometry(0.001, discRadius, 48, PLATE.rings).rotateX(-Math.PI / 2)
    const { position } = shape.attributes
    for (let index = 0; index < position.count; index++) {
      position.setY(index, heightAt(x + position.getX(index), z + position.getZ(index)) + lift)
    }
    shape.computeVertexNormals()
    plate.add(
      new THREE.Mesh(
        shape,
        new THREE.MeshStandardMaterial({
          color,
          roughness: 1,
          polygonOffset: true,
          polygonOffsetFactor: PLATE.depthPull,
          polygonOffsetUnits: PLATE.depthPull,
        }),
      ),
    )
  }
  plate.position.set(x, 0, z)
  return plate
}

function createLand({ laneStops, laneZ, halfLength, bumps, levelSpots }) {
  const { lerp, smoothstep } = THREE.MathUtils
  const lastLane = laneStops.length - 1
  const nearEdge = (lane) => laneZ(lane) + LANE_BAND.ahead
  const farEdge = (lane) => laneZ(lane) - LANE_BAND.behind

  function alongLane(lane, x) {
    const stops = laneStops[lane]
    if (x <= stops[0].x) return stops[0].height
    for (let index = 1; index < stops.length; index++) {
      const before = stops[index - 1]
      const after = stops[index]
      if (x > after.x) continue
      const share = (x - before.x) / (after.x - before.x)
      return before.height + ((after.height - before.height) * (1 - Math.cos(share * Math.PI))) / 2
    }
    return stops.at(-1).height
  }

  function acrossLanes(x, z) {
    if (z >= farEdge(0)) return alongLane(0, x) * (1 - smoothstep(z, nearEdge(0), nearEdge(0) + LAND_FADE.front))
    for (let lane = 1; lane <= lastLane; lane++) {
      if (z >= nearEdge(lane)) {
        return lerp(alongLane(lane, x), alongLane(lane - 1, x), smoothstep(z, nearEdge(lane), farEdge(lane - 1)))
      }
      if (z >= farEdge(lane)) return alongLane(lane, x)
    }
    return alongLane(lastLane, x) * smoothstep(z, farEdge(lastLane) - LAND_FADE.back, farEdge(lastLane))
  }

  function rollingHeight(x, z) {
    const sideStart = halfLength + LAND_FADE.sideStart
    let height = acrossLanes(x, z) * (1 - smoothstep(Math.abs(x), sideStart, sideStart + LAND_FADE.side))
    for (const bump of bumps) {
      const share = Math.hypot(x - bump.x, z - bump.z) / bump.radius
      if (share < 1) height += (bump.height * (Math.cos(share * Math.PI) + 1)) / 2
    }
    return height
  }

  const spots = levelSpots.map((spot) => ({ ...spot, height: rollingHeight(spot.x, spot.z) }))

  return (x, z) => {
    let height = rollingHeight(x, z)
    for (const spot of spots) {
      const distance = Math.hypot(x - spot.x, z - spot.z)
      height = lerp(height, spot.height, 1 - smoothstep(distance, spot.radius, spot.radius + LEVEL_SPOT_BLEND))
    }
    return Math.max(height, landHeightAt(x, z, LAND_FLAT_RADIUS))
  }
}

function planLandmarks({ halfLength, frontZ, farZ, isTall }) {
  const spread = isTall ? 5 : halfLength
  return [
    { id: 'wizardTower', height: 6.2, x: spread * 0.78, z: farZ - 9.5, turnDegrees: -15, hill: { radius: 7, height: 2.8 } },
    { id: 'treeHouse', height: 5.6, x: -(halfLength + 7), z: farZ - 6.5, turnDegrees: 25, hill: { radius: 6, height: 2.4 } },
    { id: 'windmill', height: 6.4, x: halfLength + 10.5, z: (frontZ + farZ) / 2 - 1, turnDegrees: -25, hill: { radius: 6, height: 2.6 } },
    { id: 'appleTree', height: 3.8, x: -spread * (isTall ? 1.3 : 0.1), z: farZ - 7.5, hill: { radius: 5, height: 1.6 } },
    { id: 'pine', height: 4.2, x: spread * (isTall ? 1.5 : 0.36), z: farZ - 8.5, hill: { radius: 4.5, height: 1.4 } },
    { id: 'pine', height: 5.6, x: -(halfLength + 12.5), z: farZ - 12, hill: { radius: 5, height: 2 } },
    { id: 'pine', height: 5, x: -(halfLength + 9.5), z: frontZ - 2, hill: { radius: 4.6, height: 1.8 } },
    { id: 'appleTree', height: 4.2, x: halfLength + 8.5, z: frontZ + 6 },
  ]
}

function planFloaters({ halfLength, frontZ, farZ, isTall }) {
  const balloon = { id: 'hotAirBalloon', height: 3.2, x: -halfLength, lift: 7.4, z: farZ - 8, turnDegrees: 0, drift: 0.5 }
  if (isTall) {
    return [
      { id: 'floatingIsland', span: 3.4, x: halfLength + 3.4, lift: 5.5, z: (frontZ + farZ) / 2 + 2, turnDegrees: 20, drift: 0 },
      balloon,
    ]
  }
  return [
    { id: 'floatingIsland', span: 4, x: -(halfLength + 7.5), lift: 5, z: (frontZ + farZ) / 2 - 1, turnDegrees: 20, drift: 0 },
    { id: 'floatingIsland', span: 3.2, x: halfLength * 1.02, lift: 7, z: farZ - 9, turnDegrees: 200, drift: 0 },
    balloon,
  ]
}

export function startMenu(stage, { placeIds, onPick }) {
  paintSky(stage, { advancesTime: false })
  const places = placeIds.map(buildPlace)
  const mapThings = []
  let heightAt = () => 0
  let floaters = []
  let guide = buildGuide()
  let map = null
  let isLeaving = false

  keepViewClear(stage, mapThings)
  stage.root.add(
    buildLandscape({ stage, flatRadius: LAND_FLAT_RADIUS, hasClouds: false, heightAt: (x, z) => heightAt(x, z) }),
    guide,
  )
  stage.root.add(...places.map(({ place }) => place))
  arrangeMap()
  stage.onResize(arrangeMap)
  stage.onFrame((deltaSeconds, elapsedSeconds) => {
    places.forEach(({ sign, sizes }, index) => {
      sign.position.y = sizes.signHeight + Math.sin(elapsedSeconds * SIGN_SWAY.speed + index) * SIGN_SWAY.reach
    })
    floaters.forEach(({ body, plan }, index) => {
      body.position.x += plan.drift * deltaSeconds
      if (body.position.x > FLOATING.wrap) body.position.x = -FLOATING.wrap
      body.position.y = plan.lift + Math.sin(elapsedSeconds * FLOATING.bobSpeed + index * 2) * FLOATING.bobReach
      body.rotation.y += FLOATING.turnSpeed * deltaSeconds
    })
    if (!isLeaving) guide.rotation.y = 0.6 + Math.sin(elapsedSeconds * 1.2) * 0.25
  })

  function buildPlace(placeId) {
    const place = new THREE.Group()
    const sizes = sizesOf(placeId)
    const sign = buildPicture(`${LOGO_FOLDER}/${placeId}.webp`, { span: sizes.signSpan, anchor: 'center' })
    sign.position.y = sizes.signHeight
    place.add(placeBuilders[placeId](), sign)
    place.userData.placeId = placeId
    stage.makeTappable(place, pickPlace, sizes.hitArea)
    return { place, sign, sizes, isGrand: placeId === GRAND_PLACE_ID }
  }

  function buildGuide() {
    const body = buildProp(guideModelId(isNightTime() ? 'sleep' : 'wave'), { height: GUIDE.height })
    stage.makeTappable(body, changeGuide, { radius: GUIDE.reach, height: GUIDE.height / 2 })
    return body
  }

  function changeGuide() {
    if (isLeaving) return
    const nextGuideId = chooseNextGuide()
    const place = guide.position.clone()
    stage.discard(guide)
    guide = buildGuide()
    guide.position.copy(place)
    guide.scale.setScalar(0.001)
    stage.root.add(guide)
    playSound('boing')
    playSound(nextGuideId)
    say(`animal-${nextGuideId}`)
    burstStars(stage, place.clone().setY(place.y + GUIDE.height * 0.6), 12)
    scaleTo(stage, guide, 1, { duration: 0.4 })
  }

  function spinFloater(body) {
    if (body.userData.isSpinning) return
    const firstTurn = body.rotation.y
    body.userData.isSpinning = true
    playSound('boing')
    stage
      .tween({
        duration: FLOATING.spinSeconds,
        ease: easeOutCubic,
        update: (progress) => {
          body.rotation.y = firstTurn + progress * Math.PI * 2
        },
      })
      .then(() => {
        body.userData.isSpinning = false
      })
  }

  function onTheLand(thing, x, z, sink = 0) {
    thing.position.set(x, heightAt(x, z) - sink, z)
    return thing
  }

  function buildLandmark({ id, x, z, turnDegrees = 0, hill, ...size }) {
    const landmark = onTheLand(buildProp(id, size), x, z, hill ? 0.1 : 0)
    landmark.rotation.y = THREE.MathUtils.degToRad(turnDegrees)
    return landmark
  }

  function buildFloater(plan) {
    const { id, x, z, lift, turnDegrees, drift, ...size } = plan
    const body = buildProp(id, { ...size, shade: null })
    body.position.set(x, lift, z)
    body.rotation.y = THREE.MathUtils.degToRad(turnDegrees)
    stage.makeTappable(body, spinFloater)
    return { body, plan }
  }

  function arrangeMap() {
    const isTall = stage.isPortrait()
    const isLong = stage.canvas.clientWidth / Math.max(stage.canvas.clientHeight, 1) >= LONG_SCREEN_ASPECT
    const { columns, across, apart, rise } = isTall ? LANES.tall : isLong ? LANES.long : LANES.wide
    const usualPlaces = places.filter(({ isGrand }) => !isGrand)
    const grand = places.find(({ isGrand }) => isGrand)
    const usualLanes = Math.ceil(usualPlaces.length / columns)
    const freeSlots = usualLanes * columns - usualPlaces.length
    const sharesLane = freeSlots >= 2
    const grandLane = sharesLane ? usualLanes - 1 : usualLanes
    const grandStep = sharesLane ? columns - (freeSlots + 1) / 2 : (columns - 1) / 2
    const laneCount = grandLane + 1
    const halfLength = ((columns - 1) / 2) * across
    const laneZ = (lane) => ((laneCount - 1) / 2 - lane) * apart
    const roadZ = (lane) => laneZ(lane) + ROAD_AHEAD
    const headingOf = (lane) => (lane % 2 === 0 ? 1 : -1)
    const acrossAt = (lane, step) => headingOf(lane) * (step - (columns - 1) / 2) * across
    const frontZ = laneZ(0)
    const farZ = laneZ(laneCount - 1)
    const laneStops = Array.from({ length: laneCount }, () => [])
    const spots = usualPlaces.map((entry, index) => {
      const lane = Math.floor(index / columns)
      const step = index - lane * columns
      return {
        entry,
        lane,
        x: acrossAt(lane, step),
        z: laneZ(lane),
        height: FIRST_LANE_HEIGHT + lane * rise + placeBumps[step % placeBumps.length],
      }
    })
    spots.push({
      entry: grand,
      lane: grandLane,
      x: acrossAt(grandLane, grandStep),
      z: laneZ(grandLane) - 0.6,
      height: FIRST_LANE_HEIGHT + grandLane * rise + GRAND_PLACE_PEAK,
    })
    for (const { lane, x, height } of spots) laneStops[lane].push({ x, height })
    laneStops.forEach((stops) => stops.sort((first, second) => first.x - second.x))

    const bankSpots = Array.from({ length: laneCount - 1 }, (_, bank) => {
      const z = (laneZ(bank) - LANE_BAND.behind + laneZ(bank + 1) + LANE_BAND.ahead) / 2
      const gapCount = isTall ? 1 : columns - 1
      return Array.from({ length: gapCount }, (_, gap) => ({ x: (gap - (gapCount - 1) / 2) * across, z }))
    }).flat()
    const itemIds = isTall ? bankItems.tall : bankItems.wide
    const bankPlan = bankSpots.map((spot, index) => ({ ...spot, id: itemIds[index % itemIds.length] }))
    const pondSpots = bankPlan.filter(({ id }) => id === 'pond')
    const landmarkPlan = planLandmarks({ halfLength, frontZ, farZ, isTall })

    heightAt = createLand({
      laneStops,
      laneZ,
      halfLength,
      bumps: landmarkPlan.filter(({ hill }) => hill).map(({ x, z, hill }) => ({ x, z, ...hill })),
      levelSpots: pondSpots.map(({ x, z }) => ({ x, z, radius: POND_RADIUS * 1.2 })),
    })

    const starGatePlace = new THREE.Vector3(-(halfLength + STAR_GATE.aside), 0, roadZ(0) + STAR_GATE.ahead)
    const entrance = starGatePlace.clone().setZ(starGatePlace.z + STAR_GATE.roadBefore)
    const grandSpot = spots.at(-1)
    const waypoints = [entrance, starGatePlace]
    const roadPlaces = []
    for (let lane = 0; lane < laneCount; lane++) {
      const heading = headingOf(lane)
      const z = roadZ(lane)
      const start =
        lane === 0
          ? new THREE.Vector3(-(halfLength + 2.2), 0, z + 0.9)
          : new THREE.Vector3(-heading * (halfLength + 2.6), 0, z)
      roadPlaces.push({ minX: -(halfLength + 4.4), maxX: halfLength + 4.4, minZ: laneZ(lane) - 2.2, maxZ: z + 1.7 })
      if (lane === grandLane) {
        const approach = new THREE.Vector3(grandSpot.x - heading * 3.4, 0, z)
        waypoints.push(start)
        if (Math.abs(approach.x - start.x) > 6) waypoints.push(start.clone().lerp(approach, 0.5).setZ(z - heading * 0.5))
        waypoints.push(approach, new THREE.Vector3(grandSpot.x, 0, grandSpot.z + grandPlace.plateRadius - 0.9))
        continue
      }
      const turnX = heading * (halfLength + ROAD_TURN_REACH)
      waypoints.push(start)
      if (lane === 0) waypoints.push(new THREE.Vector3(-halfLength * 0.55, 0, z + 0.2))
      waypoints.push(
        new THREE.Vector3(0, 0, z - heading * 0.5),
        new THREE.Vector3(heading * (halfLength + 2.6), 0, z),
        new THREE.Vector3(turnX, 0, z - apart / 2),
      )
      roadPlaces.push({
        minX: Math.min(turnX - 1.8, heading * (halfLength + 1.4)),
        maxX: Math.max(turnX + 1.8, heading * (halfLength + 1.4)),
        minZ: z - apart - 1.7,
        maxZ: z + 1.7,
      })
    }
    roadPlaces.push({
      minX: starGatePlace.x - STAR_GATE.reach,
      maxX: starGatePlace.x + STAR_GATE.reach,
      minZ: roadZ(0) - 1.8,
      maxZ: entrance.z + 1.8,
    })

    if (map) stage.discard(map)
    floaters.forEach(({ body }) => stage.discard(body))
    map = new THREE.Group()
    map.add(
      buildRollingLand({
        minX: -(halfLength + LAND_REACH.side),
        maxX: halfLength + LAND_REACH.side,
        minZ: farZ - LANE_BAND.behind - LAND_REACH.back,
        maxZ: frontZ + LANE_BAND.ahead + LAND_REACH.front,
        heightAt,
      }),
      buildRoad(waypoints, heightAt),
    )

    const corners = spots.flatMap(({ entry, x, z }) => {
      const { reach, plateRadius } = entry.sizes
      const y = heightAt(x, z)
      const ahead = entry.isGrand ? plateRadius + 0.6 : ROAD_AHEAD + 1.3
      const framedHeight = isTall ? reach.height : usualPlace.reach.height
      entry.place.position.set(x, y, z)
      delete entry.place.userData.restingHeight
      map.add(buildPlate(plateRadius, x, z, heightAt))
      return boxCorners([x - reach.across, y, z - reach.along], [x + reach.across, y + framedHeight, z + ahead])
    })

    const starGate = onTheLand(buildProp('starGate', { span: STAR_GATE.span }), starGatePlace.x, starGatePlace.z, 0.05)
    const landmarks = landmarkPlan.map(buildLandmark)
    const smallThings = bankPlan
      .filter(({ id }) => id !== 'pond')
      .map(({ id, x, z }) => buildLandmark({ id, x, z, ...bankItemSizes[id] }))
    smallThings.push(
      onTheLand(buildBush(0.9), starGatePlace.x - STAR_GATE.reach - 1.2, starGatePlace.z + 0.5),
      onTheLand(buildBush(0.9), halfLength + 4.6, roadZ(0) + 2.9),
    )
    map.add(starGate, ...landmarks, ...smallThings)
    map.add(...pondSpots.map(({ x, z }) => onTheLand(buildPond(POND_RADIUS), x, z, -0.03)))
    map.add(
      buildMeadowPlants({
        flowerCount: FLOWER_COUNT,
        area: { minX: -(halfLength + 14), maxX: halfLength + 14, minZ: farZ - 15, maxZ: frontZ + LANE_BAND.ahead + 5 },
        keepClear: [
          ...roadPlaces,
          ...bankPlan.map(({ x, z }) => ({ minX: x - 1.6, maxX: x + 1.6, minZ: z - 1.6, maxZ: z + 1.6 })),
          ...landmarkPlan.map(({ x, z }) => ({ minX: x - 1.4, maxX: x + 1.4, minZ: z - 1.4, maxZ: z + 1.4 })),
        ],
        heightAt,
      }),
    )
    floaters = planFloaters({ halfLength, frontZ, farZ, isTall }).map(buildFloater)
    stage.root.add(map, ...floaters.map(({ body }) => body))
    mapThings.splice(0, mapThings.length, ...landmarks)
    makePlayful(stage, [starGate, ...landmarks, ...smallThings])

    const guideX = starGatePlace.x + STAR_GATE.reach + 1.7
    const guideZ = starGatePlace.z + 0.4
    if (!isLeaving) {
      guide.position.set(guideX, heightAt(guideX, guideZ), guideZ)
      delete guide.userData.restingHeight
    }
    corners.push(
      ...boxCorners(
        [starGatePlace.x - STAR_GATE.reach, 0, starGatePlace.z - 1],
        [guideX + GUIDE.reach, STAR_GATE.span * 0.9, starGatePlace.z + 1.3],
      ),
    )
    stage.frameAround(corners, VIEW_DIRECTION, {
      top: isTall ? TITLE_BAND_SHARE.tall : TITLE_BAND_SHARE.wide,
      bottom: VIEW_BOTTOM_SHARE,
      side: VIEW_SIDE_SHARE,
    })
  }

  async function pickPlace(place) {
    if (isLeaving) return
    isLeaving = true
    playSound('boing')
    hop(stage, place, { height: 0.5, duration: PICK_SECONDS * 0.8 })
    sendGuideTo(place)
    await stage.wait(PICK_SECONDS)
    onPick(place.userData.placeId)
  }

  function sendGuideTo(place) {
    const start = guide.position.clone()
    const ahead = sizesOf(place.userData.placeId).plateRadius + 0.6
    const end = place.position.clone().add(new THREE.Vector3(0, 0, ahead))
    guide.rotation.y = Math.atan2(end.x - start.x, end.z - start.z)
    stage.tween({
      duration: GUIDE.hopSeconds,
      update: (progress) => {
        guide.position.lerpVectors(start, end, progress)
        guide.position.y = heightAt(guide.position.x, guide.position.z) + Math.abs(Math.sin(progress * Math.PI * 3)) * 0.7
      },
    })
  }
}
