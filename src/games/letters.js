import * as THREE from 'three'
import { buildAnimal } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { hop, scaleTo, wobble, easeInQuad } from '../kit/motions.js'
import { grassColor } from '../kit/palette.js'
import { part, sphere, box, cone, cylinder, pickRandom, shuffled } from '../kit/parts.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { buildCloud, paintSky } from '../kit/scenery.js'
import { createShapeGeometry } from '../kit/shapes.js'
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
const TURNTABLE_SWAY_ANGLE = 0.4
const SAMPLE_TILE_COLOR = '#ffffff'
const SAMPLE_GLYPH_COLOR = '#33415c'
const SAMPLE_TILE_SCALE = 1.15
const SAMPLE_TILE_HEIGHT = 0.95
const BACKDROP_DEPTH = -4
const MEADOW_HEIGHT = 200
const MEADOW_DROP_BELOW_FIGURE = MEADOW_HEIGHT / 2 - 0.7
const DARK = '#2b2b2b'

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
  ball: buildBall,
  fish: buildFish,
  star: () => buildFlatShape('star', '#fdd835'),
  heart: () => buildFlatShape('heart', '#e53935'),
  moon: () => buildFlatShape('moon', '#ffe45c'),
  banana: buildBanana,
  carrot: buildCarrot,
  egg: buildEgg,
  iceCream: buildIceCream,
  clock: buildClock,
  butterfly: buildButterfly,
}

