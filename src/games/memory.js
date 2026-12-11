import * as THREE from 'three'
import { animalIds, animalPictureAddress } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { hop, scaleTo, wobble, easeInQuad, easeOutCubic } from '../kit/motions.js'
import { objectPictureAddress } from '../kit/objects.js'
import { brightColors } from '../kit/palette.js'
import { part, pickRandomExcept, shuffled } from '../kit/parts.js'
import { createPictureTexture, loadPicture } from '../kit/pictures.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { paintBackdrop, paintSky } from '../kit/scenery.js'
import { createShadeMaker } from '../kit/shade.js'
import { createShapeGeometry } from '../kit/shapes.js'
import { burstStars } from '../kit/stars.js'
import { highestGameLevel, praiseWords } from '../strings.js'
import {
  cardCaption,
  cardVoiceKey,
  memoryLookIcon,
  memoryLookText,
  memoryLookVoiceKey,
  memoryStartIcon,
  memoryStartText,
  memoryStartVoiceKey,
  pairCaption,
} from '../words/memoryWords.js'

const POINTS_PER_LEVEL = 6

const LANDSCAPE_VIEW = { width: 10, height: 7.6 }
const PORTRAIT_VIEW = { width: 6.6, height: 9 }
const LANDSCAPE_TOP_RESERVE = 0.14
const PORTRAIT_TOP_RESERVE = 0.19
const EDGE_MARGIN = 0.2
const VIEW_DIRECTION = new THREE.Vector3(0, -0.7, 1)
const VIEW_BOTTOM_SHARE = 0.03
const VIEW_SIDE_SHARE = 0.02
const HOP_ROOM = 0.3
const RUG_SHADE = { color: '#3d1512', strength: 0.55, lying: false }
const CARD_SHADE_SPREAD = 0.32
const CARD_SHADE_SHIFT = { x: -0.05, y: -0.09 }

const CARD_WIDTH = 1.6
const CARD_HEIGHT = 1.7
const CARD_DEPTH = 0.12
const CARD_CORNER = 0.22
const CARD_GAP = 0.25
const LARGEST_CARD_SCALE = 1.45
const CARD_RIM = 0.07
const CARD_FACE_COLOR = '#fff8e1'
const CARD_STAR_COLOR = '#ffe45c'
const CARD_STAR_SIZE = 0.95
const FACE_DOWN_ANGLE = Math.PI

const PICTURE_MARGIN = 0.1
const PICTURE_WIDTH = CARD_WIDTH - PICTURE_MARGIN * 2
const PICTURE_HEIGHT = CARD_HEIGHT - PICTURE_MARGIN * 2

const DEAL_STEP_SECONDS = 0.07
const FLIP_SECONDS = 0.35
const WRONG_PAIR_SECONDS = 0.7
const PAIR_SECONDS = 1.5
const PRAISE_SECONDS = 1.6
const STARS_DEPTH = 1

const levels = [
  { pairCount: 2, lookSeconds: 2.5 },
  { pairCount: 3, lookSeconds: 2.5 },
  { pairCount: 4, lookSeconds: 2 },
  { pairCount: 5, lookSeconds: 0 },
  { pairCount: 6, lookSeconds: 0 },
  { pairCount: 8, lookSeconds: 0 },
].slice(0, highestGameLevel)

const cardBackColors = [brightColors.blue, brightColors.green, brightColors.pink, '#a35fd0']

