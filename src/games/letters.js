import * as THREE from 'three'
import { animalIds, animalPictureAddress, buildAnimal } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { createHelper } from '../kit/hints.js'
import { hop, scaleTo, wobble, easeInQuad } from '../kit/motions.js'
import { buildObject, objectPictureAddress } from '../kit/objects.js'
import { part, cylinder, pickRandom, shuffled } from '../kit/parts.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { prepareGrowth } from '../kit/props.js'
import { buildRoom, RUG_TOP } from '../kit/rooms.js'
import { paintSky } from '../kit/scenery.js'
import { createShadeMaker } from '../kit/shade.js'
import { boxCorners } from '../kit/stage.js'
import { burstStars } from '../kit/stars.js'
import { buildGlyphTile } from '../kit/tiles.js'
import {
  extraWrongLetters,
  findLetterText,
  findLetterVoiceKey,
  firstLetterQuestionText,
  firstLetterVoiceKey,
  letterFigures,
  letterPraiseText,
  letterPraiseVoiceKey,
  lookAlikeLetterGroups,
} from '../words/letterWords.js'

const levels = [
  { tileCount: 3, showsLookAlikes: false },
  { tileCount: 4, showsLookAlikes: false },
  { tileCount: 4, showsLookAlikes: true },
]

const FIRST_LETTER_OF_FIGURE = 'firstLetterOfFigure'
const FIND_THE_LETTER = 'findTheLetter'
const questionKinds = [FIRST_LETTER_OF_FIGURE, FIND_THE_LETTER]
const MATCHING_ONLY_LEVELS = 2
const ASK_AGAIN_SECONDS = 0.7
const LONGEST_RUN_OF_ONE_KIND = 2

const POINTS_PER_LEVEL = 5
const TILE_SPACING = 1.75
const TILE_HIT_RADIUS = 0.85
const PRAISE_SECONDS = 1.8
const HIDDEN_SCALE = 0.001
const SHOWPIECE_HIT_AREA = { radius: 1.1, height: 0.9 }
const TURNTABLE_SWAY_SPEED = 1.3
const TURNTABLE_SWAY_ANGLE = 0.62
const TURNTABLE_SPIN_SPEED = 0.9
const SAMPLE_TILE_COLOR = '#ffffff'
const SAMPLE_GLYPH_COLOR = '#33415c'
const SAMPLE_TILE_SCALE = 1.15
const SAMPLE_TILE_HEIGHT = 0.95
const ROOM = {
  wallColors: ['#f8ccd5', '#cfe4ef'],
  accentColor: '#f29bb2',
  rug: { color: '#f2b7c5', radius: 7 },
  walls: {
    back: [
      { id: 'window', height: 4.4, x: -5.6, lift: 3 },
      { id: 'window', height: 4.4, x: 5.6, lift: 3 },
      { picture: './ui/covers/letters.webp', width: 4.4, x: 0, lift: 5.4 },
      { flags: { fromX: -13.5, toX: 13.5 }, lift: 9.2 },
      { id: 'bookshelf', height: 3.2, x: 10.6, z: 0.9 },
      { id: 'plant', height: 2.5, x: 13.6, z: 1.3 },
      { id: 'toyChest', height: 2.3, x: -12.6, z: 1.5, turnDegrees: 15 },
      { id: 'easel', height: 3.7, x: -9, z: 3.3, turnDegrees: 25 },
    ],
    left: [
      { id: 'door', height: 7.4, x: 7 },
      { picture: './ui/covers/farm.webp', width: 4.2, x: -2, lift: 5.6 },
      { id: 'rockingHorse', height: 2.8, x: -2.5, z: 2.4, turnDegrees: 180 },
    ],
    right: [
      { id: 'window', height: 4.4, x: -2, lift: 3 },
      { picture: './ui/covers/train.webp', width: 4.2, x: 7, lift: 5.6 },
      { id: 'kidsTable', height: 1.8, x: 4.5, z: 3.2 },
      { id: 'plant', height: 2.3, x: -12.8, z: 1.3 },
    ],
    front: [
      { id: 'window', height: 4.4, x: -7, lift: 3 },
      { id: 'window', height: 4.4, x: 7, lift: 3 },
      { picture: './ui/covers/balloons.webp', width: 4.6, x: 0, lift: 5.6 },
    ],
  },
  toys: [
    { id: 'teddy', height: 1.8, x: -9.4, z: 1.2, turnDegrees: 35 },
    { id: 'rocket', height: 2.4, x: 9.6, z: -0.6 },
    { id: 'toyCar', height: 1, x: 9, z: 5.6, turnDegrees: -50 },
  ],
  blocks: { x: -9.6, z: -5.8, colors: ['#f6c453', '#8fd0c8', '#f29bb2', '#9db8f0'] },
}
const ROOM_SHADE = { color: '#4a2a32', strength: 0.42 }
const growingToys = [
  { id: 'plant', height: 2.2, x: -13.4, z: 6.5 },
  { id: 'toyCar', height: 1, x: -8.4, z: 8.4, turnDegrees: 70 },
  { id: 'abacus', height: 2, x: 12.6, z: 7.2, turnDegrees: -50 },
  { id: 'hotAirBalloon', height: 2.4, x: -12, z: -9.6 },
  { id: 'teddy', height: 1.6, x: 11.6, z: 9.6, turnDegrees: -40 },
]
const PEDESTAL_THICKNESS = 0.14
const PEDESTAL_DEPTH = -1.7
const PEDESTAL_SCALE = 1.15
const PEDESTAL_SHADE = { width: 3.4, depth: 3.2 }
const FIGURE_ROOM = { halfWidth: 1.7, halfDepth: 1.5, height: 3.6 }
const TILE_SHADE = { width: 1.9, depth: 1.9, drop: 0.7 }
const TILE_SCALE = 1.25
const TILE_HALF_SIZE = 0.7
const FIRST_TILE_ROW_DEPTH = 2.3
const TILE_REACH = 1
const LONGEST_WIDE_ROW = 4
const LONGEST_TALL_ROW = 3
const VIEW_DIRECTION = new THREE.Vector3(0, 0.42, 1)
const PORTRAIT_TOP_BAND_PIXELS = 165
const LANDSCAPE_TOP_BAND_PIXELS = 100
const VIEW_BOTTOM_SHARE = 0.03
const VIEW_SIDE_SHARE = 0.03

