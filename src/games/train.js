import * as THREE from 'three'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { flyTo, scaleTo, wobble, easeInQuad, easeOutCubic } from '../kit/motions.js'
import { brightColorIds, brightColors } from '../kit/palette.js'
import { buildObject, objectPictureAddress } from '../kit/objects.js'
import { pickRandom, shuffled } from '../kit/parts.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { buildMeadowPlants, buildGround, buildTree, paintBackdrop, paintSky } from '../kit/scenery.js'
import { shadeUnder } from '../kit/shade.js'
import { shapeIds } from '../kit/shapes.js'
import { burstStars } from '../kit/stars.js'
import { createTilingTexture } from '../kit/textures.js'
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
const RAIL_HEIGHT = 0.05
const SLOT_HEIGHT = 1.2
const SLOT_SETBACK = 0.3
const SLOT_SCALE = 0.95
const SLOT_COLOR = '#37474f'
const SLOT_OPACITY = 0.5
const RAILS_LENGTH = 160
const RAILS_WIDTH = 1.7
const TRACK_PICTURE_SHAPE = 2048 / 163
const FLOWER_COUNT = 24

const VIEW_DIRECTION = new THREE.Vector3(-0.75, 0.5, 1)
const TOWARD_VIEWER = new THREE.Vector3(VIEW_DIRECTION.x, 0, VIEW_DIRECTION.z).normalize()
const FACING_VIEWER = Math.atan2(VIEW_DIRECTION.x, VIEW_DIRECTION.z)
const PORTRAIT_TOP_BAND_PIXELS = 165
const LANDSCAPE_TOP_BAND_PIXELS = 100
const VIEW_BOTTOM_SHARE = 0.03
const VIEW_SIDE_SHARE = 0.03

const flowerArea = { minX: -16, maxX: 16, minZ: -12, maxZ: 12 }
const trackPlace = { minX: -80, maxX: 80, minZ: -1.6, maxZ: 1.8 }
const shapesPlace = { minX: -5, maxX: 6.5, minZ: 1.8, maxZ: 7.5 }
const treePlaces = [
  [-3, -7],
  [7, -9],
  [15, -6],
  [22, -12],
]
const LOOSE_SHAPE_SCALE = 1.05
const LOOSE_SHAPE_LIFT = 0.06
const LOOSE_SHAPE_SHADE = { width: 0.95, depth: 0.55 }
const LOOSE_SHAPE_SPACING = 1.9
const LOOSE_ROW_SPACING = 2.1
const FIRST_LOOSE_ROW_Z = 2.5
const LOOSE_ROW_CENTRE_X = -0.6
const LOOSE_SHAPE_REACH = 0.75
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
  let wagonCount = levels[0].wagons
  let loosePlaces = []
  let wantedSlot = null

  paintSky(stage)
  paintBackdrop(stage, 'sky')
  stage.root.add(buildGround(), buildRails(), buildMeadowPlants({ flowerCount: FLOWER_COUNT, area: flowerArea, keepClear: [trackPlace, shapesPlace] }))
  addTrees()
  stage.onResize(frameScene)
  runTrain()

  stage.onFrame((_, elapsedSeconds) => {
    if (!wantedSlot) return
    wantedSlot.scale.setScalar(SLOT_SCALE * (1 + Math.sin(elapsedSeconds * 6) * 0.12))
  })

  function addTrees() {
    for (const [x, z] of treePlaces) {
      const tree = shadeUnder(buildTree(), 2.6, 1.6)
      tree.position.set(x, 0, z)
      stage.root.add(tree)
    }
  }

  function trainLength() {
    return (wagonCount - 1) * WAGON_SPACING + ENGINE_GAP
  }

  function frameScene() {
    const halfLength = trainLength() / 2 + WAGON_SPACING / 2
    const trainEnds = [-halfLength, halfLength].flatMap((x) => [
      new THREE.Vector3(x, 0, 0),
      new THREE.Vector3(x, TRAIN_HEIGHT_WITH_CARGO, 0),
    ])
    const looseEnds = loosePlaces.flatMap((place) => [
      new THREE.Vector3(place.x - LOOSE_SHAPE_REACH, 0, place.z),
      new THREE.Vector3(place.x + LOOSE_SHAPE_REACH, LOOSE_SHAPE_SCALE, place.z),
    ])
    const topBandPixels = stage.isPortrait() ? PORTRAIT_TOP_BAND_PIXELS : LANDSCAPE_TOP_BAND_PIXELS
    stage.frameAround([...trainEnds, ...looseEnds], VIEW_DIRECTION, {
      top: topBandPixels / Math.max(stage.canvas.clientHeight, 1),
      bottom: VIEW_BOTTOM_SHARE,
      side: VIEW_SIDE_SHARE,
    })
  }

  function offscreenDistance() {
    return stage.visibleSize.width + trainLength()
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
    cargo.forEach(({ shapeId, colorId }, index) => {
      const wagon = buildWagon(brightColors[colorId], shapeId)
      wagon.position.x = engineX + ENGINE_GAP + index * WAGON_SPACING
      slots.set(shapeId, wagon.userData.slot)
      train.add(wagon)
    })

    train.position.x = offscreenDistance()
    stage.root.add(train)
    playSound('chug')
    await stage.tween({
      duration: 1.7,
      ease: easeOutCubic,
      update: (progress) => {
        train.position.x = offscreenDistance() * (1 - progress)
      },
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
      showWantedShape()
      say(
        mustMatchColor
          ? `find-shape-${wanted.shapeId}-${wanted.colorId}`
          : `find-shape-${wanted.shapeId}`,
      )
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
        if (wanted) progress.penalize()
        playSound('nudge')
        wobble(stage, looseShape)
        if (wanted) showWantedShape()
        return
      }

      const slot = wantedSlot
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
      duration: 1.9,
      ease: easeInQuad,
      update: (progress) => {
        train.position.x = -offscreenDistance() * progress
      },
    })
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

function buildRails() {
  const track = createTilingTexture('track')
  const rails = new THREE.Mesh(
    new THREE.PlaneGeometry(RAILS_LENGTH, RAILS_WIDTH),
    new THREE.MeshBasicMaterial({ map: track, transparent: true }),
  )
  track.repeat.x = RAILS_LENGTH / (RAILS_WIDTH * TRACK_PICTURE_SHAPE)
  rails.rotation.x = -Math.PI / 2
  rails.position.y = 0.03
  return rails
}

function buildShape(shapeId, color, options) {
  return buildObject(shapeObjectIds[shapeId], { span: 1, color, ...options })
}

function buildWagon(color, shapeId) {
  const wagon = shadeUnder(buildObject('wagon', { height: WAGON_HEIGHT, color }), WAGON_SHADE.width, WAGON_SHADE.depth)
  const slot = buildShape(shapeId, SLOT_COLOR)
  slot.children[0].material.opacity = SLOT_OPACITY
  slot.position.copy(TOWARD_VIEWER).multiplyScalar(-SLOT_SETBACK).setY(SLOT_HEIGHT)
  slot.scale.setScalar(SLOT_SCALE)
  wagon.add(slot)
  wagon.position.y = RAIL_HEIGHT
  wagon.userData.slot = slot
  return wagon
}

function buildEngine() {
  const engine = shadeUnder(buildObject('train', { height: ENGINE_HEIGHT }), ENGINE_SHADE.width, ENGINE_SHADE.depth)
  engine.position.y = RAIL_HEIGHT
  return engine
}
