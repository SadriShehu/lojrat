import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { animalIds, animalPictureAddress, buildAnimal } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { collectAnimal } from '../kit/collection.js'
import { createHelper } from '../kit/hints.js'
import { hop, scaleTo, easeInQuad } from '../kit/motions.js'
import { buildObject, objectPictureAddress } from '../kit/objects.js'
import { pickRandom, pickRandomExcept, shuffled } from '../kit/parts.js'
import { buildProp, buildProps, keepViewClear, makePlayful, prepareGrowth } from '../kit/props.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { buildBush, buildLandscape, buildMeadowPlants, buildTree, paintSky } from '../kit/scenery.js'
import { burstStars } from '../kit/stars.js'
import { createShadeMaker } from '../kit/shade.js'
import { createTilingTexture, drapeTexture, texturedPart, tiledBox } from '../kit/textures.js'
import { praiseWords } from '../strings.js'
import {
  leadText,
  leadVoiceKey,
  mazePairs,
  tryAnotherWayText,
  tryAnotherWayVoiceKey,
} from '../words/mazeWords.js'

const HIGHEST_LEVEL = 6
const POINTS_PER_LEVEL = 6
const MAZE_PLAN_ATTEMPTS = 60
const LONG_ROUTE_SHARE = 0.75

const CELL_SIZE = 2
const FLOOR_THICKNESS = 0.1
const HEDGE_THICKNESS = 0.56
const HEDGE_HEIGHT = 0.58
const HEDGE_ROUNDING = 0.06
const HEDGE_TILE_SIZE = 1.6
const HEDGE_GLOW = 0.5
const HEDGE_ROOT_SHADE = '#6f9c63'
const HEDGE_TOP = FLOOR_THICKNESS + HEDGE_HEIGHT
const HOLE_FOUNTAIN_HEIGHT = 2
const SHADE_SPREAD = 0.3
const SHADE_SHIFT = { x: -0.07, z: -0.1 }
const FLOWER_COUNT = 22
const FLOWER_RING_WIDTH = 6
const FLOWER_GAP = 1
const ANIMAL_HEIGHT = 1.2
const GARDEN_GAP = 1.5
const growingProps = [
  { id: 'mushroom', height: 0.9, x: -10, z: 6.5 },
  { id: 'flowerPot', height: 0.9, x: 10, z: 7 },
  { id: 'sunflower', height: 1.7, x: -10.5, z: -3 },
  { id: 'rock', span: 1.4, x: 11, z: -2 },
  { id: 'hotAirBalloon', height: 6, x: 13, y: 8, z: -22, shade: null },
]
const bedPlants = [
  { id: 'flowerPot', height: 0.95 },
  { id: 'mushroom', height: 0.85 },
  { id: 'sunflower', height: 1.3 },
]
const FOOD_SPAN = 1
const ARROW_HIT_RADIUS = 1
const ARROW_HEIGHT = 0.25
const STEP_SECONDS = 0.26
const STEP_HOP_HEIGHT = 0.16

const VIEW_DIRECTION = new THREE.Vector3(0, 1, 0.9)
const VIEW_SIDE_SHARE = 0.02
const VIEW_EDGE_REACH = 0.45
const PORTRAIT_TOP_BAND_PIXELS = 165
const LANDSCAPE_TOP_BAND_PIXELS = 100
const BOTTOM_BAND_SHARE = 0.03

const FLOOR_COLORS = ['#ffffff', '#f4ecdc']
const GOAL_FLOOR_COLOR = '#ffdf80'
const PATH_TILE_SIZE = 2
const ARROW_SPAN = 1.25

