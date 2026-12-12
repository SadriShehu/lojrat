import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { createHelper } from '../kit/hints.js'
import { flyTo, hop, scaleTo, wobble, easeInQuad, easeOutCubic } from '../kit/motions.js'
import { brightColorIds, brightColors } from '../kit/palette.js'
import { buildObject, objectPictureAddress } from '../kit/objects.js'
import { pickRandom, shuffled } from '../kit/parts.js'
import { buildProp, buildProps, keepViewClear, makePlayful, prepareGrowth } from '../kit/props.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { buildBush, buildFence, buildLandscape, buildMeadowPlants, buildTree, paintSky } from '../kit/scenery.js'
import { shadeUnder } from '../kit/shade.js'
import { shapeIds } from '../kit/shapes.js'
import { boxCorners } from '../kit/stage.js'
import { burstStars } from '../kit/stars.js'
import {
  findColoredShapeText,
  findShapeText,
  highestGameLevel,
  shapeWords,
  trainCall,
} from '../strings.js'

const POINTS_PER_LEVEL = 5
const PORTRAIT_WAGON_LIMIT = 2
const WAGON_SPACING = 2.15
const WAGON_HEIGHT = 1.45
const WAGON_SHADE = { width: 2.3, depth: 1.5 }
const ENGINE_HEIGHT = 2.05
const ENGINE_GAP = 2.35
const ENGINE_SHADE = { width: 2.9, depth: 1.6 }
const TRAIN_HEIGHT_WITH_CARGO = 2.5
const TRAIN_HALF_WIDTH = 0.8
const RAIL_HEIGHT = 0.2
const SLOT_HEIGHT = 0.75
const SLOT_SCALE = 0.95
const SLOT_COLOR = '#37474f'
const SLOT_OPACITY = 0.5
const TUNNEL_PLACE = 24
const TUNNEL_HEIGHT = 5.4
const TUNNEL_LENGTH = TUNNEL_HEIGHT * 3.69
const TRAIN_HIDING_DEPTH = 3
const TRAIN_ARRIVAL_SECONDS = 2.6
const TRAIN_LEAVING_SECONDS = 2.6
const TRACK_LENGTH = (TUNNEL_PLACE + 2) * 2
const TRACK_BED = { width: 2.5, lift: 0.02, pixels: 256, color: '#bfb3a0', stones: ['#a89c8a', '#d1c7b6', '#958a79', '#c9bda9'] }
const SLEEPER = { length: 0.3, height: 0.1, width: 1.75, spacing: 0.62, color: '#8a5a36' }
const RAIL = { width: 0.1, height: 0.1, apart: 0.47, color: '#c3cad2' }
const PLATFORM = { x: 2.5, z: -2.95, width: 11.5, depth: 2.7, height: 0.3, color: '#e9dfca', lineColor: '#ffd54f' }
const LAND_FLAT_RADIUS = 48
const FLOWER_COUNT = 30
const NAMING_SECONDS = 1.2
const SMOKE = { gapSeconds: 0.55, seconds: 1.4, rise: 1.8, drift: 0.6, span: 0.55 }
const CHIMNEY_PLACE = new THREE.Vector3(-0.72, 2.1, 0)

const VIEW_DIRECTION = new THREE.Vector3(-0.75, 0.5, 1)
const TOWARD_VIEWER = new THREE.Vector3(VIEW_DIRECTION.x, 0, VIEW_DIRECTION.z).normalize()
const FACING_VIEWER = Math.atan2(VIEW_DIRECTION.x, VIEW_DIRECTION.z)
const PORTRAIT_TOP_BAND_PIXELS = 165
const LANDSCAPE_TOP_BAND_PIXELS = 100
const VIEW_BOTTOM_SHARE = 0.03
const VIEW_SIDE_SHARE = 0.03

