import * as THREE from 'three'
import { animalIds, animalPictureAddress, buildAnimal } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { hop, scaleTo, easeInQuad } from '../kit/motions.js'
import { buildObject, objectPictureAddress } from '../kit/objects.js'
import { sphere, pickRandom, pickRandomExcept, shuffled } from '../kit/parts.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { buildGround, buildMeadowPlants, paintSky } from '../kit/scenery.js'
import { burstStars } from '../kit/stars.js'
import { createTilingTexture, texturedPart, tiledBox } from '../kit/textures.js'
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
const WALL_THICKNESS = 0.26
const BUSHES_IN_WALL = 4
const WALL_BUSH_RADIUS = 0.34
const BUSHES_ACROSS_HEDGE = 3
const HEDGE_BUSH_RADIUS = 0.46
const BUSH_FLATNESS = 0.82
const FLOWER_COUNT = 18
const FLOWER_RING_WIDTH = 5
const FLOWER_GAP = 1
const ANIMAL_HEIGHT = 1.3
const FOOD_SPAN = 1.2
const ARROW_HIT_RADIUS = 1
const ARROW_HEIGHT = 0.25
const STEP_SECONDS = 0.26
const STEP_HOP_HEIGHT = 0.16

const VIEW_DIRECTION = new THREE.Vector3(0, 1, 0.4)
const VIEW_DEPTH_SQUASH = 1 / VIEW_DIRECTION.length()
const VIEW_SIDE_MARGIN = 1.2
const VIEW_DEPTH_MARGIN = 1.4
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
    const topBandShare = topBandPixels / Math.max(stage.canvas.clientHeight, 1)
    const mazeHeightOnScreen = maze.rows * CELL_SIZE * VIEW_DEPTH_SQUASH + VIEW_DEPTH_MARGIN
    stage.fitView({
      target: new THREE.Vector3(),
      direction: VIEW_DIRECTION,
      width: maze.columns * CELL_SIZE + VIEW_SIDE_MARGIN,
      height: mazeHeightOnScreen / (1 - topBandShare - BOTTOM_BAND_SHARE),
    })
    const shiftOnScreen = (stage.visibleSize.height * (topBandShare - BOTTOM_BAND_SHARE)) / 2
    stage.fitView({ target: new THREE.Vector3(0, 0, -shiftOnScreen / VIEW_DEPTH_SQUASH) })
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
    const bushes = createBushMaker()
    mazeScene = new THREE.Group()
    for (let cell = 0; cell < maze.columns * maze.rows; cell++) {
      const position = cellPosition(cell)
      if (maze.links[cell].length === 0) {
        mazeScene.add(buildHedge(position, bushes))
        continue
      }
      mazeScene.add(buildFloorTile(cell, position, pathTexture), ...buildWallsAround(cell, position, bushes))
    }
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

  function buildWallsAround(cell, position, bushes) {
    return sidesOf(cell, maze.columns, maze.rows)
      .filter(({ neighbor }) => needsWall(cell, neighbor))
      .map(({ columnStep, rowStep }) => {
        const wall = new THREE.Group()
        const spacing = (CELL_SIZE + WALL_THICKNESS) / BUSHES_IN_WALL
        for (let index = 0; index < BUSHES_IN_WALL; index++) {
          const along = (index - (BUSHES_IN_WALL - 1) / 2) * spacing
          const radius = WALL_BUSH_RADIUS * (index % 2 === 0 ? 1 : 0.88)
          wall.add(bushes.build(radius, rowStep === 0 ? 0 : along, rowStep === 0 ? along : 0))
        }
        wall.position.set(position.x + (columnStep * CELL_SIZE) / 2, 0, position.z + (rowStep * CELL_SIZE) / 2)
        return wall
      })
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

function createBushMaker() {
  const leaves = createTilingTexture('hedge')
  const geometry = sphere(1)
  const material = new THREE.MeshStandardMaterial({ map: leaves, roughness: 0.9 })
  leaves.repeat.set(2, 1)
  return {
    build(radius, x, z) {
      const bush = new THREE.Mesh(geometry, material)
      bush.scale.set(radius, radius * BUSH_FLATNESS, radius)
      bush.position.set(x, radius * BUSH_FLATNESS * 0.75, z)
      bush.rotation.y = x * 1.7 + z * 2.3
      return bush
    },
  }
}

function buildHedge(position, bushes) {
  const hedge = new THREE.Group()
  const spacing = CELL_SIZE / BUSHES_ACROSS_HEDGE
  for (let row = 0; row < BUSHES_ACROSS_HEDGE; row++) {
    for (let column = 0; column < BUSHES_ACROSS_HEDGE; column++) {
      const isCentre = row === 1 && column === 1
      hedge.add(
        bushes.build(
          HEDGE_BUSH_RADIUS * (isCentre ? 1.35 : 1),
          (column - (BUSHES_ACROSS_HEDGE - 1) / 2) * spacing,
          (row - (BUSHES_ACROSS_HEDGE - 1) / 2) * spacing,
        ),
      )
    }
  }
  hedge.position.set(position.x, 0, position.z)
  return hedge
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
