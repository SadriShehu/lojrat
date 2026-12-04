import * as THREE from 'three'
import { buildAnimal } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { hop, scaleTo, wobble, easeInQuad } from '../kit/motions.js'
import { brightColors, grassColor } from '../kit/palette.js'
import { part, sphere, cone, cylinder, pickRandom, pickRandomExcept, shuffled } from '../kit/parts.js'
import { paintSky } from '../kit/scenery.js'
import { createShapeGeometry } from '../kit/shapes.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { burstStars } from '../kit/stars.js'
import { buildGlyphTile } from '../kit/tiles.js'
import { praiseWords } from '../strings.js'
import { countedText, findNumberText, howManyText } from '../words/countWords.js'

const POINTS_PER_LEVEL = 4
const NEWEST_NUMBER_CHANCE = 0.7
const COUNT_TILE_COUNT = 3
const FIND_TILE_COUNT = 4

const LANDSCAPE_VIEW = { width: 10, height: 7.6 }
const PORTRAIT_VIEW = { width: 6.6, height: 9 }
const LANDSCAPE_TOP_RESERVE = 0.14
const PORTRAIT_TOP_RESERVE = 0.19
const EDGE_MARGIN = 0.2
const LANDSCAPE_OBJECT_COLUMNS = 5
const PORTRAIT_OBJECT_COLUMNS = 3
const LARGEST_OBJECT_CELL = 2
const OBJECT_FILL = 0.72
const HOP_HEIGHT = 0.25
const GAP_ABOVE_TILES = 0.5
const TILE_MODEL_SIZE = 1.4
const TILE_GAP = 0.3
const TILE_SIZE_BESIDE_OBJECTS = 1.8
const TILE_SIZE_ALONE = 2.4
const TILE_HIT_RADIUS = 0.8
const HILL_DEPTH = -3

const COUNT_STEP_SECONDS = 0.95
const PRAISE_SECONDS = 1.6

const levels = [
  { highestNumber: 3, newestNumbers: [1, 2, 3] },
  { highestNumber: 5, newestNumbers: [4, 5] },
  { highestNumber: 10, newestNumbers: [6, 7, 8, 9, 10] },
]

const tileColors = [brightColors.red, brightColors.blue, brightColors.green, brightColors.orange, brightColors.pink]

const countableBuilders = {
  apple: buildApple,
  balloon: buildBalloon,
  star: buildStar,
  ball: buildBall,
  duck: buildDuck,
  heart: buildHeart,
}

const countableIds = Object.keys(countableBuilders)