export function startLetters(stage) {
  const pedestal = new THREE.Group()
  const board = new THREE.Group()
  const turntable = new THREE.Group()
  const meadow = part(box(400, MEADOW_HEIGHT, 0.1), grassColor)
  const clouds = [buildCloud(), buildCloud()]
  const progress = createProgress({ highestLevel: levels.length, pointsPerLevel: POINTS_PER_LEVEL })
  let waitingFigures = []
  let lastFigure = null
  let recentKinds = []
  let tiles = []

  paintSky(stage)
  pedestal.add(part(cylinder(1.25, 0.14), '#fff3c4', { position: [0, -0.07, 0] }), turntable)
  stage.root.add(meadow, pedestal, board, ...clouds)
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
    meadow.position.set(0, layout.figureBaseHeight - MEADOW_DROP_BELOW_FIGURE, BACKDROP_DEPTH)
    clouds[0].position.set(-stage.visibleSize.width * 0.36, stage.visibleSize.height * 0.2, BACKDROP_DEPTH)
    clouds[1].position.set(stage.visibleSize.width * 0.38, stage.visibleSize.height * 0.3, BACKDROP_DEPTH)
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
        showCaption({ icon: figure.emoji, text: firstLetterQuestionText(figure) })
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
      showCaption({ icon: figure.emoji, text: letterPraiseText(figure) })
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

function buildSampleTile(letter) {
  const sample = new THREE.Group()
  const tile = buildGlyphTile(letter, SAMPLE_TILE_COLOR, SAMPLE_GLYPH_COLOR)
  tile.position.y = SAMPLE_TILE_HEIGHT
  tile.scale.setScalar(SAMPLE_TILE_SCALE)
  sample.add(tile)
  return sample
}

function buildFlatShape(shapeId, color) {
  const figure = new THREE.Group()
  figure.add(part(createShapeGeometry(shapeId, 0.35), color, { position: [0, 1, 0], scale: [1.7, 1.7, 1] }))
  return figure
}

function buildBall() {
  const ball = new THREE.Group()
  const radius = 0.8
  const patchDirections = [
    [0, 0, 1],
    [0.9, 0.3, 0.3],
    [-0.9, 0.3, 0.3],
    [0.3, 0.9, 0.3],
    [-0.3, -0.9, 0.3],
    [0.5, -0.5, -0.7],
    [-0.5, 0.5, -0.7],
    [0, 0, -1],
  ]
  ball.add(part(sphere(radius), '#ffffff', { position: [0, radius, 0] }))
  for (const direction of patchDirections) {
    const onSurface = new THREE.Vector3(...direction).normalize().multiplyScalar(radius * 0.86)
    ball.add(part(sphere(0.27), DARK, { position: [onSurface.x, radius + onSurface.y, onSurface.z] }))
  }
  return ball
}

function buildFish() {
  const fish = new THREE.Group()
  const bodyColor = '#fb8c00'
  const finColor = '#f4511e'
  fish.add(part(sphere(0.7), bodyColor, { position: [0.15, 0.9, 0], scale: [1.35, 0.85, 0.5] }))
  fish.add(part(cone(0.5, 0.7, 4), finColor, { position: [-1.0, 0.9, 0], rotation: [0, 0, -Math.PI / 2], scale: [1, 1, 0.3] }))
  fish.add(part(cone(0.3, 0.45, 4), finColor, { position: [0.1, 1.55, 0], scale: [1, 1, 0.3] }))
  for (const side of [-1, 1]) {
    fish.add(part(sphere(0.12), '#ffffff', { position: [0.65, 1.05, side * 0.27] }))
    fish.add(part(sphere(0.06), DARK, { position: [0.69, 1.05, side * 0.36] }))
  }
  return fish
}

function buildBanana() {
  const banana = new THREE.Group()
  banana.add(
    part(new THREE.TorusGeometry(0.75, 0.2, 12, 24, Math.PI * 0.85), '#fdd835', {
      position: [0, 1.0, 0],
      rotation: [0, 0, Math.PI * 1.08],
    }),
  )
  banana.add(part(sphere(0.12), '#6b3f1d', { position: [-0.73, 0.83, 0] }))
  return banana
}

function buildCarrot() {
  const carrot = new THREE.Group()
  carrot.add(part(cone(0.4, 1.5), '#fb8c00', { position: [0, 0.75, 0], rotation: [Math.PI, 0, 0] }))
  for (const lean of [-0.4, 0, 0.4]) {
    carrot.add(part(cone(0.11, 0.6), '#43a047', { position: [lean * 0.4, 1.72, 0], rotation: [0, 0, -lean] }))
  }
  return carrot
}

function buildEgg() {
  const egg = new THREE.Group()
  egg.add(part(sphere(0.7), '#fff1d6', { position: [0, 0.9, 0], scale: [0.85, 1.2, 0.85] }))
  egg.add(part(sphere(0.6), '#fff8ea', { position: [0, 0.68, 0], scale: [1.02, 0.9, 1.02] }))
  return egg
}

function buildIceCream() {
  const iceCream = new THREE.Group()
  iceCream.add(part(cone(0.45, 1), '#d9a25b', { position: [0, 0.5, 0], rotation: [Math.PI, 0, 0] }))
  iceCream.add(part(sphere(0.48), '#ec5fa4', { position: [0, 1.15, 0] }))
  iceCream.add(part(sphere(0.36), '#fff8ea', { position: [0, 1.62, 0] }))
  iceCream.add(part(sphere(0.1), '#e53935', { position: [0, 1.98, 0] }))
  return iceCream
}

function buildClock() {
  const clock = new THREE.Group()
  const faceUp = [Math.PI / 2, 0, 0]
  clock.add(part(cylinder(0.9, 0.3), '#e53935', { position: [0, 1, 0], rotation: faceUp }))
  clock.add(part(cylinder(0.74, 0.34), '#ffffff', { position: [0, 1, 0], rotation: faceUp }))
  for (let hour = 0; hour < 12; hour += 3) {
    const angle = (hour / 12) * Math.PI * 2
    clock.add(part(sphere(0.07), DARK, { position: [Math.sin(angle) * 0.6, 1 + Math.cos(angle) * 0.6, 0.17] }))
  }
  clock.add(part(box(0.09, 0.5, 0.05), DARK, { position: [0, 1.23, 0.19] }))
  clock.add(part(box(0.38, 0.09, 0.05), DARK, { position: [0.17, 1, 0.19] }))
  clock.add(part(sphere(0.08), DARK, { position: [0, 1, 0.2] }))
  for (const side of [-1, 1]) {
    clock.add(part(sphere(0.2), '#fdd835', { position: [side * 0.6, 1.85, 0] }))
    clock.add(part(cylinder(0.07, 0.3), DARK, { position: [side * 0.5, 0.12, 0], rotation: [0, 0, side * 0.5] }))
  }
  return clock
}

function buildButterfly() {
  const butterfly = new THREE.Group()
  butterfly.add(part(new THREE.CapsuleGeometry(0.11, 0.9, 6, 12), DARK, { position: [0, 1, 0] }))
  butterfly.add(part(sphere(0.16), DARK, { position: [0, 1.65, 0] }))
  for (const side of [-1, 1]) {
    butterfly.add(part(sphere(0.6), '#8e5bd0', { position: [side * 0.62, 1.3, 0], scale: [1, 0.85, 0.12] }))
    butterfly.add(part(sphere(0.42), '#ec5fa4', { position: [side * 0.5, 0.6, 0], scale: [1, 0.9, 0.12] }))
    butterfly.add(part(sphere(0.2), '#fdd835', { position: [side * 0.65, 1.32, 0.06], scale: [1, 1, 0.15] }))
    butterfly.add(part(cylinder(0.025, 0.4), DARK, { position: [side * 0.12, 1.92, 0], rotation: [0, 0, -side * 0.4] }))
  }
  return butterfly
}