const tileColors = ['#e53935', '#1e88e5', '#43a047', '#fb8c00', '#ec5fa4', '#8e5bd0']

const figureBuilders = {
  cow: () => buildAnimal('cow'),
  dog: () => buildAnimal('dog'),
  cat: () => buildAnimal('cat'),
  sheep: () => buildAnimal('sheep'),
  duck: () => buildAnimal('duck'),
  ball: () => buildObject('ball', { height: 1.6 }),
  fish: () => buildObject('fish', { span: 2 }),
  star: () => buildObject('star', { span: 1.8 }),
  heart: () => buildObject('heart', { span: 1.7 }),
  moon: () => buildObject('moon', { span: 1.8 }),
  banana: () => buildObject('banana', { span: 2 }),
  carrot: () => buildObject('carrot', { height: 1.9 }),
  egg: () => buildObject('egg', { height: 1.6 }),
  iceCream: () => buildObject('iceCream', { height: 2 }),
  clock: () => buildObject('clock', { height: 1.9 }),
  butterfly: () => buildObject('butterfly', { span: 2.1 }),
}

export function startLetters(stage) {
  const pedestal = new THREE.Group()
  const board = new THREE.Group()
  const turntable = new THREE.Group()
  const buildShade = createShadeMaker(ROOM_SHADE)
  const progress = createProgress({ highestLevel: levels.length, pointsPerLevel: POINTS_PER_LEVEL })
  const helper = createHelper(stage)
  let waitingFigures = []
  let lastFigure = null
  let recentKinds = []
  let tiles = []

  paintSky(stage, { isIndoors: true })
  prepareGrowth(stage, stage.root, growingToys)
  pedestal.position.set(0, RUG_TOP + PEDESTAL_THICKNESS * PEDESTAL_SCALE, PEDESTAL_DEPTH)
  pedestal.scale.setScalar(PEDESTAL_SCALE)
  board.scale.setScalar(TILE_SCALE)
  board.position.y = RUG_TOP + TILE_HALF_SIZE * TILE_SCALE
  pedestal.add(
    buildShade(PEDESTAL_SHADE.width, PEDESTAL_SHADE.depth, 0, -PEDESTAL_THICKNESS, 0),
    part(cylinder(1.25, PEDESTAL_THICKNESS), '#fff3c4', { position: [0, -PEDESTAL_THICKNESS / 2, 0] }),
    turntable,
  )
  stage.root.add(buildRoom(stage, ROOM), pedestal, board)
  arrangeScene()
  stage.onResize(arrangeScene)
  stage.onFrame((_, elapsedSeconds) => {
    const showsSolidFigure = turntable.children.some((figure) => figure.userData.isSolid)
    turntable.rotation.y = showsSolidFigure
      ? elapsedSeconds * TURNTABLE_SPIN_SPEED
      : Math.sin(elapsedSeconds * TURNTABLE_SWAY_SPEED) * TURNTABLE_SWAY_ANGLE
  })
  playRound()

  function arrangeScene() {
    const portrait = stage.isPortrait()
    const positions = tileGridPositions(tiles.length, portrait ? LONGEST_TALL_ROW : LONGEST_WIDE_ROW)
    tiles.forEach((tile, index) => {
      tile.position.copy(positions[index])
      delete tile.userData.restingHeight
    })
    const tileEnds = positions.flatMap((position) =>
      boxCorners(
        [(position.x - TILE_REACH) * TILE_SCALE, 0, (position.z - TILE_REACH) * TILE_SCALE],
        [(position.x + TILE_REACH) * TILE_SCALE, TILE_HALF_SIZE * 2 * TILE_SCALE, (position.z + TILE_REACH) * TILE_SCALE],
      ),
    )
    const figureEnds = boxCorners(
      [-FIGURE_ROOM.halfWidth, 0, PEDESTAL_DEPTH - FIGURE_ROOM.halfDepth],
      [FIGURE_ROOM.halfWidth, FIGURE_ROOM.height, PEDESTAL_DEPTH + FIGURE_ROOM.halfDepth],
    )
    const topBandPixels = portrait ? PORTRAIT_TOP_BAND_PIXELS : LANDSCAPE_TOP_BAND_PIXELS
    stage.frameAround([...tileEnds, ...figureEnds], VIEW_DIRECTION, {
      top: topBandPixels / Math.max(stage.canvas.clientHeight, 1),
      bottom: VIEW_BOTTOM_SHARE,
      side: VIEW_SIDE_SHARE,
    })
  }

  function chooseQuestionKind() {
    if (progress.level <= MATCHING_ONLY_LEVELS) return FIND_THE_LETTER
    const runIsTooLong =
      recentKinds.length === LONGEST_RUN_OF_ONE_KIND && new Set(recentKinds).size === 1
    const kind = runIsTooLong
      ? questionKinds.find((candidate) => candidate !== recentKinds[0])
      : pickRandom(questionKinds)
    recentKinds = [...recentKinds, kind].slice(-LONGEST_RUN_OF_ONE_KIND)
    return kind
  }

  function takeNextFigure() {
    if (waitingFigures.length === 0) {
      waitingFigures = shuffled(letterFigures.filter((candidate) => candidate !== lastFigure))
    }
    lastFigure = waitingFigures.shift()
    return lastFigure
  }

  async function playRound() {
    const kind = chooseQuestionKind()
    const figure = takeNextFigure()
    const level = levels[progress.level - 1]
    const tileCount = level.tileCount
    const colors = shuffled(tileColors)
    let showpiece = kind === FIRST_LETTER_OF_FIGURE ? buildFigure(figure) : buildSampleTile(figure.letter)
    let solved = false

    tiles = chooseTileLetters(figure.letter, tileCount, level.showsLookAlikes).map((letter, index) => {
      const tile = buildGlyphTile(letter, colors[index])
      tile.add(buildShade(TILE_SHADE.width, TILE_SHADE.depth, 0, -TILE_SHADE.drop, 0))
      tile.scale.setScalar(HIDDEN_SCALE)
      board.add(tile)
      stage.makeTappable(tile, handleTileTap, { radius: TILE_HIT_RADIUS })
      return tile
    })
    arrangeScene()
    askQuestion()
    helper.ask({ repeat: askQuestion, showHint: hopCorrectTile })
    stage.makeTappable(showpiece, repeatQuestion, SHOWPIECE_HIT_AREA)
    presentShowpiece()
    tiles.forEach((tile) => scaleTo(stage, tile, 1))

    function presentShowpiece() {
      showpiece.scale.setScalar(HIDDEN_SCALE)
      turntable.add(showpiece)
      return scaleTo(stage, showpiece, 1)
    }

    function askQuestion() {
      if (kind === FIRST_LETTER_OF_FIGURE) {
        showCaption({ picture: figurePictureAddress(figure), text: firstLetterQuestionText(figure) })
        say(firstLetterVoiceKey(figure))
        return
      }
      showCaption({ icon: figure.letter, iconColor: SAMPLE_GLYPH_COLOR, text: findLetterText(figure.letter) })
      say(findLetterVoiceKey(figure.letter))
    }

    function repeatQuestion() {
      if (solved) return
      playSound('boing')
      hop(stage, showpiece, { height: 0.3, duration: 0.35 })
      askQuestion()
    }

    function hopCorrectTile() {
      const correctTile = tiles.find((tile) => tile.userData.glyph === figure.letter)
      if (correctTile) hop(stage, correctTile, { height: 0.45, duration: 0.4 })
    }

    async function askAgainSoon() {
      await stage.wait(ASK_AGAIN_SECONDS)
      if (!solved) askQuestion()
    }

    function handleTileTap(tile) {
      if (solved) return
      if (tile.userData.glyph !== figure.letter) {
        helper.miss()
        playSound('nudge')
        wobble(stage, tile)
        askAgainSoon()
        return
      }
      solved = true
      helper.done()
      progress.reward()
      celebrate(tile)
    }

    async function celebrate(correctTile) {
      tiles.forEach((tile) => stage.removeTappable(tile))
      playSound('chime')
      say(letterPraiseVoiceKey(figure))
      showCaption({ picture: figurePictureAddress(figure), text: letterPraiseText(figure) })
      burstStars(stage, correctTile.getWorldPosition(new THREE.Vector3()))
      hop(stage, correctTile, { height: 0.5 })
      tiles.filter((tile) => tile !== correctTile).forEach(shrinkAway)
      if (kind === FIND_THE_LETTER) revealFigure()
      await stage.wait(PRAISE_SECONDS)
      await Promise.all([shrinkAway(correctTile), shrinkAway(showpiece)])
      tiles = []
      const newLevel = progress.takeLevelUp()
      if (newLevel) await announceLevel(stage, newLevel, new THREE.Vector3(0, 1.5, 0))
      playRound()
    }

    function revealFigure() {
      const sampleTile = showpiece
      showpiece = buildFigure(figure)
      shrinkAway(sampleTile)
      presentShowpiece()
    }
  }

  async function shrinkAway(object) {
    stage.removeTappable(object)
    await scaleTo(stage, object, 0, { duration: 0.3, ease: easeInQuad })
    stage.discard(object)
  }
}