const flowerArea = { minX: -18, maxX: 18, minZ: -13, maxZ: 12 }
const trackPlace = { minX: -80, maxX: 80, minZ: -1.6, maxZ: 1.8 }
const shapesPlace = { minX: -5, maxX: 6.5, minZ: 1.8, maxZ: 7.5 }
const stationPlace = { minX: -4.5, maxX: 12.5, minZ: -9, maxZ: -1.5 }
const treePlaces = [
  [-16, -6.5],
  [13, -12.5],
  [-13, 10],
  [20, 8],
]
const fenceCorners = [
  [-15, -10.2],
  [-4.5, -10.2],
  [-4.5, -9],
  [9.5, -9],
  [9.5, -10.2],
  [18, -10.2],
]
const bushPlaces = [
  [-9.5, -9],
  [14.5, -8.6],
  [12.5, 5.2],
  [-11, 4.6],
]
const growingProps = [
  { id: 'flowerPot', height: 0.8, x: -1.6, y: PLATFORM.height, z: -4.1, shade: null },
  { id: 'sunflower', height: 1.6, x: 15, z: -9.4 },
  { id: 'mushroom', height: 0.8, x: 4.6, z: 8.2 },
  { id: 'rock', span: 1.4, x: -13, z: 6.4 },
  { id: 'hotAirBalloon', height: 6, x: -9, y: 9, z: -22, shade: null },
]
const stationProps = [
  { id: 'station', height: 4.6, x: PLATFORM.x, y: PLATFORM.height, z: -6.3, shaded: false },
  { id: 'lampPost', height: 2.4, x: -2.4, y: PLATFORM.height, z: -3.7, shaded: false },
  { id: 'lampPost', height: 2.4, x: 7.4, y: PLATFORM.height, z: -3.7, shaded: false },
  { id: 'bench', height: 0.95, x: -0.4, y: PLATFORM.height, z: -3.75, shaded: false },
  { id: 'bench', height: 0.95, x: 5.6, y: PLATFORM.height, z: -3.75, shaded: false },
  { id: 'flowerPot', height: 0.75, x: 1.3, y: PLATFORM.height, z: -4.1, shaded: false },
  { id: 'flowerPot', height: 0.75, x: 3.7, y: PLATFORM.height, z: -4.1, shaded: false },
  { id: 'signal', height: 2.5, x: 9.7, z: -1.9, turnDegrees: -30 },
  { id: 'waterTower', height: 4.4, x: 11.3, z: -4.6, turnDegrees: -90 },
  { id: 'appleTree', height: 4.2, x: -7.2, z: -7.4 },
  { id: 'pine', height: 5.6, x: -11.5, z: -11.5 },
  { id: 'pine', height: 4.8, x: 16.8, z: -6.2 },
  { id: 'pine', height: 6.2, x: 20, z: -12 },
  { id: 'rock', span: 1.7, x: -9.6, z: -3.4, turnDegrees: 40 },
  { id: 'rock', span: 2.1, x: 17.2, z: -2.9, turnDegrees: 200 },
  { id: 'rock', span: 1.4, x: 9.4, z: 7.2, turnDegrees: 120 },
  { id: 'mushroom', height: 0.8, x: -7.6, z: 6.4 },
  { id: 'sunflower', height: 1.7, x: 11.2, z: -9.4 },
  { id: 'sunflower', height: 1.5, x: 12.4, z: -9.5 },
  { id: 'sunflower', height: 1.8, x: 13.6, z: -9.4 },
]
const LOOSE_SHAPE_SCALE = 1.05
const LOOSE_SHAPE_LIFT = 0.06
const LOOSE_SHAPE_SHADE = { width: 0.95, depth: 0.55 }
const LOOSE_SHAPE_SPACING = 1.9
const LOOSE_ROW_SPACING = 2.1
const FIRST_LOOSE_ROW_Z = 2.5
const LOOSE_ROW_CENTRE_X = -0.6
const LOOSE_SHAPE_REACH = 0.75
const LOOSE_SHAPE_HALF_DEPTH = 0.3
const LOOSE_ROW_STAGGER = 0.5
const LONGEST_LANDSCAPE_ROW = 4
const LONGEST_PORTRAIT_ROW = 3

