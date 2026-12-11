import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { animalIds, animalPictureAddress, buildAnimal } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { hop, scaleTo, easeInQuad } from '../kit/motions.js'
import { buildObject, objectPictureAddress } from '../kit/objects.js'
import { sphere, pickRandom, pickRandomExcept, shuffled } from '../kit/parts.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { buildGround, buildMeadowPlants, paintSky } from '../kit/scenery.js'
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
const HEDGE_THICKNESS = 0.46
const HEDGE_HEIGHT = 0.6
const HEDGE_ROUNDING = 0.21
const HEDGE_SINK = 0.24
const HEDGE_END_GAP = 0.12
const HEDGE_TILE_SIZE = 1.9
const HEDGE_TINT = '#d9efcf'
const POST_RADIUS = 0.37
const POST_TOP = 0.84
const BLOCK_GAP = 0.08
const BLOCK_HEIGHT = 0.78
const BLOCK_ROUNDING = 0.34
const BLOCK_FLOWER_HEIGHT = 0.75
const BLOCK_FLOWER_IDS = ['daisies', 'tulips', 'pinkFlowers']
const SHADE_SPREAD = 0.36
const SHADE_SHIFT = { x: -0.07, z: -0.1 }
const FLOWER_COUNT = 18
const FLOWER_RING_WIDTH = 5
const FLOWER_GAP = 1
const ANIMAL_HEIGHT = 1.3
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

const FLOOR_COLORS = ['#fff3cf', '#f5e2ad']
const GOAL_FLOOR_COLOR = '#ffd54f'
const PATH_TILE_SIZE = 2
const ARROW_SPAN = 1.25

const levels = [
  { longSide: 2, shortSide: 2, fewestChoices: 1, mostChoices: 1, longestDeadEnd: 1 },
  { longSide: 3, shortSide: 2, fewestChoices: 1, mostChoices: 2, longestDeadEnd: 2 },
  { longSide: 3, shortSide: 3, fewestChoices: 1, mostChoices: 2, longestDeadEnd: 2 },
  { longSide: 4, shortSide: 3, fewestChoices: 2, mostChoices: 3, longestDeadEnd: 3 },
  { longSide: 5, shortSide: 4, fewestChoices: 2, mostChoices: 4, longestDeadEnd: 3 },
  { longSide: 6, shortSide: 5, fewestChoices: 3, mostChoices: 5, longestDeadEnd: 4 },
]