function chooseTileLetters(correctLetter, tileCount, showsLookAlikes) {
  const lookAlikes = lookAlikeLetterGroups.filter((group) => group.includes(correctLetter)).join('')
  const knownLetters = new Set([...letterFigures.map((figure) => figure.letter), ...extraWrongLetters])
  const otherLetters = [...knownLetters].filter((letter) => letter !== correctLetter)
  const similarLetters = shuffled(otherLetters.filter((letter) => lookAlikes.includes(letter)))
  const differentLetters = shuffled(otherLetters.filter((letter) => !lookAlikes.includes(letter)))
  const wrongLetters = showsLookAlikes ? [...similarLetters.slice(0, 1), ...differentLetters] : differentLetters
  return shuffled([correctLetter, ...wrongLetters.slice(0, tileCount - 1)])
}

function tileGridPositions(tileCount, longestRow) {
  const rowCount = Math.ceil(tileCount / longestRow)
  const rowLength = Math.ceil(tileCount / rowCount)
  return Array.from({ length: tileCount }, (_, index) => {
    const row = Math.floor(index / rowLength)
    const column = index % rowLength
    return new THREE.Vector3(
      (column - (rowLength - 1) / 2) * TILE_SPACING,
      0,
      FIRST_TILE_ROW_DEPTH / TILE_SCALE + row * TILE_SPACING,
    )
  })
}

function buildFigure(figure) {
  return figureBuilders[figure.id]()
}

function figurePictureAddress(figure) {
  return animalIds.includes(figure.id) ? animalPictureAddress(figure.id) : objectPictureAddress(figure.id)
}

function buildSampleTile(letter) {
  const sample = new THREE.Group()
  const tile = buildGlyphTile(letter, SAMPLE_TILE_COLOR, SAMPLE_GLYPH_COLOR)
  tile.position.y = SAMPLE_TILE_HEIGHT
  tile.scale.setScalar(SAMPLE_TILE_SCALE)
  sample.add(tile)
  return sample
}