export function startMemory(stage) {
  const buildShade = createShadeMaker(RUG_SHADE)
  const progress = createProgress({ highestLevel: levels.length, pointsPerLevel: POINTS_PER_LEVEL })
  let cards = []
  let firstCard = null
  let pairsLeft = 0
  let tapsAreLocked = true
  let boardAnimalIds = []
  let backColor = null

  paintSky(stage)
  paintBackdrop(stage, 'rug')
  stage.onResize(layoutBoard)
  layoutBoard()
  dealBoard()

  function layoutBoard() {
    const portrait = stage.isPortrait()
    stage.fitView({
      target: new THREE.Vector3(0, 0, 0),
      direction: new THREE.Vector3(0, 0, 1),
      ...(portrait ? PORTRAIT_VIEW : LANDSCAPE_VIEW),
    })
    const { width, height } = stage.visibleSize
    const top = height / 2 - height * (portrait ? PORTRAIT_TOP_RESERVE : LANDSCAPE_TOP_RESERVE)
    const bottom = -height / 2 + EDGE_MARGIN
    const { columns, rows, scale } = chooseGrid(cards.length, width - EDGE_MARGIN * 2, top - bottom)

    cards.forEach(({ holder }, index) => {
      const row = Math.floor(index / columns)
      const column = index - row * columns
      holder.position.set(
        (column - (columns - 1) / 2) * (CARD_WIDTH + CARD_GAP) * scale,
        (top + bottom) / 2 + ((rows - 1) / 2 - row) * (CARD_HEIGHT + CARD_GAP) * scale,
        0,
      )
      holder.scale.setScalar(scale)
    })
    frameBoard({ columns, rows, scale, middle: (top + bottom) / 2 }, portrait ? PORTRAIT_TOP_RESERVE : LANDSCAPE_TOP_RESERVE)
  }

  function frameBoard({ columns, rows, scale, middle }, topShare) {
    const halfWidth = (columns * (CARD_WIDTH + CARD_GAP) * scale) / 2
    const halfHeight = (rows * (CARD_HEIGHT + CARD_GAP) * scale) / 2
    const corners = [-1, 1].flatMap((side) => [
      new THREE.Vector3(side * halfWidth, middle - halfHeight, 0),
      new THREE.Vector3(side * halfWidth, middle + halfHeight + HOP_ROOM, 0),
    ])
    stage.frameAround(corners, VIEW_DIRECTION, { top: topShare, bottom: VIEW_BOTTOM_SHARE, side: VIEW_SIDE_SHARE })
  }

  function chooseAnimalIds(pairCount) {
    const unseenIds = animalIds.filter((animalId) => !boardAnimalIds.includes(animalId))
    return [...shuffled(unseenIds), ...shuffled(boardAnimalIds)].slice(0, pairCount)
  }

  function addCard(animalId, faceUp) {
    const holder = new THREE.Group()
    const card = buildCard(animalId, backColor)
    const shade = buildShade(
      CARD_WIDTH + CARD_SHADE_SPREAD,
      CARD_HEIGHT + CARD_SHADE_SPREAD,
      CARD_SHADE_SHIFT.x,
      CARD_SHADE_SHIFT.y,
      -CARD_DEPTH,
    )
    card.scale.setScalar(0.001)
    shade.scale.setScalar(0.001)
    showSide(card, faceUp)
    holder.add(shade, card)
    stage.root.add(holder)
    stage.makeTappable(card, handleCardTap)
    return { holder, card, shade }
  }

  async function dealBoard() {
    const level = levels[progress.level - 1]
    const looksFirst = level.lookSeconds > 0
    boardAnimalIds = chooseAnimalIds(level.pairCount)
    backColor = pickRandomExcept(cardBackColors, backColor)
    firstCard = null
    pairsLeft = level.pairCount
    tapsAreLocked = true
    cards = shuffled([...boardAnimalIds, ...boardAnimalIds]).map((animalId) => addCard(animalId, looksFirst))
    layoutBoard()

    if (looksFirst) {
      showCaption({ icon: memoryLookIcon, text: memoryLookText })
      say(memoryLookVoiceKey)
    }
    await Promise.all(cards.map(({ card, shade }, index) => dealCard(card, shade, index)))
    if (looksFirst) {
      await stage.wait(level.lookSeconds)
      await Promise.all(cards.map(({ card }) => turnCard(card, false)))
    }
    showStartCaption()
    say(memoryStartVoiceKey)
    tapsAreLocked = false
  }

  async function dealCard(card, shade, index) {
    await stage.wait(index * DEAL_STEP_SECONDS)
    playSound('pop')
    scaleTo(stage, shade, 1)
    await scaleTo(stage, card, 1)
  }

  function showStartCaption() {
    showCaption({ icon: memoryStartIcon, text: memoryStartText })
  }

  function turnCard(card, faceUp) {
    const startAngle = card.rotation.y
    const endAngle = faceUp ? 0 : FACE_DOWN_ANGLE
    card.userData.faceUp = faceUp
    return stage.tween({
      duration: FLIP_SECONDS,
      ease: easeOutCubic,
      update: (turned) => {
        card.rotation.y = startAngle + (endAngle - startAngle) * turned
      },
    })
  }

  async function handleCardTap(card) {
    if (tapsAreLocked || card.userData.faceUp) return
    const { animalId } = card.userData
    playSound('boing')
    say(cardVoiceKey(animalId))
    showCaption({ picture: animalPictureAddress(animalId), text: cardCaption(animalId) })

    if (!firstCard) {
      firstCard = card
      turnCard(card, true)
      return
    }

    const pair = [firstCard, card]
    firstCard = null
    tapsAreLocked = true
    await turnCard(card, true)
    if (pair[0].userData.animalId === animalId) await celebratePair(pair)
    else await hidePair(pair)
    tapsAreLocked = false
  }

  async function celebratePair(pair) {
    const { animalId } = pair[0].userData
    pairsLeft -= 1
    progress.reward()
    playSound('chime')
    playSound(animalId)
    showCaption({ picture: animalPictureAddress(animalId), text: pairCaption(animalId) })
    pair.forEach((card) => {
      burstStars(stage, card.getWorldPosition(new THREE.Vector3()).setZ(STARS_DEPTH))
      hop(stage, card, { height: 0.25 })
    })
    if (pairsLeft > 0) return
    await stage.wait(PAIR_SECONDS)
    await finishBoard()
  }

  async function hidePair(pair) {
    playSound('nudge')
    await Promise.all(pair.map((card) => wobble(stage, card)))
    await stage.wait(WRONG_PAIR_SECONDS)
    await Promise.all(pair.map((card) => turnCard(card, false)))
    showStartCaption()
  }

  async function finishBoard() {
    const praiseIndex = Math.floor(Math.random() * praiseWords.length)
    showCaption({ picture: objectPictureAddress('star'), text: praiseWords[praiseIndex] })
    say(`praise-${praiseIndex}`)
    burstStars(stage, new THREE.Vector3(0, 0, STARS_DEPTH), 18)
    cards.forEach(({ card }) => hop(stage, card, { height: 0.25 }))
    await stage.wait(PRAISE_SECONDS)
    await Promise.all(
      cards.flatMap(({ card, shade }) => [card, shade].map((leaving) => scaleTo(stage, leaving, 0, { duration: 0.25, ease: easeInQuad }))),
    )
    cards.forEach(({ holder }) => stage.discard(holder))
    cards = []

    const newLevel = progress.takeLevelUp()
    if (newLevel) await announceLevel(stage, newLevel, new THREE.Vector3(0, 0, STARS_DEPTH))
    await dealBoard()
  }
}