const levels = [
  { shape: 'block', longSide: 2, shortSide: 2, fewestChoices: 1, mostChoices: 1, longestDeadEnd: 1 },
  { shape: 'block', longSide: 3, shortSide: 2, fewestChoices: 1, mostChoices: 2, longestDeadEnd: 2 },
  { shape: 'corner', longSide: 4, shortSide: 3, fewestChoices: 1, mostChoices: 2, longestDeadEnd: 2 },
  { shape: 'rounded', longSide: 5, shortSide: 3, fewestChoices: 2, mostChoices: 3, longestDeadEnd: 3 },
  { shape: 'ring', longSide: 5, shortSide: 4, fewestChoices: 2, mostChoices: 4, longestDeadEnd: 3 },
  { shape: 'diamond', longSide: 6, shortSide: 5, fewestChoices: 3, mostChoices: 5, longestDeadEnd: 4 },
]

const cornerDepth = (column, row, columns, rows) =>
  Math.min(column, columns - 1 - column) + Math.min(row, rows - 1 - row)
const isNearMiddle = (place, size) => Math.abs(place - (size - 1) / 2) < 1

const mazeShapes = {
  block: () => true,
  corner: (column, row, columns, rows) => column < Math.ceil(columns / 2) || row >= Math.floor(rows / 2),
  rounded: (column, row, columns, rows) => cornerDepth(column, row, columns, rows) >= 1,
  ring: (column, row, columns, rows) => !(isNearMiddle(column, columns) && isNearMiddle(row, rows)),
  diamond: (column, row, columns, rows) => cornerDepth(column, row, columns, rows) >= 2,
}

