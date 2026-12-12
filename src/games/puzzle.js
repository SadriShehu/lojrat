import * as THREE from 'three'
import { animalIds, animalPictureAddress } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { easeInQuad, easeOutCubic, hop, scaleTo, wobble } from '../kit/motions.js'
import { objectIds, objectPictureAddress } from '../kit/objects.js'
import { part, box, pickRandom, shuffled } from '../kit/parts.js'
import { buildProps } from '../kit/props.js'
import { loadPicture } from '../kit/pictures.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { buildRoom, buildTable, RUG_TOP } from '../kit/rooms.js'
import { paintSky } from '../kit/scenery.js'
import { createShadeMaker } from '../kit/shade.js'
import { boxCorners } from '../kit/stage.js'
import { burstStars } from '../kit/stars.js'
import { figureCaption, puzzleFigures, puzzleStartIcon, puzzleStartText } from '../words/puzzleWords.js'

const POINTS_PER_LEVEL = 10
const HINT_AFTER_MISSES = 1

const TILE_PIXELS = 256
const TILE_BODY_SIZE = 0.98
const TILE_FACE_SIZE = 0.93
const TILE_DEPTH = 0.1
const EMOJI_FILL = 0.92
const PICTURE_FILL = 0.86
const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'
const DOT_COLORS = ['#ffffff', '#ff8fc7', '#7fe0ff', '#ffd93b', '#9be28a', '#ffb066']
const DOTS_PER_TILE = 2

const TRAY_SCALE = 0.84
const TRAY_PITCH = 0.97
const HELD_SCALE = 0.96
const BLOCK_GAP = 0.7
const VIEW_MARGIN = 0.4
const SMALLEST_VIEW_WIDTH = 3.2
const SMALLEST_VIEW_HEIGHT = 2.6
const PORTRAIT_TOP_BAND_PIXELS = 152
const LANDSCAPE_TOP_BAND_PIXELS = 104
const VIEW_DIRECTION = new THREE.Vector3(0, -0.7, 1)
const BOARD_UP = new THREE.Vector3(0, 0, 1)
const TABLE = { height: 2.6, edge: { across: 1, along: 0.9 } }
const ROOM_SHIFT = 6.5
const SIDE_ROOM = 1.3
const TABLE_DROP = 0.1
const ROOM = {
  wallColors: ['#ddd0ee', '#efe6f7'],
  accentColor: '#a98fd6',
  rug: { color: '#b9a3dd', width: 22, depth: 15, z: -ROOM_SHIFT },
  walls: {
    back: [
      { id: 'window', height: 4.4, x: -6, lift: 3 },
      { id: 'window', height: 4.4, x: 6, lift: 3 },
      { picture: './ui/covers/puzzle.webp', width: 4.4, x: 0, lift: 5.4 },
      { flags: { fromX: -13.5, toX: 13.5 }, lift: 9.2 },
      { id: 'bookshelf', height: 3.2, x: 11, z: 0.9 },
      { id: 'toyChest', height: 2.3, x: -11.8, z: 1.5, turnDegrees: 15 },
      { id: 'easel', height: 3.7, x: 0, z: 2, turnDegrees: 0 },
    ],
    left: [
      { id: 'door', height: 7.4, x: 7 },
      { id: 'rockingHorse', height: 2.8, x: -4, z: 2.2, turnDegrees: 180 },
      { id: 'plant', height: 2.5, x: 12.6, z: 1.3 },
    ],
    right: [
      { id: 'window', height: 4.4, x: -2, lift: 3 },
      { id: 'kidsTable', height: 1.8, x: 6, z: 2.6 },
      { id: 'plant', height: 2.5, x: -12.6, z: 1.3 },
    ],
    front: [
      { id: 'window', height: 4.4, x: -7, lift: 3 },
      { id: 'window', height: 4.4, x: 7, lift: 3 },
    ],
  },
}
const VIEW_BOTTOM_SHARE = 0.03
const VIEW_SIDE_SHARE = 0.02
const TABLE_SHADE = { color: '#4a3322', strength: 0.5, lying: false }
const TABLE_SHADE_SPREAD = 0.5
const TABLE_SHADE_SHIFT = { x: -0.06, y: -0.1 }
const RUG_SHADE = { color: '#4a3324', strength: 0.36 }
const RUG_SHADE_SPREAD = 1.2
const RUG_HEIGHT = RUG_TOP - TABLE.height