function chooseGrid(cardCount, availableWidth, availableHeight) {
  let best = { columns: 1, rows: 1, scale: 0 }
  for (let columns = 1; columns <= cardCount; columns++) {
    if (cardCount % columns !== 0) continue
    const rows = cardCount / columns
    const scale = Math.min(
      LARGEST_CARD_SCALE,
      availableWidth / (columns * (CARD_WIDTH + CARD_GAP)),
      availableHeight / (rows * (CARD_HEIGHT + CARD_GAP)),
    )
    const isSquarer = Math.abs(columns - rows) < Math.abs(best.columns - best.rows)
    if (scale > best.scale || (scale === best.scale && isSquarer)) best = { columns, rows, scale }
  }
  return best
}

function buildCard(animalId, backColor) {
  const card = new THREE.Group()
  const face = new THREE.Mesh(
    buildPlateGeometry(CARD_RIM),
    new THREE.MeshBasicMaterial({ color: CARD_FACE_COLOR }),
  )
  face.position.z = CARD_DEPTH / 4
  card.add(
    face,
    part(buildPlateGeometry(), backColor, { position: [0, 0, -CARD_DEPTH / 4] }),
    part(createShapeGeometry('star', 0.06), CARD_STAR_COLOR, {
      position: [0, 0, -CARD_DEPTH / 2 - 0.03],
      scale: [CARD_STAR_SIZE, CARD_STAR_SIZE, 1],
    }),
    buildPicture(animalId),
  )
  card.userData = { animalId, faceUp: false }
  return card
}

function showSide(card, faceUp) {
  card.rotation.y = faceUp ? 0 : FACE_DOWN_ANGLE
  card.userData.faceUp = faceUp
}

function buildPicture(animalId) {
  const address = animalPictureAddress(animalId)
  const picture = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: createPictureTexture(address), transparent: true }),
  )
  picture.position.z = CARD_DEPTH / 2 + 0.01
  picture.visible = false
  loadPicture(address).then((image) => {
    const widthShare = image.naturalWidth / image.naturalHeight
    const height = Math.min(PICTURE_HEIGHT, PICTURE_WIDTH / widthShare)
    picture.scale.set(height * widthShare, height, 1)
    picture.visible = true
  })
  return picture
}

function buildPlateGeometry(inset = 0) {
  const right = CARD_WIDTH / 2 - inset
  const top = CARD_HEIGHT / 2 - inset
  const corner = CARD_CORNER - inset
  const outline = new THREE.Shape()
    .moveTo(-right + corner, -top)
    .lineTo(right - corner, -top)
    .quadraticCurveTo(right, -top, right, -top + corner)
    .lineTo(right, top - corner)
    .quadraticCurveTo(right, top, right - corner, top)
    .lineTo(-right + corner, top)
    .quadraticCurveTo(-right, top, -right, top - corner)
    .lineTo(-right, -top + corner)
    .quadraticCurveTo(-right, -top, -right + corner, -top)
  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: CARD_DEPTH / 2,
    bevelEnabled: false,
    curveSegments: 8,
  })
  geometry.center()
  return geometry
}