export function startMaze(stage) {
  const progress = createProgress({ highestLevel: HIGHEST_LEVEL, pointsPerLevel: POINTS_PER_LEVEL })
  const helper = createHelper(stage)
  const playablePairs = mazePairs.filter(({ animalId }) => animalIds.includes(animalId))
  let pair = null
  let maze = null
  let mazeScene = null
  let animal = null
  let food = null
  let arrows = []
  let trail = []
  let closedExits = new Set()
  const gardenThings = []

  paintSky(stage)
  stage.root.add(buildLandscape({ stage }))
  keepViewClear(stage, gardenThings)
  prepareGrowth(stage, growingProps)
  stage.onResize(frameMaze)
  stage.onFrame(animateArrowsAndFood)
  playMaze()

  function animateArrowsAndFood(_, elapsedSeconds) {
    const pulse = 1 + Math.sin(elapsedSeconds * 6) * 0.1
    arrows.forEach((arrow) => arrow.scale.setScalar(pulse))
    if (!food) return
    food.position.y = FLOOR_THICKNESS + 0.12 + Math.sin(elapsedSeconds * 3) * 0.08
  }

  function frameMaze() {
    if (!maze) return
    const topBandPixels = stage.isPortrait() ? PORTRAIT_TOP_BAND_PIXELS : LANDSCAPE_TOP_BAND_PIXELS
    stage.frameAround(mazeOutline(), VIEW_DIRECTION, {
      top: topBandPixels / Math.max(stage.canvas.clientHeight, 1),
      bottom: BOTTOM_BAND_SHARE,
      side: VIEW_SIDE_SHARE,
    })
  }

  function mazeOutline() {
    const halfWidth = (maze.columns * CELL_SIZE) / 2 + VIEW_EDGE_REACH
    const halfDepth = (maze.rows * CELL_SIZE) / 2 + VIEW_EDGE_REACH
    const corners = [-1, 1].flatMap((side) => [-1, 1].map((end) => [side * halfWidth, end * halfDepth]))
    return [
      ...corners.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      ...corners.map(([x, z]) => new THREE.Vector3(x, HEDGE_TOP, z)),
      ...corners.map(([x, z]) => new THREE.Vector3(x - Math.sign(x) * CELL_SIZE * 0.5, ANIMAL_HEIGHT, z - Math.sign(z) * CELL_SIZE * 0.5)),
    ]
  }

  function cellPosition(cell) {
    const column = cell % maze.columns
    const row = Math.floor(cell / maze.columns)
    return new THREE.Vector3(
      (column - (maze.columns - 1) / 2) * CELL_SIZE,
      FLOOR_THICKNESS,
      (row - (maze.rows - 1) / 2) * CELL_SIZE,
    )
  }

  async function playMaze() {
    pair = pickRandomExcept(playablePairs, pair)
    maze = planMaze(levels[progress.level - 1], stage.isPortrait())
    trail = [maze.start]
    closedExits = new Set()
    buildMazeScene()
    frameMaze()
    sayTask()
    helper.ask({ repeat: sayTask, showHint: hopHelpfulArrows })
    await scaleTo(stage, animal, animal.userData.walkingScale)
    await stage.wait(0.5)
    followCorridor()
  }

  function sayTask() {
    showTask()
    say(leadVoiceKey(pair))
  }

  function showTask() {
    showCaption({ picture: objectPictureAddress(pair.foodId), text: leadText(pair) })
  }

  function buildMazeScene() {
    const pathTexture = createTilingTexture('path')
    const hedges = createHedgeMaker()
    mazeScene = new THREE.Group()
    for (let cell = 0; cell < maze.columns * maze.rows; cell++) {
      const position = cellPosition(cell)
      if (!maze.inside[cell]) continue
      if (maze.links[cell].length === 0) {
        mazeScene.add(buildFlowerBed(cell, position))
        continue
      }
      mazeScene.add(buildFloorTile(cell, position, pathTexture), ...buildWallsAround(cell, position, hedges))
    }
    mazeScene.add(...buildHoleFountain(), buildFlowersAround(), buildGarden())
    animal = buildWalker(pair.animalId)
    animal.position.copy(cellPosition(maze.start))
    animal.rotation.y = headingBetween(cellPosition(maze.start), cellPosition(maze.links[maze.start][0]))
    food = buildObject(pair.foodId, { span: FOOD_SPAN })
    food.position.copy(cellPosition(maze.goal))
    mazeScene.add(animal, food)
    stage.root.add(mazeScene)
  }

  function buildFloorTile(cell, position, pathTexture) {
    const isDarkTile = (cell % maze.columns + Math.floor(cell / maze.columns)) % 2 === 1
    const color = cell === maze.goal ? GOAL_FLOOR_COLOR : FLOOR_COLORS[Number(isDarkTile)]
    return texturedPart(tiledBox(CELL_SIZE, FLOOR_THICKNESS, CELL_SIZE, PATH_TILE_SIZE), pathTexture, color, {
      position: [position.x, FLOOR_THICKNESS / 2, position.z],
    })
  }

  function buildWallsAround(cell, position, hedges) {
    return sidesOf(cell, maze.columns, maze.rows)
      .filter(({ neighbor }) => needsWall(cell, neighbor))
      .map(({ columnStep, rowStep }) =>
        hedges.buildWall(
          position.x + (columnStep * CELL_SIZE) / 2,
          position.z + (rowStep * CELL_SIZE) / 2,
          columnStep === 0,
        ),
      )
  }

  function buildFlowerBed(cell, position) {
    const { id, height } = bedPlants[cell % bedPlants.length]
    const plant = buildProp(id, { height })
    plant.position.set(position.x, 0, position.z)
    plant.rotation.y = cell * 1.3
    return plant
  }

  function buildHoleFountain() {
    const holeCells = maze.inside
      .map((isInside, cell) => (isInside ? null : cell))
      .filter((cell) => cell !== null && sidesOf(cell, maze.columns, maze.rows).every(({ neighbor }) => neighbor !== null))
    if (holeCells.length === 0) return []
    const middle = holeCells
      .reduce((sum, cell) => sum.add(cellPosition(cell)), new THREE.Vector3())
      .divideScalar(holeCells.length)
    const fountain = buildProp('fountain', { height: HOLE_FOUNTAIN_HEIGHT })
    fountain.position.set(middle.x, 0, middle.z)
    return [fountain]
  }

  function buildGarden() {
    const sideReach = (maze.columns * CELL_SIZE) / 2 + GARDEN_GAP
    const backReach = (maze.rows * CELL_SIZE) / 2 + GARDEN_GAP
    const garden = buildProps([
      { id: 'gardenArch', height: 2.6, z: -backReach - 0.3 },
      { id: 'fountain', height: 2.4, z: -backReach - 4.2 },
      { id: 'bench', height: 0.95, x: -3.4, z: -backReach - 3 },
      { id: 'bench', height: 0.95, x: 3.4, z: -backReach - 3 },
      { id: 'lampPost', height: 2.5, x: -5.4, z: -backReach - 3.4 },
      { id: 'lampPost', height: 2.5, x: 5.4, z: -backReach - 3.4 },
      { id: 'flowerPot', height: 0.85, x: -sideReach - 0.2, z: backReach + 0.2 },
      { id: 'flowerPot', height: 0.85, x: sideReach + 0.2, z: backReach + 0.2 },
      { id: 'mushroom', height: 0.9, x: -sideReach - 1.6, z: 0.8 },
      { id: 'appleTree', height: 4.4, x: -sideReach - 4.2, z: -backReach - 2.4 },
      { id: 'pine', height: 5.4, x: sideReach + 4.6, z: -backReach - 3.6 },
      { id: 'pine', height: 4.6, x: -sideReach - 6.5, z: -backReach - 6 },
      { id: 'rock', span: 1.4, x: sideReach + 2.2, z: 1.4, turnDegrees: 70 },
    ])
    const tree = buildTree()
    tree.position.set(sideReach + 6, 0, -1.5)
    garden.add(tree)
    for (const [x, z] of [
      [-sideReach - 2.6, -2.2],
      [sideReach + 2.4, -backReach - 1.2],
      [-sideReach - 2.2, backReach + 2.4],
    ]) {
      const bush = buildBush(1)
      bush.position.set(x, 0, z)
      garden.add(bush)
    }
    gardenThings.splice(0, gardenThings.length, ...garden.children)
    makePlayful(stage, garden.children)
    return garden
  }

  function buildFlowersAround() {
    const halfWidth = (maze.columns * CELL_SIZE) / 2 + FLOWER_GAP
    const halfDepth = (maze.rows * CELL_SIZE) / 2 + FLOWER_GAP
    return buildMeadowPlants({
      flowerCount: FLOWER_COUNT,
      area: {
        minX: -halfWidth - FLOWER_RING_WIDTH,
        maxX: halfWidth + FLOWER_RING_WIDTH,
        minZ: -halfDepth - FLOWER_RING_WIDTH,
        maxZ: halfDepth + FLOWER_RING_WIDTH,
      },
      keepClear: [{ minX: -halfWidth, maxX: halfWidth, minZ: -halfDepth, maxZ: halfDepth }],
    })
  }

  function needsWall(cell, neighbor) {
    if (neighbor === null || !maze.inside[neighbor]) return true
    if (maze.links[neighbor].length === 0) return true
    return neighbor > cell && !maze.links[cell].includes(neighbor)
  }

  function openExits() {
    const here = trail.at(-1)
    const cameFrom = trail.at(-2)
    return maze.links[here].filter((exit) => exit !== cameFrom && !closedExits.has(exitKey(here, exit)))
  }

  async function followCorridor() {
    for (;;) {
      if (trail.at(-1) === maze.goal) return eatFood()
      const exits = openExits()
      if (exits.length === 0) return turnBackFromDeadEnd()
      if (exits.length > 1) return offerExits(exits)
      await stepTo(exits[0])
      trail.push(exits[0])
    }
  }

  function offerExits(exits) {
    const here = cellPosition(trail.at(-1))
    arrows = exits.map((exit) => {
      const arrow = buildArrow()
      const there = cellPosition(exit)
      arrow.position.set(there.x, ARROW_HEIGHT, there.z)
      arrow.rotation.y = headingBetween(here, there)
      arrow.userData.exit = exit
      mazeScene.add(arrow)
      stage.makeTappable(arrow, () => takeExit(exit), { radius: ARROW_HIT_RADIUS })
      return arrow
    })
  }

  function hopHelpfulArrows() {
    const nextCell = maze.stepTowardGoal.get(trail.at(-1))
    const rightArrows = arrows.filter((arrow) => arrow.userData.exit === nextCell)
    const helpfulArrows = rightArrows.length > 0 ? rightArrows : arrows
    helpfulArrows.forEach((arrow) => hop(stage, arrow, { height: 0.5, duration: 0.4 }))
  }

  function removeArrows() {
    arrows.forEach((arrow) => stage.discard(arrow))
    arrows = []
  }

  async function takeExit(exit) {
    const here = trail.at(-1)
    helper.hit()
    removeArrows()
    playSound('pop')
    if (maze.stepTowardGoal.get(here) === exit) progress.reward()
    await stepTo(exit)
    trail.push(exit)
    followCorridor()
  }

  async function stepTo(cell) {
    const from = animal.position.clone()
    const to = cellPosition(cell)
    animal.rotation.y = headingBetween(from, to)
    await stage.tween({
      duration: STEP_SECONDS,
      update: (progressShare) => {
        animal.position.lerpVectors(from, to, progressShare)
        animal.position.y = FLOOR_THICKNESS + Math.sin(progressShare * Math.PI) * STEP_HOP_HEIGHT
      },
    })
  }

  async function turnBackFromDeadEnd() {
    playSound('nudge')
    showCaption({ icon: '🚧', text: tryAnotherWayText })
    say(tryAnotherWayVoiceKey)
    await shakeHead()
    while (openExits().length === 0) {
      const leftCell = trail.pop()
      await stepTo(trail.at(-1))
      closedExits.add(exitKey(trail.at(-1), leftCell))
    }
    showTask()
    offerExits(openExits())
  }

  function shakeHead() {
    const heading = animal.rotation.y
    return stage.tween({
      duration: 0.7,
      update: (progressShare) => {
        animal.rotation.y = heading + Math.sin(progressShare * Math.PI * 4) * 0.55 * (1 - progressShare)
      },
    })
  }

  async function eatFood() {
    const eatenFood = food
    const starsPosition = cellPosition(maze.goal).setY(1.2)
    const praiseIndex = Math.floor(Math.random() * praiseWords.length)
    food = null
    helper.done()
    playSound('munch')
    scaleTo(stage, eatenFood, 0, { duration: 0.35, ease: easeInQuad })
    await hop(stage, animal, { height: 0.3, duration: 0.4 })
    playSound('chime')
    playSound(pair.animalId)
    burstStars(stage, starsPosition)
    progress.reward()
    collectAnimal(pair.animalId)
    showCaption({ picture: animalPictureAddress(pair.animalId), text: praiseWords[praiseIndex] })
    say(`praise-${praiseIndex}`)
    hop(stage, animal, { height: 0.7, duration: 0.6 })
    await stage.wait(1.8)
    await scaleTo(stage, animal, 0, { duration: 0.3, ease: easeInQuad })
    stage.discard(mazeScene)
    const newLevel = progress.takeLevelUp()
    if (newLevel) await announceLevel(stage, newLevel, starsPosition)
    playMaze()
  }
}