const PLACED_HEIGHT = 0.06
const LOOSE_HEIGHT = 0.2
const HELD_HEIGHT = 0.7
const SLOT_REACH = 0.3
const PIECE_REACH = 0.08
const DRAG_START_PIXELS = 12

const levels = [
  { columns: 2, rows: 1, ghostOpacity: 0.4 },
  { columns: 2, rows: 2, ghostOpacity: 0.4 },
  { columns: 3, rows: 2, ghostOpacity: 0.38 },
  { columns: 3, rows: 3, ghostOpacity: 0.36 },
  { columns: 3, rows: 3, ghostOpacity: 0.26 },
  { columns: 3, rows: 3, ghostOpacity: 0.16 },
]

const buildRugShade = createShadeMaker(RUG_SHADE)

export function startPuzzle(stage) {
  const progress = createProgress({ highestLevel: levels.length, pointsPerLevel: POINTS_PER_LEVEL })
  const raycaster = new THREE.Raycaster()
  const pointerListeners = {
    pointerdown: handlePointerDown,
    pointermove: handlePointerMove,
    pointerup: handlePointerUp,
    pointercancel: handlePointerCancel,
  }
  let upcomingFigures = []
  let figure = null
  let round = null
  let heldPiece = null
  let drag = null

  paintSky(stage, { isIndoors: true })
  const setting = buildSetting()
  let table = null
  stage.root.add(setting)
  for (const [eventName, listener] of Object.entries(pointerListeners)) {
    stage.canvas.addEventListener(eventName, listener)
  }
  stage.onDispose(() => {
    for (const [eventName, listener] of Object.entries(pointerListeners)) {
      stage.canvas.removeEventListener(eventName, listener)
    }
    delete stage.canvas.dataset.puzzle
  })
  stage.onResize(layoutRound)
  stage.onFrame(pulseHeldPiece)
  say('puzzle-start')
  playRound()

  function buildSetting() {
    const setting = new THREE.Group()
    const room = buildRoom(stage, ROOM)
    room.position.set(0, -TABLE.height, ROOM_SHIFT)
    setting.add(room)
    setting.rotation.x = Math.PI / 2
    setting.position.z = -TABLE_DROP
    return setting
  }

  function setTable(width, depth) {
    if (table) stage.discard(table)
    const sideReach = width / 2 + 1.2
    table = buildTable({ width, depth, height: TABLE.height })
    table.add(
      buildRugShade(width * RUG_SHADE_SPREAD, depth * RUG_SHADE_SPREAD, 0, RUG_HEIGHT, 0),
      buildProps(
        [
          { id: 'teddy', height: 2.5, x: -sideReach, y: RUG_HEIGHT, z: -depth / 2 + 0.4, turnDegrees: 35 },
          { id: 'rocket', height: 3.1, x: sideReach, y: RUG_HEIGHT, z: -depth / 2 + 0.2 },
          { id: 'toyCar', height: 1.1, x: sideReach + 0.3, y: RUG_HEIGHT, z: depth / 2, turnDegrees: -50 },
          { id: 'abacus', height: 1.9, x: -sideReach - 0.2, y: RUG_HEIGHT, z: depth / 2 - 0.2, turnDegrees: 70 },
        ],
        buildRugShade,
      ),
    )
    setting.add(table)
  }

  function nextFigure() {
    if (upcomingFigures.length === 0) {
      upcomingFigures = shuffled(puzzleFigures.filter((candidate) => candidate !== figure))
    }
    return upcomingFigures.pop()
  }

  async function playRound() {
    const level = levels[progress.level - 1]
    figure = nextFigure()
    round = buildRound(figure, level)
    stage.root.add(round.group)
    layoutRound()
    showCaption({ icon: puzzleStartIcon, text: puzzleStartText })
    await Promise.all(round.pieces.map((piece) => scaleTo(stage, piece.tile, TRAY_SCALE)))
    round.pieces.forEach((piece) => (piece.state = 'loose'))
    publishTargets()
  }

  function layoutRound() {
    if (!round) return
    const { columns, rows } = round
    const portrait = stage.isPortrait()
    const trayWidth = columns * TRAY_PITCH
    const trayHeight = rows * TRAY_PITCH
    const contentWidth = portrait ? Math.max(columns, trayWidth) : columns + BLOCK_GAP + trayWidth
    const contentHeight = portrait ? rows + BLOCK_GAP + trayHeight : Math.max(rows, trayHeight)
    const bandPixels = portrait ? PORTRAIT_TOP_BAND_PIXELS : LANDSCAPE_TOP_BAND_PIXELS
    const bandFraction = bandPixels / Math.max(stage.canvas.clientHeight, bandPixels * 2)

    const halfWidth = Math.max(contentWidth + VIEW_MARGIN * 2, SMALLEST_VIEW_WIDTH) / 2 + SIDE_ROOM
    const halfHeight = Math.max(contentHeight + VIEW_MARGIN * 2, SMALLEST_VIEW_HEIGHT) / 2
    setTable(contentWidth + TABLE.edge.across * 2, contentHeight + TABLE.edge.along * 2)
    const corners = boxCorners([-halfWidth, -halfHeight, 0], [halfWidth, halfHeight, HELD_HEIGHT])
    stage.frameAround(corners, VIEW_DIRECTION, {
      top: bandFraction,
      bottom: VIEW_BOTTOM_SHARE,
      side: VIEW_SIDE_SHARE,
      upward: BOARD_UP,
    })

    const trayCenter = new THREE.Vector3()
    round.stageCenter.set(0, 0, 0)
    round.boardCenter.set(0, 0, 0)
    if (portrait) {
      round.boardCenter.y += (contentHeight - rows) / 2
      trayCenter.y -= (contentHeight - trayHeight) / 2
    } else {
      round.boardCenter.x -= (contentWidth - columns) / 2
      trayCenter.x += (contentWidth - trayWidth) / 2
    }

    round.board.position.copy(round.complete ? round.stageCenter : round.boardCenter)
    round.trayPlate.position.copy(trayCenter)
    for (const slot of round.slots) slot.position.copy(round.boardCenter).add(slot.offset)
    for (const piece of round.pieces) {
      piece.home.set(
        trayCenter.x + (piece.trayColumn - (columns - 1) / 2) * TRAY_PITCH,
        trayCenter.y + ((rows - 1) / 2 - piece.trayRow) * TRAY_PITCH,
        LOOSE_HEIGHT,
      )
      if (piece.state === 'placed' || piece.state === 'moving') continue
      if (drag?.moved && drag.piece === piece) continue
      piece.tile.position.copy(piece.home)
      if (piece === heldPiece) piece.tile.position.z = HELD_HEIGHT
    }
    publishTargets()
  }

  function pulseHeldPiece(_, elapsedSeconds) {
    if (!round) return
    const hinted = heldPiece && heldPiece.misses >= HINT_AFTER_MISSES
    round.hintMarker.visible = Boolean(hinted)
    if (!heldPiece) return
    const pulse = Math.sin(elapsedSeconds * 7)
    heldPiece.tile.scale.setScalar(HELD_SCALE * (1 + pulse * 0.06))
    if (!hinted) return
    round.hintMarker.position.copy(round.slots[heldPiece.slotIndex].offset).setZ(0.03)
    round.hintMarker.material.opacity = 0.45 + pulse * 0.25
  }

  function pointOnPlane(event, planeHeight) {
    const bounds = stage.canvas.getBoundingClientRect()
    const pointer = new THREE.Vector2(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
    )
    raycaster.setFromCamera(pointer, stage.camera)
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -planeHeight)
    return raycaster.ray.intersectPlane(plane, new THREE.Vector3()) ?? new THREE.Vector3()
  }

  function loosePieceAt(point) {
    const reach = (TRAY_SCALE * TILE_BODY_SIZE) / 2 + PIECE_REACH
    const flatDistance = (piece) =>
      Math.max(Math.abs(piece.tile.position.x - point.x), Math.abs(piece.tile.position.y - point.y))
    return round.pieces
      .filter((piece) => piece.state === 'loose' && flatDistance(piece) <= reach)
      .sort((first, second) => flatDistance(first) - flatDistance(second))[0]
  }

  function slotAt(point) {
    const { columns, rows, boardCenter } = round
    const fromLeft = point.x - boardCenter.x + columns / 2
    const fromTop = boardCenter.y + rows / 2 - point.y
    const outside =
      fromLeft < -SLOT_REACH || fromLeft > columns + SLOT_REACH || fromTop < -SLOT_REACH || fromTop > rows + SLOT_REACH
    if (outside) return null
    const column = THREE.MathUtils.clamp(Math.floor(fromLeft), 0, columns - 1)
    const row = THREE.MathUtils.clamp(Math.floor(fromTop), 0, rows - 1)
    return round.slots[row * columns + column]
  }

  function handlePointerDown(event) {
    if (!round || round.complete || drag) return
    const point = pointOnPlane(event, 0)
    const piece = loosePieceAt(point)
    if (piece) {
      stage.stopTurning()
      hold(piece)
      drag = { pointerId: event.pointerId, piece, startX: event.clientX, startY: event.clientY, moved: false }
      stage.canvas.setPointerCapture?.(event.pointerId)
      return
    }
    const slot = slotAt(point)
    if (!heldPiece || !slot || slot.filled) return
    stage.stopTurning()
    const pieceToPlace = heldPiece
    heldPiece = null
    tryPlace(pieceToPlace, slot)
  }

  function handlePointerMove(event) {
    if (!drag || event.pointerId !== drag.pointerId) return
    const travelled = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY)
    if (!drag.moved && travelled < DRAG_START_PIXELS) return
    drag.moved = true
    drag.piece.tile.position.copy(pointOnPlane(event, HELD_HEIGHT))
  }

  function handlePointerUp(event) {
    if (!drag || event.pointerId !== drag.pointerId) return
    const { piece, moved } = drag
    drag = null
    if (!moved) return
    heldPiece = null
    const slot = slotAt(pointOnPlane(event, 0))
    if (slot && !slot.filled) tryPlace(piece, slot)
    else sendHome(piece)
  }

  function handlePointerCancel(event) {
    if (!drag || event.pointerId !== drag.pointerId) return
    const { piece, moved } = drag
    drag = null
    if (!moved) return
    heldPiece = null
    sendHome(piece)
  }

  function hold(piece) {
    if (heldPiece === piece) return
    if (heldPiece) sendHome(heldPiece)
    heldPiece = piece
    piece.tile.position.z = HELD_HEIGHT
    playSound('pop')
  }

  function glide(object, destination, { scale, duration = 0.28 }) {
    const start = object.position.clone()
    const startScale = object.scale.x
    return stage.tween({
      duration,
      ease: easeOutCubic,
      update: (travelled) => {
        object.position.lerpVectors(start, destination, travelled)
        object.scale.setScalar(startScale + (scale - startScale) * travelled)
      },
    })
  }

  async function sendHome(piece) {
    piece.state = 'moving'
    publishTargets()
    await glide(piece.tile, piece.home, { scale: TRAY_SCALE })
    piece.state = 'loose'
    publishTargets()
  }

  async function tryPlace(piece, slot) {
    const fits = slot.index === piece.slotIndex
    piece.state = 'moving'
    if (fits) slot.filled = true
    publishTargets()
    await glide(piece.tile, slot.position, { scale: 1 })
    if (fits) snapIn(piece, slot)
    else await bounceBack(piece)
  }

  function snapIn(piece, slot) {
    round.board.add(piece.tile)
    piece.tile.position.copy(slot.offset)
    piece.tile.scale.setScalar(1)
    piece.state = 'placed'
    playSound('boing')
    progress.reward()
    if (round.pieces.every((other) => other.state === 'placed')) finishRound()
  }

  async function bounceBack(piece) {
    piece.misses += 1
    playSound('nudge')
    await wobble(stage, piece.tile)
    piece.tile.rotation.z = 0
    await sendHome(piece)
  }

  async function finishRound() {
    const finishedRound = round
    const { board } = finishedRound
    finishedRound.complete = true
    heldPiece = null
    finishedRound.ghost.visible = false
    finishedRound.trayPlate.visible = false
    publishTargets()

    playSound('chime')
    if (figure.sound) playSound(figure.sound)
    say(`puzzle-${figure.id}`)
    showCaption({ icon: figure.emoji, picture: figurePictureAddress(figure) ?? '', text: figureCaption(figure) })
    await glide(board, finishedRound.stageCenter, { scale: 1, duration: 0.35 })
    burstStars(stage, board.position.clone().setZ(1), 20)
    await hop(stage, board, { height: 0.45, duration: 0.5 })
    await wobble(stage, board)
    board.rotation.z = 0
    await hop(stage, board, { height: 0.3, duration: 0.4 })
    await stage.wait(1)
    await scaleTo(stage, board, 0, { duration: 0.3, ease: easeInQuad })

    stage.discard(finishedRound.group)
    round = null
    const newLevel = progress.takeLevelUp()
    if (newLevel) await announceLevel(stage, newLevel, new THREE.Vector3(0, 0, 1))
    playRound()
  }

  function publishTargets() {
    if (!round) return
    const bounds = stage.canvas.getBoundingClientRect()
    const toScreen = (position) => {
      const projected = position.clone().project(stage.camera)
      return [
        Math.round(bounds.left + ((projected.x + 1) / 2) * bounds.width),
        Math.round(bounds.top + ((1 - projected.y) / 2) * bounds.height),
      ]
    }
    stage.canvas.dataset.puzzle = JSON.stringify({
      figure: figure.id,
      columns: round.columns,
      rows: round.rows,
      complete: round.complete,
      loosePieces: round.pieces
        .filter((piece) => piece.state === 'loose')
        .map((piece) => ({ from: toScreen(piece.home), to: toScreen(round.slots[piece.slotIndex].position) })),
    })
  }
}

