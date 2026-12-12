import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { createPictureTexture } from './pictures.js'
import { buildProp, buildProps, keepViewClear, makePlayful } from './props.js'
import { buildLandscape } from './scenery.js'
import { createShadeMaker } from './shade.js'

const ROOM_SIZE = 30
const WALL_HEIGHT = 11
const WALL_THICKNESS = 0.5
const WALL_TRIM_COLOR = '#fff8ec'
const WALL_LIGHT = '#e4e4e4'
const WALL_PIXELS = 512
const WALL_PATTERN_REPEATS = 3
const WALL_DOT = { spacing: 46, radius: 7, color: 'rgba(255, 255, 255, 0.3)' }
const PANEL = { share: 0.25, color: '#fffaf1', grooveSpacing: 42, grooveColor: 'rgba(150, 120, 90, 0.14)' }
const BASEBOARD = { share: 0.05, color: '#f1e3cd' }
const FLOOR_PIXELS = 512
const FLOOR_PLANK_ROWS = 6
const FLOOR_TILE_SIZE = 6
const FLOOR_BASE = { reach: 0.9, thickness: 0.36, color: '#eadfcd' }
const GROUND_DROP = 0.37
const LAND_FLAT_RADIUS = 36
const RUG_PIXELS = 512
const RUG_LIFT = 0.02
const RUG_DRAW_ORDER = -2
const RUG_EDGE_SHADE = 0.84
const RUG_LINE_COLOR = '#fff6e6'
const RUG_DOT_COLOR = 'rgba(255, 255, 255, 0.55)'
const FRAME = { edge: 0.18, depth: 0.14, color: '#ffffff' }
const FLAG = { size: 0.46, sag: 0.8, colors: ['#ffd54f', '#ffffff'] }
const MOUNTED_DEPTH_SHARE = 0.105
const TABLE_COLOR = '#f1dcb2'
const TABLE_LEG_COLOR = '#e2c594'
const TABLE_THICKNESS = 0.5
const ROOM_SHADE = { color: '#4a3324', strength: 0.36 }
const ROOM_BOUNCE_COLOR = '#efe9df'
const QUARTER_TURN = Math.PI / 2
const FULL_TURN = Math.PI * 2
const wallSides = ['back', 'left', 'front', 'right']

export const RUG_TOP = 0.04

const buildRoomShade = createShadeMaker(ROOM_SHADE)

function createSteadyRandom(seed) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

function drawOnCanvas(pixels, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = pixels
  canvas.height = pixels
  draw(canvas.getContext('2d'))
  const picture = new THREE.CanvasTexture(canvas)
  picture.colorSpace = THREE.SRGBColorSpace
  picture.anisotropy = 4
  return picture
}

function drawPlanks() {
  const random = createSteadyRandom(7)
  const rowHeight = FLOOR_PIXELS / FLOOR_PLANK_ROWS
  const planks = drawOnCanvas(FLOOR_PIXELS, (context) => {
    for (let row = 0; row < FLOOR_PLANK_ROWS; row++) {
      const joints = [0, 0.2 + random() * 0.25, 0.6 + random() * 0.25, 1].map((share) => share * FLOOR_PIXELS)
      joints.slice(1).forEach((joint, index) => {
        context.fillStyle = `hsl(${32 + random() * 5}, ${48 + random() * 8}%, ${73 + random() * 7}%)`
        context.fillRect(joints[index], row * rowHeight, joint - joints[index], rowHeight)
        context.fillStyle = 'rgba(120, 78, 36, 0.35)'
        context.fillRect(joints[index], row * rowHeight, 2, rowHeight)
      })
      context.fillStyle = 'rgba(120, 78, 36, 0.4)'
      context.fillRect(0, row * rowHeight, FLOOR_PIXELS, 2)
    }
    context.strokeStyle = 'rgba(130, 86, 40, 0.1)'
    context.lineWidth = 1.5
    for (let grain = 0; grain < 150; grain++) {
      const x = random() * FLOOR_PIXELS
      const y = random() * FLOOR_PIXELS
      context.beginPath()
      context.moveTo(x, y)
      context.bezierCurveTo(x + 20, y + random() * 4 - 2, x + 50, y + random() * 4 - 2, x + 60 + random() * 50, y)
      context.stroke()
    }
  })
  planks.wrapS = THREE.RepeatWrapping
  planks.wrapT = THREE.RepeatWrapping
  planks.repeat.setScalar(ROOM_SIZE / FLOOR_TILE_SIZE)
  return planks
}