export function startNumbers(stage) {
  const hill = part(sphere(1), grassColor)
  const progress = createProgress({ highestLevel: levels.length, pointsPerLevel: POINTS_PER_LEVEL })
  let roundsPlayed = 0
  let previousNumber = null
  let previousCountableId = null
  let countedObjects = []
  let numberTiles = []

  paintSky(stage)
  stage.root.add(hill)
  stage.onResize(layoutRound)
  layoutRound()
  playRound()

  function layoutRound() {
    const portrait = stage.isPortrait()
    stage.fitView({
      target: new THREE.Vector3(0, 0, 0),
      direction: new THREE.Vector3(0, 0, 1),
      ...(portrait ? PORTRAIT_VIEW : LANDSCAPE_VIEW),
    })
    const { width, height } = stage.visibleSize
    const top = height / 2 - height * (portrait ? PORTRAIT_TOP_RESERVE : LANDSCAPE_TOP_RESERVE)
    const bottom = -height / 2 + EDGE_MARGIN
    const usableWidth = width - EDGE_MARGIN * 2

    const tileColumns = portrait && numberTiles.length > COUNT_TILE_COUNT ? 2 : Math.max(numberTiles.length, 1)
    const tileRows = Math.ceil(numberTiles.length / tileColumns)
    const largestTileSize = countedObjects.length > 0 ? TILE_SIZE_BESIDE_OBJECTS : TILE_SIZE_ALONE
    const tileSize = Math.min(largestTileSize, usableWidth / tileColumns - TILE_GAP)
    const tilePitch = tileSize + TILE_GAP
    const tilesHeight = tileRows * tilePitch

    const objectColumns = portrait ? PORTRAIT_OBJECT_COLUMNS : LANDSCAPE_OBJECT_COLUMNS
    const objectRows = Math.ceil(countedObjects.length / objectColumns)
    const gapAboveTiles = objectRows > 0 ? GAP_ABOVE_TILES : 0
    const heightForObjects = top - bottom - tilesHeight - gapAboveTiles
    const objectCell = Math.min(
      LARGEST_OBJECT_CELL,
      usableWidth / objectColumns,
      heightForObjects / (objectRows + HOP_HEIGHT),
    )
    const objectsHeight = objectRows > 0 ? (objectRows + HOP_HEIGHT) * objectCell : 0
    const contentHeight = objectsHeight + gapAboveTiles + tilesHeight
    const contentTop = (top + bottom) / 2 + contentHeight / 2

    placeInGrid(countedObjects, {
      columns: objectColumns,
      pitch: objectCell,
      firstRowY: contentTop - HOP_HEIGHT * objectCell - objectCell / 2,
      scale: objectCell,
    })
    placeInGrid(numberTiles, {
      columns: tileColumns,
      pitch: tilePitch,
      firstRowY: contentTop - objectsHeight - gapAboveTiles - tilePitch / 2,
      scale: tileSize / TILE_MODEL_SIZE,
    })
    hill.position.set(0, -height / 2, HILL_DEPTH)
    hill.scale.set(width, height * 0.16, 0.1)
  }

  function chooseNumber() {
    const level = levels[progress.level - 1]
    const allNumbers = Array.from({ length: level.highestNumber }, (_, index) => index + 1)
    const pool = Math.random() < NEWEST_NUMBER_CHANCE ? level.newestNumbers : allNumbers
    const freshPool = pool.filter((number) => number !== previousNumber)
    return pickRandom(freshPool.length > 0 ? freshPool : allNumbers.filter((number) => number !== previousNumber))
  }

  function chooseTileNumbers(correctNumber, tileCount) {
    const highestNumber = levels[progress.level - 1].highestNumber
    const wrongNumbers = Array.from({ length: highestNumber }, (_, index) => index + 1).filter(
      (number) => number !== correctNumber,
    )
    return shuffled([correctNumber, ...shuffled(wrongNumbers).slice(0, tileCount - 1)])
  }

  function addCountedObjects(countableId, objectCount) {
    const buildCountable = countableBuilders[countableId]
    const color = pickRandom(tileColors)
    countedObjects = Array.from({ length: objectCount }, () => addActor(fitIntoUnitCell(buildCountable(color))))
  }

  function addNumberTiles(tileNumbers, handleTileTap) {
    const colors = shuffled(tileColors)
    numberTiles = tileNumbers.map((number, index) => {
      const tile = buildGlyphTile(String(number), colors[index])
      tile.userData.number = number
      stage.makeTappable(tile, handleTileTap, { radius: TILE_HIT_RADIUS })
      return addActor(tile)
    })
  }

  function addActor(actor) {
    const holder = new THREE.Group()
    actor.scale.setScalar(0.001)
    holder.add(actor)
    stage.root.add(holder)
    scaleTo(stage, actor, 1)
    return { holder, actor }
  }

  async function playRound() {
    const asksHowMany = roundsPlayed === 0 || Math.random() < 0.5
    const correctNumber = chooseNumber()
    const countableId = pickRandomExcept(countableIds, previousCountableId)
    let answered = false
    previousNumber = correctNumber

    if (asksHowMany) {
      previousCountableId = countableId
      addCountedObjects(countableId, correctNumber)
    }
    addNumberTiles(chooseTileNumbers(correctNumber, asksHowMany ? COUNT_TILE_COUNT : FIND_TILE_COUNT), handleTileTap)
    layoutRound()
    askQuestion()

    function askQuestion() {
      if (asksHowMany) {
        showCaption({ text: howManyText(countableId) })
        say(`how-many-${countableId}`)
        return
      }
      showCaption({ text: findNumberText(correctNumber) })
      say(`find-number-${correctNumber}`)
    }

    async function handleTileTap(tile) {
      if (answered) return
      if (tile.userData.number !== correctNumber) {
        progress.penalize()
        playSound('nudge')
        wobble(stage, tile)
        return
      }
      answered = true
      progress.reward()
      playSound('chime')
      burstStars(stage, tile.getWorldPosition(new THREE.Vector3()))
      hop(stage, tile, { height: 0.2 })
      if (asksHowMany) await countAloud()
      else await nameNumber(correctNumber)
      await praise()
      await clearRound()
      await finishRound()
      playRound()
    }
  }

  async function countAloud() {
    await stage.wait(0.7)
    for (const [index, { actor }] of countedObjects.entries()) {
      nameNumberWithoutWaiting(index + 1)
      hop(stage, actor, { height: HOP_HEIGHT })
      await stage.wait(COUNT_STEP_SECONDS)
    }
  }

  async function nameNumber(number) {
    await stage.wait(0.5)
    nameNumberWithoutWaiting(number)
    await stage.wait(COUNT_STEP_SECONDS)
  }

  function nameNumberWithoutWaiting(number) {
    showCaption({ text: countedText(number) })
    say(`count-${number}`)
  }

  async function praise() {
    const praiseIndex = Math.floor(Math.random() * praiseWords.length)
    showCaption({ icon: '⭐', text: praiseWords[praiseIndex] })
    say(`praise-${praiseIndex}`)
    burstStars(stage, new THREE.Vector3(0, 0, 1), 18)
    countedObjects.forEach(({ actor }) => hop(stage, actor, { height: HOP_HEIGHT }))
    await stage.wait(PRAISE_SECONDS)
  }

  async function clearRound() {
    const leaving = [...countedObjects, ...numberTiles]
    await Promise.all(
      leaving.map(({ actor }) => scaleTo(stage, actor, 0, { duration: 0.25, ease: easeInQuad })),
    )
    leaving.forEach(({ holder }) => stage.discard(holder))
    countedObjects = []
    numberTiles = []
  }

  async function finishRound() {
    roundsPlayed += 1
    const newLevel = progress.takeLevelUp()
    if (newLevel) await announceLevel(stage, newLevel, new THREE.Vector3(0, 0, 1))
  }
}