function buildRound(figure, { columns, rows, ghostOpacity }) {
  const picture = drawPicture(figure, columns, rows)
  const group = new THREE.Group()
  const board = new THREE.Group()
  const ghost = flatPanel(columns, rows, { map: picture, opacity: ghostOpacity })
  const hintMarker = flatPanel(1, 1, { color: '#ffd93b', opacity: 0.5 })
  const trayPlate = flatPanel(columns * TRAY_PITCH + 0.2, rows * TRAY_PITCH + 0.2, { color: '#ffffff', opacity: 0.3 })
  const buildShade = createShadeMaker(TABLE_SHADE)
  const slots = []

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      slots.push({
        index: row * columns + column,
        column,
        row,
        offset: new THREE.Vector3(column - (columns - 1) / 2, (rows - 1) / 2 - row, PLACED_HEIGHT),
        position: new THREE.Vector3(),
        filled: false,
      })
    }
  }

  const trayOrder = shuffledAwayFromSolution(slots.map((slot) => slot.index))
  const pieces = slots.map((slot, index) => {
    const tile = buildPictureTile(picture, slot, columns, rows)
    tile.scale.setScalar(0.001)
    group.add(tile)
    return {
      tile,
      slotIndex: slot.index,
      trayColumn: trayOrder[index] % columns,
      trayRow: Math.floor(trayOrder[index] / columns),
      home: new THREE.Vector3(),
      state: 'arriving',
      misses: 0,
    }
  })

  const frame = flatPanel(columns + 0.24, rows + 0.24, { color: '#ffffff', opacity: 0.75 })
  frame.position.z = -0.03
  ghost.position.z = -0.01
  hintMarker.visible = false
  trayPlate.position.z = -0.03
  board.add(buildShadeBehind(columns, rows), frame, ghost, ...buildGridLines(columns, rows), hintMarker)
  trayPlate.add(buildShadeBehind(columns * TRAY_PITCH, rows * TRAY_PITCH))
  group.add(board, trayPlate)

  function buildShadeBehind(width, height) {
    return buildShade(
      width + TABLE_SHADE_SPREAD * 2,
      height + TABLE_SHADE_SPREAD * 2,
      TABLE_SHADE_SHIFT.x,
      TABLE_SHADE_SHIFT.y,
      -0.05,
    )
  }

  return {
    columns,
    rows,
    group,
    board,
    ghost,
    hintMarker,
    trayPlate,
    slots,
    pieces,
    boardCenter: new THREE.Vector3(),
    stageCenter: new THREE.Vector3(),
    complete: false,
  }
}

