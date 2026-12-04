import * as THREE from 'three'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { flyTo, scaleTo, wobble, easeInQuad, easeOutCubic } from '../kit/motions.js'
import { brightColorIds, brightColors } from '../kit/palette.js'
import { part, box, cylinder, pickRandom, shuffled } from '../kit/parts.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { buildCloud, buildGround, buildSun, paintSky } from '../kit/scenery.js'
import { createShapeGeometry, shapeIds } from '../kit/shapes.js'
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
const WAGON_SPACING = 2.4
const ENGINE_LENGTH = 2.6
const SLOT_HEIGHT = 1.15
const SLOT_SCALE = 0.9
const LOOSE_SHAPE_SCALE = 1.15
const LOOSE_SHAPE_SPACING = 2.05
const LOOSE_ROW_SPACING = 2.7
const FIRST_LOOSE_ROW_Z = 4.2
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

export function startTrain(stage) {
  const progress = createProgress({ highestLevel: levels.length, pointsPerLevel: POINTS_PER_LEVEL })
  let wagonCount = levels[0].wagons
  let looseRowCount = 1
  let wantedSlot = null

  paintSky(stage)
  stage.root.add(buildGround(), buildRails())
  addBackdrop()
  runTrain()

  stage.onFrame((_, elapsedSeconds) => {
    if (!wantedSlot) return
    wantedSlot.scale.setScalar(SLOT_SCALE * (1 + Math.sin(elapsedSeconds * 6) * 0.12))
  })

  function addBackdrop() {
    const sun = buildSun()
    const cloud = buildCloud()
    sun.position.set(-7, 8, -16)
    cloud.position.set(5, 7, -14)
    stage.root.add(sun, cloud)
  }

  function trainLength() {
    return wagonCount * WAGON_SPACING + ENGINE_LENGTH
  }

  function frameScene() {
    const extraDepth = (looseRowCount - 1) * LOOSE_ROW_SPACING
    stage.fitView({
      target: new THREE.Vector3(0, 0.7, 2 + extraDepth / 2),
      direction: new THREE.Vector3(0, 0.55, 1),
      width: trainLength() + 0.8,
      height: 7.4 + extraDepth,
    })
  }

  function offscreenDistance() {
    return stage.visibleSize.width / 2 + trainLength()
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
        (column - (rowLength - 1) / 2) * LOOSE_SHAPE_SPACING,
        0.75,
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
    looseRowCount = new Set(positions.map((position) => position.z)).size
    frameScene()

    const train = new THREE.Group()
    const firstWagonX = -trainLength() / 2 + WAGON_SPACING / 2
    const slots = new Map()
    cargo.forEach(({ shapeId, colorId }, index) => {
      const wagon = buildWagon(brightColors[colorId], shapeId)
      wagon.position.x = firstWagonX + index * WAGON_SPACING
      slots.set(shapeId, wagon.userData.slot)
      train.add(wagon)
    })
    const engine = buildEngine()
    engine.position.x = firstWagonX + wagonCount * WAGON_SPACING + 0.1
    train.add(engine)

    train.position.x = -offscreenDistance()
    stage.root.add(train)
    playSound('chug')
    await stage.tween({
      duration: 1.7,
      ease: easeOutCubic,
      update: (progress) => {
        train.position.x = -offscreenDistance() * (1 - progress)
      },
    })

    const looseShapes = looseItems.map((item, index) => {
      const looseShape = part(createShapeGeometry(item.shapeId), brightColors[item.colorId])
      looseShape.position.copy(positions[index])
      looseShape.userData = item
      looseShape.scale.setScalar(0.001)
      stage.root.add(looseShape)
      scaleTo(stage, looseShape, LOOSE_SHAPE_SCALE)
      stage.makeTappable(looseShape, handleShapeTap, { radius: 0.75 })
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
      stage.removeTappable(looseShape)
      train.attach(looseShape)
      playSound('boing')
      scaleTo(stage, looseShape, SLOT_SCALE, { duration: 0.6, ease: easeOutCubic })
      const slotPosition = train.worldToLocal(slot.getWorldPosition(new THREE.Vector3()))
      await flyTo(stage, looseShape, slotPosition.setZ(slotPosition.z + 0.15), { arcHeight: 1.4 })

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
    showCaption({ icon: '🚂', text: trainCall })
    await stage.wait(0.9)
    playSound('chug')
    await stage.tween({
      duration: 1.9,
      ease: easeInQuad,
      update: (progress) => {
        train.position.x = offscreenDistance() * progress
      },
    })
    stage.discard(train)
  }

  async function finishTrain() {
    const shapesKnownBefore = levels[progress.level - 1].knownShapes
    const newLevel = progress.takeLevelUp()
    if (!newLevel) return
    await announceLevel(stage, newLevel, new THREE.Vector3(0, 2, 2))
    for (const shapeId of shapeIds.slice(shapesKnownBefore, levels[newLevel - 1].knownShapes)) {
      await introduceShape(shapeId)
    }
  }

  async function introduceShape(shapeId) {
    const color = brightColors[pickRandom(brightColorIds)]
    const showpiece = part(createShapeGeometry(shapeId), color, { position: [0, 1.6, 2.5] })
    showpiece.scale.setScalar(0.001)
    stage.root.add(showpiece)
    say(`shape-${shapeId}`)
    showCaption({ icon: shapeWords[shapeId].glyph, iconColor: color, text: shapeWords[shapeId].name })
    await scaleTo(stage, showpiece, 3)
    await stage.tween({
      duration: 1.6,
      update: (progress) => {
        showpiece.rotation.y = Math.sin(progress * Math.PI * 2) * 0.6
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
  const rails = new THREE.Group()
  rails.add(part(box(160, 0.12, 1.5), '#8d6e63', { position: [0, 0.06, 0] }))
  rails.add(part(box(160, 0.1, 0.1), '#546e7a', { position: [0, 0.17, 0.55] }))
  rails.add(part(box(160, 0.1, 0.1), '#546e7a', { position: [0, 0.17, -0.55] }))
  return rails
}

function buildWheel(x, radius = 0.32) {
  const wheels = new THREE.Group()
  for (const z of [-0.62, 0.62]) {
    wheels.add(part(cylinder(radius, 0.14), '#37474f', { position: [x, radius + 0.2, z], rotation: [Math.PI / 2, 0, 0] }))
  }
  return wheels
}

function buildWagon(color, shapeId) {
  const wagon = new THREE.Group()
  wagon.add(part(box(2.1, 1.35, 1.2), color, { position: [0, SLOT_HEIGHT, 0] }))
  wagon.add(part(box(1.7, 1.2, 0.04), '#ffffff', { position: [0, SLOT_HEIGHT, 0.61] }))
  wagon.add(buildWheel(-0.65), buildWheel(0.65))
  wagon.add(part(box(0.4, 0.12, 0.2), '#37474f', { position: [1.2, 0.75, 0] }))

  const slot = part(createShapeGeometry(shapeId, 0.04), '#455a64', { position: [0, SLOT_HEIGHT, 0.65] })
  slot.scale.setScalar(SLOT_SCALE)
  wagon.add(slot)
  wagon.userData.slot = slot
  return wagon
}

function buildEngine() {
  const engine = new THREE.Group()
  engine.add(part(box(2.3, 0.9, 1.2), '#e53935', { position: [0, 1.0, 0] }))
  engine.add(part(box(0.95, 1.1, 1.2), '#c62828', { position: [-0.65, 1.9, 0] }))
  engine.add(part(box(0.6, 0.5, 0.05), '#bbe6ff', { position: [-0.65, 2.0, 0.61] }))
  engine.add(part(box(1.15, 0.12, 1.35), '#fdd835', { position: [-0.65, 2.5, 0] }))
  engine.add(part(cylinder(0.2, 0.75), '#37474f', { position: [0.6, 1.8, 0] }))
  engine.add(part(cylinder(0.3, 0.16), '#37474f', { position: [0.6, 2.2, 0] }))
  engine.add(buildWheel(-0.7, 0.38), buildWheel(0.65))
  return engine
}
