import * as THREE from 'three'
import { buildAnimal } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { createHelper } from '../kit/hints.js'
import { hop, scaleTo, wobble, easeInQuad } from '../kit/motions.js'
import { buildObject, objectPictureAddress } from '../kit/objects.js'
import { brightColors } from '../kit/palette.js'
import { pickRandom, pickRandomExcept, shuffled } from '../kit/parts.js'
import { prepareGrowth } from '../kit/props.js'
import { buildRoom, RUG_TOP } from '../kit/rooms.js'
import { paintSky } from '../kit/scenery.js'
import { shadeUnder } from '../kit/shade.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { boxCorners } from '../kit/stage.js'
import { burstStars } from '../kit/stars.js'
import { buildGlyphTile } from '../kit/tiles.js'
import { praiseWords } from '../strings.js'
import { countedText, findNumberText, howManyText } from '../words/countWords.js'

const POINTS_PER_LEVEL = 4
const NEWEST_NUMBER_CHANCE = 0.7
const COUNT_TILE_COUNT = 3
const NAMING_SECONDS = 1.2
const FIND_TILE_COUNT = 4

const LANDSCAPE_OBJECT_COLUMNS = 5
const PORTRAIT_OBJECT_COLUMNS = 3
const OBJECT_FILL = 0.72
const HOP_HEIGHT = 0.25
const TILE_MODEL_SIZE = 1.4
const TILE_GAP = 0.3
const TILE_HIT_RADIUS = 0.8
const VIEW_DIRECTION = new THREE.Vector3(0, 0.66, 1)
const ROOM = {
  wallColors: ['#fdf1d6', '#cfe9e2'],
  accentColor: '#7cc7ba',
  rug: { color: '#a9d8cf', width: 15, depth: 14 },
  walls: {
    back: [
      { id: 'window', height: 4.4, x: 0, lift: 3 },
      { picture: './ui/covers/numbers.webp', width: 4.2, x: -6.4, lift: 5.4 },
      { picture: './ui/covers/maze.webp', width: 4.2, x: 6.4, lift: 5.4 },
      { flags: { fromX: -13.5, toX: 13.5 }, lift: 9.2 },
      { id: 'abacus', height: 3, x: -10.6, z: 2, turnDegrees: 15 },
      { id: 'bookshelf', height: 3.2, x: 10.6, z: 0.9 },
      { id: 'plant', height: 2.5, x: 13.6, z: 1.3 },
      { id: 'plant', height: 2.3, x: -13.6, z: 1.3 },
    ],
    left: [
      { id: 'door', height: 7.4, x: 7 },
      { picture: './ui/covers/feed.webp', width: 4.2, x: -2, lift: 5.6 },
      { id: 'kidsTable', height: 1.8, x: -3.5, z: 3.2 },
    ],
    right: [
      { id: 'window', height: 4.4, x: -2, lift: 3 },
      { id: 'toyChest', height: 2.3, x: -8.5, z: 1.5 },
      { id: 'rockingHorse', height: 2.8, x: 5.5, z: 2.6 },
    ],
    front: [
      { id: 'window', height: 4.4, x: -7, lift: 3 },
      { id: 'window', height: 4.4, x: 7, lift: 3 },
      { picture: './ui/covers/train.webp', width: 4.6, x: 0, lift: 5.6 },
    ],
  },
  toys: [
    { id: 'teddy', height: 1.8, x: -10, z: 4.4, turnDegrees: 40 },
    { id: 'rocket', height: 2.4, x: 10.2, z: 3.4 },
    { id: 'toyCar', height: 1, x: -9.6, z: -3.6, turnDegrees: 60 },
  ],
  blocks: { x: 10.4, z: -5.4, colors: ['#f6c453', '#f29bb2', '#9db8f0', '#b9df8d'] },
}
const OBJECT_CELL = 1.9
const growingToys = [
  { id: 'plant', height: 2.2, x: 13.4, z: 7 },
  { id: 'hotAirBalloon', height: 2.4, x: -12.2, z: -9.4 },
  { id: 'toyCar', height: 1, x: 9.2, z: 9, turnDegrees: -70 },
  { id: 'easel', height: 3.4, x: -12.6, z: 8, turnDegrees: 60 },
  { id: 'teddy', height: 1.6, x: 12, z: -8.8, turnDegrees: -30 },
]
const FIRST_OBJECT_ROW_DEPTH = -1.5
const TILE_SIZE = 1.9
const FIRST_TILE_ROW_DEPTH = 3
const STANDING_REACH = 1.1
const STANDING_HEIGHT = 2.2
const PORTRAIT_TOP_BAND_PIXELS = 165
const LANDSCAPE_TOP_BAND_PIXELS = 100
const VIEW_BOTTOM_SHARE = 0.03
const VIEW_SIDE_SHARE = 0.03
const OBJECT_SHADE = { width: 0.85, depth: 0.9 }
const TILE_SHADE = { width: 2.1, depth: 2.2 }

const COUNT_STEP_SECONDS = 0.95
const PRAISE_SECONDS = 1.6

const levels = [
  { highestNumber: 2, newestNumbers: [1, 2] },
  { highestNumber: 3, newestNumbers: [3] },
  { highestNumber: 4, newestNumbers: [4] },
  { highestNumber: 5, newestNumbers: [5] },
  { highestNumber: 7, newestNumbers: [6, 7] },
  { highestNumber: 10, newestNumbers: [8, 9, 10] },
]