function shuffledAwayFromSolution(indexes) {
  const order = shuffled(indexes)
  const matchesSolution = order.every((value, index) => value === indexes[index])
  return matchesSolution ? [...order.slice(1), order[0]] : order
}

function flatPanel(width, height, { color = '#ffffff', map = null, opacity = 1 }) {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ color, map, transparent: opacity < 1, opacity, depthWrite: false }),
  )
}

function buildGridLines(columns, rows) {
  const lineWidth = 0.04
  const lines = []
  for (let column = 1; column < columns; column++) {
    const line = flatPanel(lineWidth, rows, { opacity: 0.8 })
    line.position.x = column - columns / 2
    lines.push(line)
  }
  for (let row = 1; row < rows; row++) {
    const line = flatPanel(columns, lineWidth, { opacity: 0.8 })
    line.position.y = row - rows / 2
    lines.push(line)
  }
  return lines
}

function buildPictureTile(picture, slot, columns, rows) {
  const tile = new THREE.Group()
  const faceGeometry = new THREE.PlaneGeometry(TILE_FACE_SIZE, TILE_FACE_SIZE)
  const uv = faceGeometry.attributes.uv
  for (let index = 0; index < uv.count; index++) {
    uv.setXY(index, (slot.column + uv.getX(index)) / columns, (rows - 1 - slot.row + uv.getY(index)) / rows)
  }
  const face = new THREE.Mesh(faceGeometry, new THREE.MeshBasicMaterial({ map: picture }))
  face.position.z = TILE_DEPTH / 2 + 0.005
  tile.add(part(box(TILE_BODY_SIZE, TILE_BODY_SIZE, TILE_DEPTH), '#ffffff'), face)
  return tile
}