export function startMaze(stage) {
  const progress = createProgress({ highestLevel: HIGHEST_LEVEL, pointsPerLevel: POINTS_PER_LEVEL })
  const playablePairs = mazePairs.filter(({ animalId }) => animalIds.includes(animalId))
  let pair = null
  let maze = null
  let mazeScene = null
  let animal = null
  let food = null
  let arrows = []
  let trail = []
  let closedExits = new Set()

  paintSky(stage)
  stage.root.add(buildGround())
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
      ...corners.map(([x, z]) => new THREE.Vector3(x, POST_TOP, z)),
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
    showTask()
    say(leadVoiceKey(pair))
    await scaleTo(stage, animal, animal.userData.walkingScale)
    await stage.wait(0.5)
    followCorridor()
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
      if (maze.links[cell].length === 0) {
        mazeScene.add(hedges.buildBlock(position.x, position.z, BLOCK_FLOWER_IDS[cell % BLOCK_FLOWER_IDS.length]))
        continue
      }
      mazeScene.add(buildFloorTile(cell, position, pathTexture), ...buildWallsAround(cell, position, hedges))
    }
    mazeScene.add(...hedges.buildPosts())
    mazeScene.add(buildFlowersAround())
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
    if (neighbor === null) return true
    const neighborIsOpen = maze.links[neighbor].length > 0
    return neighborIsOpen && neighbor > cell && !maze.links[cell].includes(neighbor)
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
      mazeScene.add(arrow)
      stage.makeTappable(arrow, () => takeExit(exit), { radius: ARROW_HIT_RADIUS })
      return arrow
    })
  }

  function removeArrows() {
    arrows.forEach((arrow) => stage.discard(arrow))
    arrows = []
  }

  async function takeExit(exit) {
    const here = trail.at(-1)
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
    progress.penalize()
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
    playSound('munch')
    scaleTo(stage, eatenFood, 0, { duration: 0.35, ease: easeInQuad })
    await hop(stage, animal, { height: 0.3, duration: 0.4 })
    playSound('chime')
    playSound(pair.animalId)
    burstStars(stage, starsPosition)
    progress.reward()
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

function carvePassages(columns, rows) {
  const cellCount = columns * rows
  const links = emptyLinks(cellCount)
  const firstCell = Math.floor(Math.random() * cellCount)
  const visited = new Set([firstCell])
  const carvingTrail = [firstCell]
  while (carvingTrail.length > 0) {
    const cell = carvingTrail.at(-1)
    const unvisited = adjacentCells(cell, columns, rows).filter((neighbor) => !visited.has(neighbor))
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
  const cells = links.map((_, cell) => cell)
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
  for (let attempt = 0; ; attempt++) {
    const passages = carvePassages(columns, rows)
    const fewestChoices = attempt < MAZE_PLAN_ATTEMPTS ? level.fewestChoices : 0
    const chosen = pickRoute(passages, fewestChoices)
    if (!chosen) continue
    const links = keepRouteWithDeadEnds(passages, chosen, level)
    const goal = chosen.route.at(-1)
    return { columns, rows, links, start: chosen.route[0], goal, stepTowardGoal: stepsToward(goal, links) }
  }
}

function buildWalker(animalId) {
  const walker = buildAnimal(animalId)
  walker.userData.walkingScale = ANIMAL_HEIGHT / walker.userData.height
  walker.scale.setScalar(0.001)
  return walker
}

function createHedgeMaker() {
  const leaves = createTilingTexture('hedge')
  const material = new THREE.MeshStandardMaterial({ map: leaves, color: HEDGE_TINT, roughness: 0.85 })
  const buildShade = createShadeMaker()
  const postPlaces = new Map()

  function buildLeafyPart(geometry, x, y, z) {
    const leafyPart = new THREE.Mesh(drapeTexture(geometry, HEDGE_TILE_SIZE, x, z), material)
    leafyPart.position.set(x, y, z)
    return leafyPart
  }

  function buildShadeUnder(width, depth, x, z) {
    return buildShade(
      width + SHADE_SPREAD * 2,
      depth + SHADE_SPREAD * 2,
      x + SHADE_SHIFT.x,
      FLOOR_THICKNESS,
      z + SHADE_SHIFT.z,
    )
  }

  function rememberPost(x, z) {
    postPlaces.set(`${Math.round(x * 2)},${Math.round(z * 2)}`, { x, z })
  }

  return {
    buildWall(x, z, runsAcross) {
      const length = CELL_SIZE - HEDGE_END_GAP
      const width = runsAcross ? length : HEDGE_THICKNESS
      const depth = runsAcross ? HEDGE_THICKNESS : length
      const fullHeight = HEDGE_HEIGHT + HEDGE_SINK
      const wall = new THREE.Group()
      wall.add(
        buildLeafyPart(
          new RoundedBoxGeometry(width, fullHeight, depth, 5, HEDGE_ROUNDING),
          x,
          HEDGE_HEIGHT - fullHeight / 2,
          z,
        ),
        buildShadeUnder(width, depth, x, z),
      )
      const reach = CELL_SIZE / 2
      rememberPost(runsAcross ? x - reach : x, runsAcross ? z : z - reach)
      rememberPost(runsAcross ? x + reach : x, runsAcross ? z : z + reach)
      return wall
    },
    buildPosts() {
      return [...postPlaces.values()].map(({ x, z }) => buildLeafyPart(sphere(POST_RADIUS), x, POST_TOP - POST_RADIUS, z))
    },
    buildBlock(x, z, flowerId) {
      const side = CELL_SIZE - BLOCK_GAP
      const fullHeight = BLOCK_HEIGHT + HEDGE_SINK
      const flowers = buildObject(flowerId, { height: BLOCK_FLOWER_HEIGHT })
      flowers.position.set(x, BLOCK_HEIGHT - 0.06, z)
      const block = new THREE.Group()
      block.add(
        buildLeafyPart(
          new RoundedBoxGeometry(side, fullHeight, side, 6, BLOCK_ROUNDING),
          x,
          BLOCK_HEIGHT - fullHeight / 2,
          z,
        ),
        buildShadeUnder(side, side, x, z),
        flowers,
      )
      return block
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