const levels = [
  { knownShapes: 2, wagons: 2, colorDecoys: 0 },
  { knownShapes: 3, wagons: 3, colorDecoys: 0 },
  { knownShapes: 4, wagons: 3, colorDecoys: 1 },
  { knownShapes: 5, wagons: 3, colorDecoys: 2 },
  { knownShapes: 6, wagons: 3, colorDecoys: 3 },
  { knownShapes: 7, wagons: 3, colorDecoys: 3 },
].slice(0, highestGameLevel)

const shapeObjectIds = {
  circle: 'whiteCircle',
  square: 'whiteSquare',
  triangle: 'whiteTriangle',
  star: 'whiteStar',
  heart: 'whiteHeart',
  diamond: 'whiteDiamond',
  moon: 'whiteMoon',
}

export function startTrain(stage) {
  const progress = createProgress({ highestLevel: levels.length, pointsPerLevel: POINTS_PER_LEVEL })
  const helper = createHelper(stage)
  let wagonCount = levels[0].wagons
  let loosePlaces = []
  let wantedSlot = null
  let smokingEngine = null
  let secondsToNextPuff = 0

  const scenery = buildProps(stationProps)

  paintSky(stage)
  stage.root.add(
    buildLandscape({ stage, flatRadius: LAND_FLAT_RADIUS }),
    buildRails(),
    buildTunnel(1),
    buildTunnel(-1),
    buildPlatform(),
    scenery,
    buildFence(fenceCorners),
    buildMeadowPlants({ stage, flowerCount: FLOWER_COUNT, area: flowerArea, keepClear: [trackPlace, shapesPlace, stationPlace] }),
  )
  addTrees()
  stage.onResize(frameScene)
  runTrain()

  stage.onFrame((deltaSeconds, elapsedSeconds) => {
    secondsToNextPuff -= deltaSeconds
    if (smokingEngine?.visible && secondsToNextPuff <= 0) {
      secondsToNextPuff = SMOKE.gapSeconds
      puffSmoke(smokingEngine)
    }
    if (!wantedSlot) return
    wantedSlot.scale.setScalar(SLOT_SCALE * (1 + Math.sin(elapsedSeconds * 6) * 0.12))
  })

  function addTrees() {
    for (const [x, z] of treePlaces) {
      const tree = buildTree()
      tree.position.set(x, 0, z)
      scenery.add(tree)
    }
    for (const [x, z] of bushPlaces) {
      const bush = buildBush(1.1)
      bush.position.set(x, 0, z)
      scenery.add(bush)
    }
    keepViewClear(stage, scenery.children)
    makePlayful(stage, scenery.children)
    prepareGrowth(stage, scenery, growingProps)
  }

  function puffSmoke(engine) {
    const puff = buildObject('cloud', { span: SMOKE.span, anchor: 'center' })
    const start = engine.localToWorld(CHIMNEY_PLACE.clone())
    puff.position.copy(start)
    puff.scale.setScalar(0.001)
    stage.root.add(puff)
    stage
      .tween({
        duration: SMOKE.seconds,
        update: (progress) => {
          puff.position.set(start.x + progress * SMOKE.drift, start.y + progress * SMOKE.rise, start.z)
          puff.scale.setScalar(Math.max(Math.sin(progress * Math.PI) * 1.5, 0.001))
        },
      })
      .then(() => stage.discard(puff))
  }

  function trainLength() {
    return (wagonCount - 1) * WAGON_SPACING + ENGINE_GAP
  }

  function frameScene() {
    const halfLength = trainLength() / 2 + WAGON_SPACING / 2
    const trainEnds = boxCorners(
      [-halfLength, 0, -TRAIN_HALF_WIDTH],
      [halfLength, TRAIN_HEIGHT_WITH_CARGO, TRAIN_HALF_WIDTH],
    )
    const looseEnds = loosePlaces.flatMap((place) =>
      boxCorners(
        [place.x - LOOSE_SHAPE_REACH, 0, place.z - LOOSE_SHAPE_HALF_DEPTH],
        [place.x + LOOSE_SHAPE_REACH, LOOSE_SHAPE_SCALE, place.z + LOOSE_SHAPE_HALF_DEPTH],
      ),
    )
    const topBandPixels = stage.isPortrait() ? PORTRAIT_TOP_BAND_PIXELS : LANDSCAPE_TOP_BAND_PIXELS
    stage.frameAround([...trainEnds, ...looseEnds], VIEW_DIRECTION, {
      top: topBandPixels / Math.max(stage.canvas.clientHeight, 1),
      bottom: VIEW_BOTTOM_SHARE,
      side: VIEW_SIDE_SHARE,
    })
  }

  function hiddenPlace() {
    return TUNNEL_PLACE + trainLength() / 2 + TRAIN_HIDING_DEPTH
  }

  function driveTrain(train, place) {
    train.position.x = place
    for (const vehicle of train.children) {
      vehicle.visible = Math.abs(place + vehicle.position.x) < TUNNEL_PLACE + TRAIN_HIDING_DEPTH
    }
  }

  function looseShapePositions(shapeCount) {
    const longestRow = stage.isPortrait() ? LONGEST_PORTRAIT_ROW : LONGEST_LANDSCAPE_ROW
    const rowCount = Math.ceil(shapeCount / longestRow)
    const firstRowLength = Math.ceil(shapeCount / rowCount)
    return Array.from({ length: shapeCount }, (_, index) => {
      const row = Math.floor(index / firstRowLength)
      const rowLength = row === 0 ? firstRowLength : shapeCount - firstRowLength
      const column = index - row * firstRowLength
      return new THREE.Vector3(
        LOOSE_ROW_CENTRE_X + (column - (rowLength - 1) / 2 + row * LOOSE_ROW_STAGGER) * LOOSE_SHAPE_SPACING,
        LOOSE_SHAPE_LIFT,
        FIRST_LOOSE_ROW_Z + row * LOOSE_ROW_SPACING,
      )
    })
  }

  async function runTrain() {
    const level = levels[progress.level - 1]
    const mustMatchColor = level.colorDecoys > 0
    wagonCount = stage.isPortrait() ? Math.min(level.wagons, PORTRAIT_WAGON_LIMIT) : level.wagons

    const cargo = chooseCargo(level.knownShapes, wagonCount)
    const looseItems = shuffled([...cargo, ...chooseColorDecoys(cargo, level.colorDecoys)])
    const positions = looseShapePositions(looseItems.length)
    loosePlaces = positions
    frameScene()

    const train = new THREE.Group()
    const engineX = -trainLength() / 2
    const slots = new Map()
    const engine = buildEngine()
    engine.position.x = engineX
    train.add(engine)
    smokingEngine = engine
    cargo.forEach(({ shapeId, colorId }, index) => {
      const wagon = buildWagon(brightColors[colorId], shapeId)
      wagon.position.x = engineX + ENGINE_GAP + index * WAGON_SPACING
      slots.set(shapeId, wagon.userData.slot)
      train.add(wagon)
    })

    driveTrain(train, hiddenPlace())
    stage.root.add(train)
    playSound('chug')
    await stage.tween({
      duration: TRAIN_ARRIVAL_SECONDS,
      ease: easeOutCubic,
      update: (progress) => driveTrain(train, hiddenPlace() * (1 - progress)),
    })

    const looseShapes = looseItems.map((item, index) => {
      const looseShape = shadeUnder(
        buildShape(item.shapeId, brightColors[item.colorId]),
        LOOSE_SHAPE_SHADE.width,
        LOOSE_SHAPE_SHADE.depth,
      )
      looseShape.position.copy(positions[index])
      Object.assign(looseShape.userData, item)
      looseShape.scale.setScalar(0.001)
      stage.root.add(looseShape)
      scaleTo(stage, looseShape, LOOSE_SHAPE_SCALE)
      stage.makeTappable(looseShape, handleShapeTap, { radius: 0.75, height: 0.5 })
      return looseShape
    })

    const waitingCargo = shuffled(cargo)
    let wanted = null
    askForNextShape()

    function askForNextShape() {
      wanted = waitingCargo.shift()
      wantedSlot = slots.get(wanted.shapeId)
      askForWantedShape()
      helper.ask({ repeat: askForWantedShape, showHint: hopWantedShape })
    }

    function askForWantedShape() {
      showWantedShape()
      say(
        mustMatchColor
          ? `find-shape-${wanted.shapeId}-${wanted.colorId}`
          : `find-shape-${wanted.shapeId}`,
      )
    }

    function hopWantedShape() {
      const wantedShape = looseShapes.find((shape) => shape.parent === stage.root && isWanted(shape.userData))
      if (wantedShape) hop(stage, wantedShape, { height: 0.5, duration: 0.4 })
    }

    async function nameThenAskAgain(shapeId, colorId) {
      const asked = wanted
      say(`shape-${shapeId}`)
      showCaption({ icon: shapeWords[shapeId].glyph, iconColor: brightColors[colorId], text: shapeWords[shapeId].name })
      await stage.wait(NAMING_SECONDS)
      if (wanted && wanted === asked) askForWantedShape()
    }

    function showWantedShape() {
      showCaption({
        icon: shapeWords[wanted.shapeId].glyph,
        iconColor: brightColors[wanted.colorId],
        text: mustMatchColor
          ? findColoredShapeText(wanted.shapeId, wanted.colorId)
          : findShapeText(wanted.shapeId),
      })
    }

    function isWanted(item) {
      return wanted && item.shapeId === wanted.shapeId && item.colorId === wanted.colorId
    }

    async function handleShapeTap(looseShape) {
      const { shapeId, colorId } = looseShape.userData
      if (!isWanted(looseShape.userData)) {
        playSound('nudge')
        wobble(stage, looseShape)
        if (!wanted) return
        helper.miss()
        nameThenAskAgain(shapeId, colorId)
        return
      }

      const slot = wantedSlot
      helper.done()
      wanted = null
      wantedSlot = null
      slot.scale.setScalar(SLOT_SCALE)
      slot.visible = false
      looseShape.userData.shade.visible = false
      stage.removeTappable(looseShape)
      train.attach(looseShape)
      playSound('boing')
      scaleTo(stage, looseShape, SLOT_SCALE, { duration: 0.6, ease: easeOutCubic })
      const slotPosition = train.worldToLocal(slot.getWorldPosition(new THREE.Vector3()))
      await flyTo(stage, looseShape, slotPosition, { arcHeight: 1.4 })

      progress.reward()
      playSound('chime')
      say(`shape-${shapeId}`)
      burstStars(stage, looseShape.getWorldPosition(new THREE.Vector3()), 8)
      showCaption({
        icon: shapeWords[shapeId].glyph,
        iconColor: brightColors[colorId],
        text: shapeWords[shapeId].name,
      })
      await stage.wait(1.3)

      if (waitingCargo.length > 0) {
        askForNextShape()
        return
      }
      const leftoverShapes = looseShapes.filter((shape) => shape.parent === stage.root)
      leftoverShapes.forEach((shape) => {
        stage.removeTappable(shape)
        scaleTo(stage, shape, 0, { duration: 0.3, ease: easeInQuad }).then(() => stage.discard(shape))
      })
      await sendTrainAway(train)
      await finishTrain()
      runTrain()
    }
  }

  async function sendTrainAway(train) {
    playSound('toot')
    say('train')
    showCaption({ picture: objectPictureAddress('train'), text: trainCall })
    await stage.wait(0.9)
    playSound('chug')
    await stage.tween({
      duration: TRAIN_LEAVING_SECONDS,
      ease: easeInQuad,
      update: (progress) => driveTrain(train, -hiddenPlace() * progress),
    })
    smokingEngine = null
    stage.discard(train)
  }

  async function finishTrain() {
    const shapesKnownBefore = levels[progress.level - 1].knownShapes
    const newLevel = progress.takeLevelUp()
    if (!newLevel) return
    await announceLevel(stage, newLevel, TOWARD_VIEWER.clone().multiplyScalar(2).setY(2))
    for (const shapeId of shapeIds.slice(shapesKnownBefore, levels[newLevel - 1].knownShapes)) {
      await introduceShape(shapeId)
    }
  }

  async function introduceShape(shapeId) {
    const color = brightColors[pickRandom(brightColorIds)]
    const showpiece = buildShape(shapeId, color, { upright: true, anchor: 'center' })
    showpiece.position.copy(TOWARD_VIEWER).multiplyScalar(2.5).setY(1.6)
    showpiece.scale.setScalar(0.001)
    stage.root.add(showpiece)
    say(`shape-${shapeId}`)
    showCaption({ icon: shapeWords[shapeId].glyph, iconColor: color, text: shapeWords[shapeId].name })
    await scaleTo(stage, showpiece, 3)
    await stage.tween({
      duration: 1.6,
      update: (progress) => {
        showpiece.rotation.y = FACING_VIEWER + Math.sin(progress * Math.PI * 2) * 0.6
      },
    })
    await scaleTo(stage, showpiece, 0, { duration: 0.3, ease: easeInQuad })
    stage.discard(showpiece)
  }
}