function exitKey(from, to) {
  return `${from}>${to}`
}

function headingBetween(from, to) {
  return Math.atan2(to.x - from.x, to.z - from.z)
}

function sidesOf(cell, columns, rows) {
  const column = cell % columns
  const row = Math.floor(cell / columns)
  const steps = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]
  return steps.map(([columnStep, rowStep]) => {
    const nextColumn = column + columnStep
    const nextRow = row + rowStep
    const isInside = nextColumn >= 0 && nextColumn < columns && nextRow >= 0 && nextRow < rows
    return { columnStep, rowStep, neighbor: isInside ? nextRow * columns + nextColumn : null }
  })
}

function adjacentCells(cell, columns, rows) {
  return sidesOf(cell, columns, rows)
    .map(({ neighbor }) => neighbor)
    .filter((neighbor) => neighbor !== null)
}

function emptyLinks(cellCount) {
  return Array.from({ length: cellCount }, () => [])
}

function link(links, first, second) {
  links[first].push(second)
  links[second].push(first)
}

function carvePassages(columns, rows, inside) {
  const links = emptyLinks(columns * rows)
  const firstCell = pickRandom(inside.flatMap((isInside, cell) => (isInside ? [cell] : [])))
  const visited = new Set([firstCell])
  const carvingTrail = [firstCell]
  while (carvingTrail.length > 0) {
    const cell = carvingTrail.at(-1)
    const unvisited = adjacentCells(cell, columns, rows).filter((neighbor) => inside[neighbor] && !visited.has(neighbor))
    if (unvisited.length === 0) {
      carvingTrail.pop()
      continue
    }
    const next = pickRandom(unvisited)
    link(links, cell, next)
    visited.add(next)
    carvingTrail.push(next)
  }
  return links
}