const tileColors = [brightColors.red, brightColors.blue, brightColors.green, brightColors.orange, brightColors.pink]

const countableBuilders = {
  apple: () => buildCountable('apple'),
  balloon: (color) => buildCountable('balloon', color),
  star: () => buildCountable('star'),
  ball: (color) => buildCountable('whiteBall', color),
  duck: buildDuck,
  heart: () => buildCountable('heart'),
}

const countableIds = Object.keys(countableBuilders)

export function startNumbers(stage) {
  const progress = createProgress({ highestLevel: levels.length, pointsPerLevel: POINTS_PER_LEVEL })
  const helper = createHelper(stage)
  let roundsPlayed = 0
  let previousNumber = null
  let previousCountableId = null
  let countedObjects = []
  let numberTiles = []

  paintSky(stage, { isIndoors: true })
  prepareGrowth(stage, stage.root, growingToys)
  stage.root.add(buildRoom(stage, ROOM))
  stage.onResize(layoutRound)
  layoutRound()
  playRound()

  function layoutRound() {
    const portrait = stage.isPortrait()
    const objectColumns = portrait ? PORTRAIT_OBJECT_COLUMNS : LANDSCAPE_OBJECT_COLUMNS
    const tileColumns = portrait && numberTiles.length > COUNT_TILE_COUNT ? 2 : Math.max(numberTiles.length, 1)
    const objectPlaces = placeOnFloor(countedObjects, {
      columns: objectColumns,
      pitch: OBJECT_CELL,
      firstRowDepth: FIRST_OBJECT_ROW_DEPTH,
      rowStep: -OBJECT_CELL,
      scale: OBJECT_CELL,
      lift: (OBJECT_FILL / 2) * OBJECT_CELL,
    })
    const tilePlaces = placeOnFloor(numberTiles, {
      columns: tileColumns,
      pitch: TILE_SIZE + TILE_GAP,
      firstRowDepth: FIRST_TILE_ROW_DEPTH,
      rowStep: TILE_SIZE + TILE_GAP,
      scale: TILE_SIZE / TILE_MODEL_SIZE,
      lift: TILE_SIZE / 2,
    })
    const ends = [...objectPlaces, ...tilePlaces].flatMap((place) =>
      boxCorners(
        [place.x - STANDING_REACH, 0, place.z - STANDING_REACH],
        [place.x + STANDING_REACH, STANDING_HEIGHT, place.z + STANDING_REACH],
      ),
    )
    const topBandPixels = portrait ? PORTRAIT_TOP_BAND_PIXELS : LANDSCAPE_TOP_BAND_PIXELS
    stage.frameAround(ends, VIEW_DIRECTION, {
      top: topBandPixels / Math.max(stage.canvas.clientHeight, 1),
      bottom: VIEW_BOTTOM_SHARE,
      side: VIEW_SIDE_SHARE,
    })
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
    countedObjects = Array.from({ length: objectCount }, () => addActor(standOnFloor(buildCountable(color))))
  }

  function addNumberTiles(tileNumbers, handleTileTap) {
    const colors = shuffled(tileColors)
    numberTiles = tileNumbers.map((number, index) => {
      const tile = shadeUnder(buildGlyphTile(String(number), colors[index]), TILE_SHADE.width, TILE_SHADE.depth)
      tile.userData.shade.position.y -= TILE_MODEL_SIZE / 2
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
    helper.ask({ repeat: askQuestion, showHint: hopCorrectTile })

    function hopCorrectTile() {
      const correctTile = numberTiles.find(({ actor }) => actor.userData.number === correctNumber)
      if (correctTile) hop(stage, correctTile.actor, { height: 0.3, duration: 0.4 })
    }

    async function nameThenAskAgain(number) {
      nameNumberWithoutWaiting(number)
      await stage.wait(NAMING_SECONDS)
      if (!answered) askQuestion()
    }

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
        helper.miss()
        playSound('nudge')
        wobble(stage, tile)
        nameThenAskAgain(tile.userData.number)
        return
      }
      answered = true
      helper.done()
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
    showCaption({ picture: objectPictureAddress('star'), text: praiseWords[praiseIndex] })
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

function placeOnFloor(items, { columns, pitch, firstRowDepth, rowStep, scale, lift }) {
  return items.map(({ holder }, index) => {
    const row = Math.floor(index / columns)
    const rowLength = Math.min(columns, items.length - row * columns)
    const column = index - row * columns
    holder.position.set((column - (rowLength - 1) / 2) * pitch, RUG_TOP + lift, firstRowDepth + row * rowStep)
    holder.scale.setScalar(scale)
    return holder.position
  })
}

function standOnFloor(model) {
  const actor = fitIntoUnitCell(model)
  if (model.userData.shade) return actor
  shadeUnder(actor, OBJECT_SHADE.width, OBJECT_SHADE.depth)
  actor.userData.shade.position.y -= OBJECT_FILL / 2
  return actor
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

function buildCountable(objectId, color) {
  return buildObject(objectId, { span: 1, anchor: 'center', color })
}

function buildDuck() {
  const duck = buildAnimal('duck')
  duck.rotation.y = 0.5
  return duck
}