function chooseCargo(knownShapeCount, wagonCount) {
  const knownShapes = shapeIds.slice(0, knownShapeCount)
  const newestShape = knownShapes.at(-1)
  const olderShapes = shuffled(knownShapes.slice(0, -1)).slice(0, wagonCount - 1)
  const colorIds = shuffled(brightColorIds)
  return shuffled([newestShape, ...olderShapes]).map((shapeId, index) => ({
    shapeId,
    colorId: colorIds[index],
  }))
}

function chooseColorDecoys(cargo, decoyCount) {
  const decoys = []
  for (let index = 0; index < decoyCount; index++) {
    const { shapeId } = cargo[index % cargo.length]
    const takenColors = [...cargo, ...decoys]
      .filter((item) => item.shapeId === shapeId)
      .map((item) => item.colorId)
    const freeColors = brightColorIds.filter((colorId) => !takenColors.includes(colorId))
    decoys.push({ shapeId, colorId: pickRandom(freeColors) })
  }
  return decoys
}

function drawTrackBed() {
  const canvas = document.createElement('canvas')
  canvas.width = TRACK_BED.pixels
  canvas.height = TRACK_BED.pixels
  const context = canvas.getContext('2d')
  context.fillStyle = TRACK_BED.color
  context.fillRect(0, 0, TRACK_BED.pixels, TRACK_BED.pixels)
  for (let stone = 0; stone < 900; stone++) {
    context.fillStyle = TRACK_BED.stones[stone % TRACK_BED.stones.length]
    context.beginPath()
    context.ellipse(
      Math.random() * TRACK_BED.pixels,
      Math.random() * TRACK_BED.pixels,
      2 + Math.random() * 4,
      2 + Math.random() * 3,
      Math.random() * Math.PI,
      0,
      Math.PI * 2,
    )
    context.fill()
  }
  const edges = context.createLinearGradient(0, 0, 0, TRACK_BED.pixels)
  edges.addColorStop(0, 'rgba(0, 0, 0, 1)')
  edges.addColorStop(0.14, 'rgba(0, 0, 0, 0)')
  edges.addColorStop(0.86, 'rgba(0, 0, 0, 0)')
  edges.addColorStop(1, 'rgba(0, 0, 0, 1)')
  context.globalCompositeOperation = 'destination-out'
  context.fillStyle = edges
  context.fillRect(0, 0, TRACK_BED.pixels, TRACK_BED.pixels)
  const gravel = new THREE.CanvasTexture(canvas)
  gravel.colorSpace = THREE.SRGBColorSpace
  gravel.wrapS = THREE.RepeatWrapping
  gravel.repeat.x = TRACK_LENGTH / TRACK_BED.width
  return gravel
}