function stepsToward(goal, links) {
  const stepTowardGoal = new Map([[goal, null]])
  const queue = [goal]
  for (const cell of queue) {
    for (const neighbor of links[cell]) {
      if (stepTowardGoal.has(neighbor)) continue
      stepTowardGoal.set(neighbor, cell)
      queue.push(neighbor)
    }
  }
  return stepTowardGoal
}

function routeFrom(start, stepTowardGoal) {
  const route = [start]
  while (stepTowardGoal.get(route.at(-1)) !== null) route.push(stepTowardGoal.get(route.at(-1)))
  return route
}

function listRoutes(links) {
  const cells = links.flatMap((cellLinks, cell) => (cellLinks.length > 0 ? [cell] : []))
  const deadEnds = cells.filter((cell) => links[cell].length === 1)
  return deadEnds.flatMap((goal) => {
    const stepTowardGoal = stepsToward(goal, links)
    return cells
      .filter((start) => start !== goal)
      .map((start) => {
        const route = routeFrom(start, stepTowardGoal)
        const junctions = route.filter(
          (cell) => cell !== goal && links[cell].some((neighbor) => !route.includes(neighbor)),
        )
        return { route, junctions }
      })
  })
}

function pickRoute(links, fewestChoices) {
  const routes = listRoutes(links).filter(({ junctions }) => junctions.length >= fewestChoices)
  if (routes.length === 0) return null
  const longestLength = Math.max(...routes.map(({ route }) => route.length))
  return pickRandom(routes.filter(({ route }) => route.length >= longestLength * LONG_ROUTE_SHARE))
}