function drawPicture(figure, columns, rows) {
  const canvas = document.createElement('canvas')
  canvas.width = columns * TILE_PIXELS
  canvas.height = rows * TILE_PIXELS
  const context = canvas.getContext('2d')
  paintPictureGround(context, canvas, figure.backgroundColor)
  paintDots(context, columns, rows)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const pictureAddress = figurePictureAddress(figure)
  if (!pictureAddress) {
    paintEmoji(context, canvas, figure.emoji)
    return texture
  }
  loadPicture(pictureAddress).then((image) => {
    paintFigure(context, canvas, image)
    texture.needsUpdate = true
  })
  return texture
}

function figurePictureAddress(figure) {
  if (animalIds.includes(figure.id)) return animalPictureAddress(figure.id)
  if (objectIds.includes(figure.id)) return objectPictureAddress(figure.id)
  return null
}

function paintPictureGround(context, canvas, backgroundColor) {
  const shade = context.createLinearGradient(0, 0, 0, canvas.height)
  shade.addColorStop(0, 'rgba(255, 255, 255, 0.45)')
  shade.addColorStop(1, 'rgba(0, 0, 0, 0.12)')
  context.fillStyle = backgroundColor
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = shade
  context.fillRect(0, 0, canvas.width, canvas.height)
}

function paintDots(context, columns, rows) {
  context.globalAlpha = 0.75
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      for (let dot = 0; dot < DOTS_PER_TILE; dot++) {
        const radius = TILE_PIXELS * (0.07 + Math.random() * 0.09)
        context.fillStyle = pickRandom(DOT_COLORS)
        context.beginPath()
        context.arc(
          (column + 0.2 + Math.random() * 0.6) * TILE_PIXELS,
          (row + 0.2 + Math.random() * 0.6) * TILE_PIXELS,
          radius,
          0,
          Math.PI * 2,
        )
        context.fill()
      }
    }
  }
  context.globalAlpha = 1
}

function paintFigure(context, canvas, image) {
  const widthShare = image.naturalWidth / image.naturalHeight
  const height = Math.min(canvas.height, canvas.width / widthShare) * PICTURE_FILL
  const width = height * widthShare
  context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height)
}

function paintEmoji(context, canvas, emoji) {
  const emojiSize = Math.min(canvas.width, canvas.height) * EMOJI_FILL
  context.font = `${emojiSize}px ${EMOJI_FONT}`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(emoji, canvas.width / 2, canvas.height / 2 + emojiSize * 0.06)
}