function buildRails() {
  const track = new THREE.Group()
  const bed = new THREE.Mesh(
    new THREE.PlaneGeometry(TRACK_LENGTH, TRACK_BED.width),
    new THREE.MeshBasicMaterial({ map: drawTrackBed(), transparent: true, depthWrite: false }),
  )
  const sleeperCount = Math.floor(TRACK_LENGTH / SLEEPER.spacing)
  const sleepers = new THREE.InstancedMesh(
    new RoundedBoxGeometry(SLEEPER.length, SLEEPER.height, SLEEPER.width, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: SLEEPER.color, roughness: 0.9 }),
    sleeperCount,
  )
  const place = new THREE.Matrix4()
  bed.rotation.x = -Math.PI / 2
  bed.position.y = TRACK_BED.lift
  for (let index = 0; index < sleeperCount; index++) {
    place.setPosition((index - (sleeperCount - 1) / 2) * SLEEPER.spacing, SLEEPER.height / 2 + TRACK_BED.lift, 0)
    sleepers.setMatrixAt(index, place)
  }
  track.add(bed, sleepers)
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(
      new RoundedBoxGeometry(TRACK_LENGTH, RAIL.height, RAIL.width, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: RAIL.color, roughness: 0.35, metalness: 0.25 }),
    )
    rail.position.set(0, RAIL_HEIGHT - RAIL.height / 2, side * RAIL.apart)
    track.add(rail)
  }
  return track
}