function drawWallpaper(wallColor) {
  const paper = drawOnCanvas(WALL_PIXELS, (context) => {
    const panelTop = WALL_PIXELS * (1 - PANEL.share)
    context.fillStyle = wallColor
    context.fillRect(0, 0, WALL_PIXELS, WALL_PIXELS)
    context.fillStyle = WALL_DOT.color
    for (let row = 0; row * WALL_DOT.spacing < panelTop; row++) {
      for (let column = 0; column * WALL_DOT.spacing < WALL_PIXELS; column++) {
        context.beginPath()
        context.arc(
          (column + (row % 2) * 0.5) * WALL_DOT.spacing + WALL_DOT.spacing / 4,
          row * WALL_DOT.spacing + WALL_DOT.spacing / 2,
          WALL_DOT.radius,
          0,
          FULL_TURN,
        )
        context.fill()
      }
    }
    context.fillStyle = PANEL.color
    context.fillRect(0, panelTop, WALL_PIXELS, WALL_PIXELS - panelTop)
    context.fillStyle = PANEL.grooveColor
    for (let groove = 0; groove < WALL_PIXELS; groove += PANEL.grooveSpacing) {
      context.fillRect(groove, panelTop + 12, 3, WALL_PIXELS - panelTop)
    }
    context.fillStyle = '#ffffff'
    context.fillRect(0, panelTop - 4, WALL_PIXELS, 14)
    context.fillStyle = 'rgba(90, 60, 30, 0.12)'
    context.fillRect(0, panelTop + 10, WALL_PIXELS, 3)
    context.fillStyle = BASEBOARD.color
    context.fillRect(0, WALL_PIXELS * (1 - BASEBOARD.share), WALL_PIXELS, WALL_PIXELS * BASEBOARD.share)
  })
  paper.wrapS = THREE.RepeatWrapping
  paper.repeat.x = WALL_PATTERN_REPEATS
  return paper
}

function drawRug({ color, radius }) {
  const edgeColor = `#${new THREE.Color(color).multiplyScalar(RUG_EDGE_SHADE).getHexString()}`
  const middle = RUG_PIXELS / 2
  return drawOnCanvas(RUG_PIXELS, (context) => {
    const paintShape = (inset, fill) => {
      context.fillStyle = fill
      context.beginPath()
      if (radius) context.arc(middle, middle, middle - inset, 0, FULL_TURN)
      else context.roundRect(inset, inset, RUG_PIXELS - inset * 2, RUG_PIXELS - inset * 2, 26)
      context.fill()
    }
    paintShape(0, edgeColor)
    paintShape(22, RUG_LINE_COLOR)
    paintShape(32, color)
    paintShape(96, RUG_LINE_COLOR)
    paintShape(102, color)
    context.fillStyle = RUG_DOT_COLOR
    for (let dot = 0; dot < 24; dot++) {
      const around = (dot / 24) * FULL_TURN
      const reach = radius ? middle - 64 : (middle - 64) / Math.max(Math.abs(Math.cos(around)), Math.abs(Math.sin(around)))
      context.beginPath()
      context.arc(middle + Math.cos(around) * reach, middle + Math.sin(around) * reach, 9, 0, FULL_TURN)
      context.fill()
    }
  })
}