function placeInGrid(items, { columns, pitch, firstRowY, scale }) {
  items.forEach(({ holder }, index) => {
    const row = Math.floor(index / columns)
    const rowLength = Math.min(columns, items.length - row * columns)
    const column = index - row * columns
    holder.position.set((column - (rowLength - 1) / 2) * pitch, firstRowY - row * pitch, 0)
    holder.scale.setScalar(scale)
  })
}

function fitIntoUnitCell(model) {
  const bounds = new THREE.Box3().setFromObject(model)
  const size = bounds.getSize(new THREE.Vector3())
  const center = bounds.getCenter(new THREE.Vector3())
  const fit = OBJECT_FILL / Math.max(size.x, size.y)
  const actor = new THREE.Group()
  model.scale.multiplyScalar(fit)
  model.position.copy(center).multiplyScalar(-fit)
  actor.add(model)
  return actor
}

function buildApple() {
  const apple = new THREE.Group()
  apple.add(part(sphere(0.42), '#e53935', { position: [0, 0.42, 0], scale: [1, 0.92, 1] }))
  apple.add(part(cylinder(0.03, 0.22), '#6b3f1d', { position: [0, 0.88, 0] }))
  apple.add(part(sphere(0.14), '#43a047', { position: [0.14, 0.9, 0], scale: [1, 0.35, 0.6] }))
  return apple
}

function buildBalloon(color) {
  const balloon = new THREE.Group()
  balloon.add(part(sphere(0.42), color, { position: [0, 0.5, 0], scale: [1, 1.18, 1] }))
  balloon.add(part(cone(0.09, 0.14), color, { position: [0, -0.04, 0] }))
  balloon.add(part(cylinder(0.015, 0.3), '#ffffff', { position: [0, -0.25, 0] }))
  return balloon
}

function buildStar() {
  return part(createShapeGeometry('star'), '#fdd835')
}

function buildHeart() {
  return part(createShapeGeometry('heart'), '#e53935')
}

function buildBall(color) {
  const ball = new THREE.Group()
  ball.add(part(sphere(0.45), color))
  ball.add(part(new THREE.TorusGeometry(0.44, 0.05, 10, 32), '#ffffff', { rotation: [Math.PI / 2.4, 0, 0.3] }))
  return ball
}

function buildDuck() {
  const duck = buildAnimal('duck')
  duck.rotation.y = 0.5
  return duck
}