function buildTunnel(side) {
  const tunnel = buildProp('tunnel', { height: TUNNEL_HEIGHT, shade: null })
  tunnel.position.x = side * (TUNNEL_PLACE + TUNNEL_LENGTH / 2)
  tunnel.rotation.y = (-side * Math.PI) / 2
  return tunnel
}

function buildPlatform() {
  const platform = new THREE.Group()
  const slab = new THREE.Mesh(
    new RoundedBoxGeometry(PLATFORM.width, PLATFORM.height, PLATFORM.depth, 3, 0.08),
    new THREE.MeshStandardMaterial({ color: PLATFORM.color, roughness: 0.9 }),
  )
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(PLATFORM.width - 0.5, 0.14),
    new THREE.MeshStandardMaterial({ color: PLATFORM.lineColor, roughness: 0.8 }),
  )
  slab.position.y = PLATFORM.height / 2
  line.rotation.x = -Math.PI / 2
  line.position.set(0, PLATFORM.height + 0.005, PLATFORM.depth / 2 - 0.3)
  platform.add(slab, line)
  platform.position.set(PLATFORM.x, 0, PLATFORM.z)
  return platform
}

function buildShape(shapeId, color, options) {
  const shape = buildObject(shapeObjectIds[shapeId], { span: 1, color, ...options })
  shape.rotation.y = FACING_VIEWER
  return shape
}

function buildSlot(shapeId) {
  const slot = buildShape(shapeId, SLOT_COLOR)
  slot.traverse((piece) => {
    if (!piece.isMesh) return
    piece.material.transparent = true
    piece.material.opacity = SLOT_OPACITY
  })
  slot.position.y = SLOT_HEIGHT
  slot.scale.setScalar(SLOT_SCALE)
  return slot
}

function buildWagon(color, shapeId) {
  const wagon = new THREE.Group()
  const body = buildObject('wagon', { height: WAGON_HEIGHT, color })
  const slot = buildSlot(shapeId)
  wagon.add(body, slot)
  shadeUnder(wagon, WAGON_SHADE.width, WAGON_SHADE.depth)
  wagon.position.y = RAIL_HEIGHT
  wagon.userData.slot = slot
  return wagon
}

function buildEngine() {
  const engine = new THREE.Group()
  const body = buildObject('train', { height: ENGINE_HEIGHT })
  engine.add(body)
  shadeUnder(engine, ENGINE_SHADE.width, ENGINE_SHADE.depth)
  engine.position.y = RAIL_HEIGHT
  return engine
}