function buildRug(rug) {
  const shape = rug.radius ? new THREE.CircleGeometry(rug.radius, 64) : new THREE.PlaneGeometry(rug.width, rug.depth)
  const pile = new THREE.Mesh(
    shape,
    new THREE.MeshStandardMaterial({ map: drawRug(rug), roughness: 1, transparent: true }),
  )
  pile.rotation.x = -QUARTER_TURN
  pile.position.set(0, RUG_LIFT, rug.z ?? 0)
  pile.renderOrder = RUG_DRAW_ORDER
  return pile
}

function buildFloor() {
  const floor = new THREE.Group()
  const boards = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_SIZE, ROOM_SIZE),
    new THREE.MeshStandardMaterial({ map: drawPlanks(), roughness: 0.85 }),
  )
  const baseSide = ROOM_SIZE + (WALL_THICKNESS + FLOOR_BASE.reach) * 2
  const base = new THREE.Mesh(
    new RoundedBoxGeometry(baseSide, FLOOR_BASE.thickness, baseSide, 3, 0.12),
    new THREE.MeshStandardMaterial({ color: FLOOR_BASE.color, roughness: 0.9 }),
  )
  boards.rotation.x = -QUARTER_TURN
  base.position.y = -FLOOR_BASE.thickness / 2 - 0.005
  floor.add(boards, base)
  return floor
}

function buildFramedPicture({ picture, width, shape = 16 / 9 }) {
  const framed = new THREE.Group()
  const height = width / shape
  const frame = new THREE.Mesh(
    new RoundedBoxGeometry(width + FRAME.edge * 2, height + FRAME.edge * 2, FRAME.depth, 2, 0.05),
    new THREE.MeshStandardMaterial({ color: FRAME.color, roughness: 0.6 }),
  )
  const print = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: createPictureTexture(picture) }),
  )
  frame.position.z = FRAME.depth / 2
  print.position.z = FRAME.depth + 0.01
  framed.add(frame, print)
  return framed
}

function buildFlags({ fromX, toX, colors }) {
  const flags = new THREE.Group()
  const flagShape = new THREE.CircleGeometry(FLAG.size, 3, -QUARTER_TURN)
  const count = Math.round((toX - fromX) / (FLAG.size * 1.9))
  const cord = []
  for (let index = 0; index <= count; index++) {
    const share = index / count
    const drop = -Math.sin(share * Math.PI) * FLAG.sag
    cord.push(new THREE.Vector3(fromX + (toX - fromX) * share, drop + FLAG.size * 0.5, 0.06))
    const flag = new THREE.Mesh(
      flagShape,
      new THREE.MeshStandardMaterial({ color: colors[index % colors.length], roughness: 0.8, side: THREE.DoubleSide }),
    )
    flag.position.set(fromX + (toX - fromX) * share, drop, 0.08)
    flags.add(flag)
  }
  flags.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(cord), new THREE.LineBasicMaterial({ color: '#b98a5a' })))
  return flags
}

function buildWallItem(item, accentColor) {
  const { x = 0, lift = 0, z, turnDegrees = 0 } = item
  if (item.picture) {
    const framed = buildFramedPicture(item)
    framed.position.set(x, lift, 0)
    return framed
  }
  if (item.flags) {
    const flags = buildFlags({ ...item.flags, colors: [accentColor, ...FLAG.colors] })
    flags.position.y = lift
    return flags
  }
  const isMounted = z === undefined
  const prop = buildProp(item.id, { height: item.height, shade: isMounted ? null : buildRoomShade })
  prop.position.set(x, lift, isMounted ? item.height * MOUNTED_DEPTH_SHARE : z)
  prop.rotation.y = THREE.MathUtils.degToRad(turnDegrees)
  prop.userData.standsOnFloor = !isMounted
  return prop
}