function deepestCorridor(entrance, cameFrom, links) {
  const deeperCorridors = links[entrance]
    .filter((neighbor) => neighbor !== cameFrom)
    .map((neighbor) => deepestCorridor(neighbor, entrance, links))
  const deepest = deeperCorridors.reduce(
    (longest, corridor) => (corridor.length > longest.length ? corridor : longest),
    [],
  )
  return [entrance, ...deepest]
}

function keepRouteWithDeadEnds(links, { route, junctions }, level) {
  const keptLinks = emptyLinks(links.length)
  const choiceCount = Math.min(
    junctions.length,
    level.fewestChoices + Math.floor(Math.random() * (level.mostChoices - level.fewestChoices + 1)),
  )
  route.slice(1).forEach((cell, index) => link(keptLinks, route[index], cell))
  for (const junction of shuffled(junctions).slice(0, choiceCount)) {
    const entrance = pickRandom(links[junction].filter((neighbor) => !route.includes(neighbor)))
    const deadEnd = deepestCorridor(entrance, junction, links).slice(0, level.longestDeadEnd)
    deadEnd.forEach((cell, index) => link(keptLinks, index === 0 ? junction : deadEnd[index - 1], cell))
  }
  return keptLinks
}

function planMaze(level, isPortrait) {
  const columns = isPortrait ? level.shortSide : level.longSide
  const rows = isPortrait ? level.longSide : level.shortSide
  const inside = Array.from({ length: columns * rows }, (_, cell) =>
    mazeShapes[level.shape](cell % columns, Math.floor(cell / columns), columns, rows),
  )
  for (let attempt = 0; ; attempt++) {
    const passages = carvePassages(columns, rows, inside)
    const fewestChoices = attempt < MAZE_PLAN_ATTEMPTS ? level.fewestChoices : 0
    const chosen = pickRoute(passages, fewestChoices)
    if (!chosen) continue
    const links = keepRouteWithDeadEnds(passages, chosen, level)
    const goal = chosen.route.at(-1)
    return { columns, rows, inside, links, start: chosen.route[0], goal, stepTowardGoal: stepsToward(goal, links) }
  }
}

