import * as THREE from 'three'
import { animalIds, animalPictureAddress, buildAnimal } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { hop, scaleTo, wobble, easeInQuad } from '../kit/motions.js'
import { buildObject, objectPictureAddress } from '../kit/objects.js'
import { part, cylinder, pickRandom, shuffled } from '../kit/parts.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { paintBackdrop, paintSky } from '../kit/scenery.js'
import { createShadeMaker } from '../kit/shade.js'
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
const LONGEST_RUN_OF_ONE_KIND = 2

const POINTS_PER_LEVEL = 5
const EASY_TILE_COUNT = 3
const HARD_TILE_COUNT = 4
const TILE_SPACING = 1.75
const TILE_HIT_RADIUS = 0.85
const PRAISE_SECONDS = 1.8
const HIDDEN_SCALE = 0.001
const SHOWPIECE_HIT_AREA = { radius: 1.1, height: 0.9 }
const TURNTABLE_SWAY_SPEED = 1.3
const TURNTABLE_SWAY_ANGLE = 0.62
const SAMPLE_TILE_COLOR = '#ffffff'
const SAMPLE_GLYPH_COLOR = '#33415c'
const SAMPLE_TILE_SCALE = 1.15
const SAMPLE_TILE_HEIGHT = 0.95
const ROOM_ZOOM = { wide: 1.15, tall: 1.2 }
const ROOM_SHADE = { color: '#4a2a32', strength: 0.42 }
const PEDESTAL_THICKNESS = 0.14
const PEDESTAL_SHADE = { width: 3.8, depth: 3.6 }
const TILE_SHADE = { width: 2.1, depth: 2.2, drop: 0.7 }

const tileColors = ['#e53935', '#1e88e5', '#43a047', '#fb8c00', '#ec5fa4', '#8e5bd0']

const landscapeLayout = {
  view: { width: 12, height: 8.6 },
  figureBaseHeight: 0.3,
  figureScale: 1.12,
  boardHeight: -2.5,
  boardScale: { [EASY_TILE_COUNT]: 1.45, [HARD_TILE_COUNT]: 1.45 },
  longestTileRow: HARD_TILE_COUNT,
}

const portraitLayout = {
  view: { width: 6.6, height: 11 },
  figureBaseHeight: 0.9,
  figureScale: 1.45,
  boardHeight: -3,
  boardScale: { [EASY_TILE_COUNT]: 1.2, [HARD_TILE_COUNT]: 1.5 },
  longestTileRow: 3,
}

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
  let waitingFigures = []
  let lastFigure = null
  let recentKinds = []
  let tiles = []

  paintSky(stage)
  paintBackdrop(stage, 'room', ROOM_ZOOM)
  pedestal.add(
    buildShade(PEDESTAL_SHADE.width, PEDESTAL_SHADE.depth, 0, -PEDESTAL_THICKNESS, 0),
    part(cylinder(1.25, PEDESTAL_THICKNESS), '#fff3c4', { position: [0, -PEDESTAL_THICKNESS / 2, 0] }),
    turntable,
  )
  stage.root.add(pedestal, board)
  arrangeScene()
  stage.onResize(arrangeScene)
  stage.onFrame((_, elapsedSeconds) => {
    turntable.rotation.y = Math.sin(elapsedSeconds * TURNTABLE_SWAY_SPEED) * TURNTABLE_SWAY_ANGLE
  })
  playRound()

  function arrangeScene() {
    const layout = stage.isPortrait() ? portraitLayout : landscapeLayout
    stage.fitView({
      target: new THREE.Vector3(0, 0, 0),
      direction: new THREE.Vector3(0, 0.16, 1),
      ...layout.view,
    })
    pedestal.position.y = layout.figureBaseHeight
    pedestal.scale.setScalar(layout.figureScale)
    board.position.y = layout.boardHeight
    arrangeTiles(layout)
  }

  function arrangeTiles(layout) {
    if (tiles.length === 0) return
    board.scale.setScalar(layout.boardScale[tiles.length])
    const positions = tileGridPositions(tiles.length, layout.longestTileRow)
    tiles.forEach((tile, index) => {
      tile.position.copy(positions[index])
      delete tile.userData.restingHeight
    })
  }

  function chooseQuestionKind() {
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

    function handleTileTap(tile) {
      if (solved) return
      if (tile.userData.glyph !== figure.letter) {
        progress.penalize()
        playSound('nudge')
        wobble(stage, tile)
        return
      }
      solved = true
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
      ((rowCount - 1) / 2 - row) * TILE_SPACING,
      0,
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