function buildWall(wallColor, accentColor, items) {
  const wall = new THREE.Group()
  const trim = new THREE.MeshStandardMaterial({ color: WALL_TRIM_COLOR, roughness: 0.9 })
  const paper = new THREE.MeshBasicMaterial({ map: drawWallpaper(wallColor), color: WALL_LIGHT })
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM_SIZE + WALL_THICKNESS * 2, WALL_HEIGHT, WALL_THICKNESS),
    [trim, trim, trim, trim, paper, trim],
  )
  panel.position.set(0, WALL_HEIGHT / 2, -WALL_THICKNESS / 2)
  wall.add(panel, ...items.map((item) => buildWallItem(item, accentColor)))
  return wall
}

function buildBlocks({ x, z, colors }) {
  const blocks = new THREE.Group()
  const cube = new RoundedBoxGeometry(1, 1, 1, 4, 0.12)
  const places = [
    [0, 0.6, 0, 1.2],
    [1.5, 0.5, 0.3, 1],
    [0.3, 1.65, 0.1, 0.9],
    [-1.4, 0.45, 0.6, 0.9],
  ]
  places.forEach(([blockX, blockY, blockZ, size], index) => {
    const block = new THREE.Mesh(cube, new THREE.MeshStandardMaterial({ color: colors[index % colors.length], roughness: 0.7 }))
    block.position.set(blockX, blockY, blockZ)
    block.scale.setScalar(size)
    block.rotation.y = index * 0.5
    blocks.add(block)
  })
  blocks.add(buildRoomShade(5, 3.4, 0, 0, 0.2))
  blocks.position.set(x, 0, z)
  return blocks
}

function hideWallsBehindViewer(stage, walls) {
  const wallPlace = new THREE.Vector3()
  const facing = new THREE.Vector3()
  stage.onFrame(() => {
    for (const wall of walls) {
      wall.getWorldPosition(wallPlace)
      wall.getWorldDirection(facing)
      wall.visible = facing.dot(wallPlace.sub(stage.camera.position)) < 0
    }
  })
}

export function buildRoom(stage, { wallColors, accentColor, rug, walls = {}, toys = [], blocks }) {
  const room = new THREE.Group()
  const half = ROOM_SIZE / 2
  const land = buildLandscape({ flatRadius: LAND_FLAT_RADIUS })
  const builtWalls = wallSides.map((side, index) => {
    const wall = buildWall(wallColors[index % wallColors.length], accentColor, walls[side] ?? [])
    wall.rotation.y = index * QUARTER_TURN
    wall.position.set(-Math.sin(index * QUARTER_TURN) * half, 0, -Math.cos(index * QUARTER_TURN) * half)
    return wall
  })
  const looseToys = buildProps(toys, buildRoomShade)
  const furniture = builtWalls.flatMap((wall) => wall.children.filter((item) => item.userData.standsOnFloor))
  land.position.y = -GROUND_DROP
  room.add(land, buildFloor(), buildRug(rug), ...builtWalls, looseToys)
  if (blocks) room.add(buildBlocks(blocks))
  hideWallsBehindViewer(stage, builtWalls)
  keepViewClear(stage, [...looseToys.children, ...furniture])
  makePlayful(stage, [...looseToys.children, ...furniture])
  stage.tintBounceLight(ROOM_BOUNCE_COLOR)
  return room
}

export function buildTable({ width, depth, height }) {
  const table = new THREE.Group()
  const top = new THREE.Mesh(
    new RoundedBoxGeometry(width, TABLE_THICKNESS, depth, 4, 0.18),
    new THREE.MeshStandardMaterial({ color: TABLE_COLOR, roughness: 0.7 }),
  )
  top.position.y = -TABLE_THICKNESS / 2
  table.add(top)
  for (const [across, along] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const legLength = height - TABLE_THICKNESS / 2
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.3, legLength, 16),
      new THREE.MeshStandardMaterial({ color: TABLE_LEG_COLOR, roughness: 0.7 }),
    )
    leg.position.set(across * (width / 2 - 0.9), -height + legLength / 2, along * (depth / 2 - 0.9))
    table.add(leg)
  }
  return table
}