function buildWalker(animalId) {
  const walker = buildAnimal(animalId)
  walker.userData.walkingScale = ANIMAL_HEIGHT / walker.userData.height
  walker.scale.setScalar(0.001)
  return walker
}

function shadeTowardRoot(shape) {
  const root = new THREE.Color(HEDGE_ROOT_SHADE)
  const tint = new THREE.Color()
  const { position } = shape.attributes
  const tints = []
  for (let index = 0; index < position.count; index++) {
    const lift = THREE.MathUtils.clamp(position.getY(index) / HEDGE_HEIGHT + 0.5, 0, 1)
    tint.lerpColors(root, new THREE.Color('#ffffff'), lift)
    tints.push(tint.r, tint.g, tint.b)
  }
  shape.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3))
  return shape
}

function createHedgeMaker() {
  const leaves = createTilingTexture('hedge')
  const material = new THREE.MeshStandardMaterial({
    map: leaves,
    vertexColors: true,
    roughness: 0.95,
    emissive: '#ffffff',
    emissiveMap: leaves,
    emissiveIntensity: HEDGE_GLOW,
  })
  const buildShade = createShadeMaker()

  function buildHedgePart(width, height, depth, x, z) {
    const shape = new RoundedBoxGeometry(width, height, depth, 2, HEDGE_ROUNDING)
    const hedgePart = new THREE.Mesh(shadeTowardRoot(drapeTexture(shape, HEDGE_TILE_SIZE, x, z)), material)
    hedgePart.position.set(x, FLOOR_THICKNESS + height / 2, z)
    return hedgePart
  }

  return {
    buildWall(x, z, runsAcross) {
      const length = CELL_SIZE + HEDGE_THICKNESS
      const width = runsAcross ? length : HEDGE_THICKNESS
      const depth = runsAcross ? HEDGE_THICKNESS : length
      const wall = new THREE.Group()
      wall.add(
        buildHedgePart(width, HEDGE_HEIGHT, depth, x, z),
        buildShade(
          width + SHADE_SPREAD * 2,
          depth + SHADE_SPREAD * 2,
          x + SHADE_SHIFT.x,
          FLOOR_THICKNESS,
          z + SHADE_SHIFT.z,
        ),
      )
      return wall
    },
  }
}

function buildArrow() {
  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(0.88, 32),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false }),
  )
  const pointer = buildObject('arrow', { span: ARROW_SPAN, anchor: 'center', upright: true })
  const arrow = new THREE.Group()
  glow.rotation.x = -Math.PI / 2
  glow.position.y = -0.13
  pointer.rotation.set(-Math.PI / 2, 0, Math.PI)
  arrow.add(glow, pointer)
  return arrow
}
