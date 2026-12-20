import * as THREE from 'three'
import { animalIds, animalPictureAddress, buildAnimal, showHappy } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { collectAnimal } from '../kit/collection.js'
import { createHelper } from '../kit/hints.js'
import { hop, wobble } from '../kit/motions.js'
import { buildObject } from '../kit/objects.js'
import { pickRandom, pickRandomExcept } from '../kit/parts.js'
import { buildProps, keepViewClear, makePlayful, prepareGrowth } from '../kit/props.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import {
  buildBush,
  buildCloud,
  buildFence,
  buildLandscape,
  buildMeadowPlants,
  buildPond,
  buildSun,
  buildTree,
  paintSky,
} from '../kit/scenery.js'
import { boxCorners } from '../kit/stage.js'
import { burstStars, floatHearts } from '../kit/stars.js'
import { animalWords, highestGameLevel, praiseWords } from '../strings.js'

const POINTS_PER_LEVEL = 4
const PORTRAIT_HERD_LIMIT = 6
const HURRY_SPEED_FACTOR = 3.5
const TURN_SPEED = 6
const GAIT_SPEED = 9
const GAIT_HEIGHT = 0.1
const ARRIVAL_DISTANCE = 0.05
const DESTINATION_ATTEMPTS = 12
const PERSONAL_SPACE = 2.1
const BODY_SPACE = 1.5
const SIDESTEP_SHARE = 0.6
const LONGEST_WALK_SECONDS = 7
const CLOUD_SPEED = 0.35
const CLOUD_WRAP_DISTANCE = 24
const BARN_HEIGHT = 4.6
const VIEW_DIRECTION = new THREE.Vector3(0, 0.5, 1)
const FIELD_EDGE = 1
const TALLEST_ANIMAL = 2.8
const PORTRAIT_TOP_BAND_PIXELS = 165
const LANDSCAPE_TOP_BAND_PIXELS = 100
const VIEW_BOTTOM_SHARE = 0.02
const FLOWER_COUNT = 30
const TURN_TO_VIEWER_SECONDS = 0.25

const levels = [
  { herdSize: 3, walkSpeed: 0.8 },
  { herdSize: 4, walkSpeed: 0.9 },
  { herdSize: 5, walkSpeed: 1.0 },
  { herdSize: 6, walkSpeed: 1.05 },
  { herdSize: 7, walkSpeed: 1.1 },
  { herdSize: 8, walkSpeed: 1.1 },
].slice(0, highestGameLevel)

const landscapeField = {
  halfWidth: 5,
  farDepth: -3.4,
  nearDepth: 3.2,
}

const flowerArea = { minX: -13, maxX: 13, minZ: -5.2, maxZ: 8 }
const fenceRuns = [
  [
    [-17, -1.5],
    [-17, -5.6],
    [-2.4, -5.6],
  ],
  [
    [2.4, -5.6],
    [17, -5.6],
    [17, -1.5],
  ],
]
const treePlaces = [
  [-16.5, -9],
  [15.5, -15],
]
const bushPlaces = [
  [-10, -6.4],
  [12.5, -6.3],
  [-11.5, 7.2],
  [11.5, 7.6],
]
const pondPlace = { x: 13.2, z: -10.6, radius: 2.3 }
const growingProps = [
  { id: 'sunflower', height: 1.7, x: -10.2, z: -6.3 },
  { id: 'hayBale', height: 1.1, x: -2.9, z: -6.9, turnDegrees: 40 },
  { id: 'flowerPot', height: 0.9, x: 7.2, z: -6 },
  { id: 'mushroom', height: 0.8, x: -8.4, z: 6.2 },
  { id: 'appleTree', height: 4.2, x: 19, z: -3.6 },
]
const farmProps = [
  { id: 'windmill', height: 8, x: -11.5, z: -13.5, turnDegrees: 25 },
  { id: 'well', height: 2.5, x: -6.6, z: -8, turnDegrees: 20 },
  { id: 'tractor', height: 2, x: 8.4, z: -8.4, turnDegrees: -60 },
  { id: 'hayBale', height: 1.15, x: 4.2, z: -7.1, turnDegrees: 15 },
  { id: 'hayBale', height: 1.15, x: 5.5, z: -7.6, turnDegrees: 100 },
  { id: 'hayBale', height: 1.05, x: -3.9, z: -7.3, turnDegrees: 70 },
  { id: 'appleTree', height: 4.4, x: -15, z: -4 },
  { id: 'appleTree', height: 4.8, x: 14.6, z: -6.6 },
  { id: 'pine', height: 6, x: -19, z: -14 },
  { id: 'pine', height: 5.2, x: 20, z: -10 },
  { id: 'pine', height: 6.6, x: 6, z: -17 },
  { id: 'sunflower', height: 1.6, x: -13.4, z: -6.2 },
  { id: 'sunflower', height: 1.8, x: -12.3, z: -6.3 },
  { id: 'sunflower', height: 1.5, x: -11.3, z: -6.2 },
  { id: 'rock', span: 1.6, x: 16.2, z: -9.2, turnDegrees: 80 },
  { id: 'rock', span: 1.3, x: -9.6, z: 8.6, turnDegrees: 200 },
  { id: 'mushroom', height: 0.7, x: 9.4, z: 8.8 },
]

const portraitField = {
  halfWidth: 2.5,
  farDepth: -4.6,
  nearDepth: 4.6,
}

export function startFarm(stage) {
  const progress = createProgress({ highestLevel: levels.length, pointsPerLevel: POINTS_PER_LEVEL })
  const herd = new Map()
  const helper = createHelper(stage)
  const clouds = [buildCloud(), buildCloud()]
  let field = landscapeField
  let wantedAnimalId = null
  let lastWantedAnimalId = null

  paintSky(stage)
  const scenery = buildProps(farmProps)
  scenery.add(buildBarn())
  scenery.add(...treePlaces.map(([x, z]) => placed(buildTree(), x, 0, z)))
  scenery.add(...bushPlaces.map(([x, z]) => placed(buildBush(1.1), x, 0, z)))
  keepViewClear(stage, scenery.children)
  makePlayful(stage, scenery.children)
  prepareGrowth(stage, growingProps)
  stage.root.add(buildLandscape({ stage }), scenery, buildMeadowPlants({ stage, flowerCount: FLOWER_COUNT, area: flowerArea }))
  stage.root.add(...fenceRuns.map(buildFence), placed(buildPond(pondPlace.radius), pondPlace.x, 0, pondPlace.z))
  stage.root.add(placed(buildSun(), -9, 10, -18))
  stage.root.add(placed(clouds[0], 6, 9, -16), placed(clouds[1], -12, 11, -20))

  frameField()
  stage.onResize(() => {
    frameField()
    herd.forEach((walker) => !walker.isLeaving && chooseDestination(walker))
  })
  stage.onFrame(moveEverything)
  fillHerd()
  askForNextAnimal()

  function frameField() {
    field = stage.isPortrait() ? portraitField : landscapeField
    const reach = field.halfWidth + FIELD_EDGE
    const corners = boxCorners([-reach, 0, field.farDepth], [reach, TALLEST_ANIMAL, field.nearDepth + FIELD_EDGE])
    const topBandPixels = stage.isPortrait() ? PORTRAIT_TOP_BAND_PIXELS : LANDSCAPE_TOP_BAND_PIXELS
    stage.frameAround(corners, VIEW_DIRECTION, {
      top: topBandPixels / Math.max(stage.canvas.clientHeight, 1),
      bottom: VIEW_BOTTOM_SHARE,
    })
  }

  function currentLevel() {
    return levels[progress.level - 1]
  }

  function wantedHerdSize() {
    const herdSize = currentLevel().herdSize
    return stage.isPortrait() ? Math.min(herdSize, PORTRAIT_HERD_LIMIT) : herdSize
  }

  function stayingWalkers() {
    return [...herd.values()].filter((walker) => !walker.isLeaving)
  }

  function fillHerd() {
    while (stayingWalkers().length < wantedHerdSize()) bringNewAnimal()
  }

  function bringNewAnimal() {
    const presentAnimalIds = [...herd.values()].map((walker) => walker.animalId)
    const animalId = pickRandom(animalIds.filter((id) => !presentAnimalIds.includes(id)))
    const animal = buildAnimal(animalId)
    const walker = {
      animal,
      animalId,
      destination: new THREE.Vector3(),
      restSeconds: 0,
      walkSeconds: 0,
      gaitPhase: Math.random() * Math.PI,
      isEntering: true,
      isLeaving: false,
      isCelebrating: false,
      busyCount: 0,
    }
    animal.userData.restingHeight = 0
    herd.set(animal, walker)
    stage.root.add(animal)
    stage.makeTappable(animal, handleAnimalTap, {
      radius: Math.max(0.95, 1.15 * animal.userData.size),
      height: 0.9 * animal.userData.size,
    })
    chooseDestination(walker)
    const entrySide = walker.destination.x < 0 ? -1 : 1
    animal.position.set(entrySide * offscreenDistance(), 0, walker.destination.z)
    animal.rotation.y = (-entrySide * Math.PI) / 2
  }

  function offscreenDistance() {
    return stage.visibleSize.width / 2 + 2
  }

  function randomDepth() {
    return field.farDepth + Math.random() * (field.nearDepth - field.farDepth)
  }

  function randomFieldPoint() {
    return new THREE.Vector3((Math.random() * 2 - 1) * field.halfWidth, 0, randomDepth())
  }

  function chooseDestination(walker) {
    const otherDestinations = stayingWalkers()
      .filter((other) => other !== walker)
      .map((other) => other.destination)
    const freeSpaceAround = (point) =>
      Math.min(...otherDestinations.map((destination) => destination.distanceTo(point)), Infinity)
    const candidates = Array.from({ length: DESTINATION_ATTEMPTS }, randomFieldPoint)
    const roomiest = candidates.reduce((best, candidate) =>
      freeSpaceAround(candidate) > freeSpaceAround(best) ? candidate : best,
    )
    walker.destination.copy(roomiest)
    walker.restSeconds = 1.5 + Math.random() * 3
    walker.walkSeconds = 0
  }

  function sendAway(walker) {
    const exitSide = walker.animal.position.x < 0 ? -1 : 1
    walker.isLeaving = true
    walker.destination.set(exitSide * offscreenDistance(), 0, walker.animal.position.z)
    stage.removeTappable(walker.animal)
  }

  function moveEverything(deltaSeconds, elapsedSeconds) {
    for (const cloud of clouds) {
      cloud.position.x += CLOUD_SPEED * deltaSeconds
      if (cloud.position.x > CLOUD_WRAP_DISTANCE) cloud.position.x = -CLOUD_WRAP_DISTANCE
    }
    herd.forEach((walker) => moveWalker(walker, deltaSeconds, elapsedSeconds))
    keepAnimalsApart()
  }

  function keepAnimalsApart() {
    const walkers = [...herd.values()]
    for (const [index, walker] of walkers.entries()) {
      for (const neighbour of walkers.slice(index + 1)) {
        pushApart(walker, neighbour)
      }
    }
  }

  function isBusy(walker) {
    return walker.busyCount > 0
  }

  function isPassingThrough(walker) {
    return walker.isEntering || walker.isLeaving
  }

  function pushApart(walker, neighbour) {
    const offsetX = neighbour.animal.position.x - walker.animal.position.x
    const offsetZ = neighbour.animal.position.z - walker.animal.position.z
    const distance = Math.hypot(offsetX, offsetZ) || 0.001
    const isPassing = isPassingThrough(walker) || isPassingThrough(neighbour)
    const space = isPassing ? BODY_SPACE : PERSONAL_SPACE
    const neededSpace = (space * (walker.animal.userData.size + neighbour.animal.userData.size)) / 2
    if (distance >= neededSpace) return
    const overlap = (neededSpace - distance) / distance
    const sidestep = isPassing ? SIDESTEP_SHARE : 0
    const pushX = (offsetX - offsetZ * sidestep) * overlap
    const pushZ = (offsetZ + offsetX * sidestep) * overlap
    const walkerShare = isBusy(walker) ? 0 : isBusy(neighbour) ? 1 : 0.5
    walker.animal.position.x -= pushX * walkerShare
    walker.animal.position.z -= pushZ * walkerShare
    neighbour.animal.position.x += pushX * (1 - walkerShare)
    neighbour.animal.position.z += pushZ * (1 - walkerShare)
  }

  function moveWalker(walker, deltaSeconds, elapsedSeconds) {
    if (isBusy(walker) && !walker.isEntering) return
    const { animal, destination } = walker
    const offsetX = destination.x - animal.position.x
    const offsetZ = destination.z - animal.position.z
    const distance = Math.hypot(offsetX, offsetZ)

    if (distance > ARRIVAL_DISTANCE) {
      const isInHurry = walker.isLeaving || walker.isEntering
      const speed = currentLevel().walkSpeed * (isInHurry ? HURRY_SPEED_FACTOR : 1)
      const stepLength = Math.min(distance, speed * deltaSeconds)
      animal.position.x += (offsetX / distance) * stepLength
      animal.position.z += (offsetZ / distance) * stepLength
      if (!isBusy(walker)) {
        animal.position.y = Math.abs(Math.sin(elapsedSeconds * GAIT_SPEED + walker.gaitPhase)) * GAIT_HEIGHT
      }
      turnToward(animal, Math.atan2(offsetX, offsetZ), deltaSeconds)
      walker.walkSeconds += deltaSeconds
      if (walker.walkSeconds > LONGEST_WALK_SECONDS && !isInHurry) chooseDestination(walker)
      return
    }

    if (walker.isLeaving) {
      herd.delete(animal)
      stage.discard(animal)
      return
    }
    walker.isEntering = false
    if (isBusy(walker)) return
    animal.position.y = 0
    turnToward(animal, 0, deltaSeconds)
    walker.restSeconds -= deltaSeconds
    if (walker.restSeconds <= 0) chooseDestination(walker)
  }

  function turnToward(animal, heading, deltaSeconds) {
    const turn = Math.atan2(Math.sin(heading - animal.rotation.y), Math.cos(heading - animal.rotation.y))
    animal.rotation.y += turn * Math.min(1, TURN_SPEED * deltaSeconds)
  }

  function handleAnimalTap(animal) {
    const walker = herd.get(animal)
    if (!walker || walker.isLeaving || walker.isCelebrating) return
    if (walker.animalId === wantedAnimalId) {
      celebrateFoundAnimal(walker)
      return
    }
    introduceAnimal(walker)
    if (!wantedAnimalId) return
    helper.miss()
    playSound('nudge')
    wobble(stage, animal)
    repeatQuestionSoon(wantedAnimalId)
  }

  async function introduceAnimal(walker) {
    const words = animalWords[walker.animalId]
    playSound(walker.animalId)
    say(`animal-${walker.animalId}`)
    showCaption({ picture: animalPictureAddress(walker.animalId), text: `${words.name}! ${words.call}` })
    await hopInPlace(walker, { height: 0.6, duration: 0.45 })
  }

  function turnToViewer(animal) {
    const offset = stage.camera.position.clone().sub(animal.position)
    const heading = Math.atan2(offset.x, offset.z)
    const firstHeading = animal.rotation.y
    const turn = Math.atan2(Math.sin(heading - firstHeading), Math.cos(heading - firstHeading))
    return stage.tween({
      duration: TURN_TO_VIEWER_SECONDS,
      update: (progress) => {
        animal.rotation.y = firstHeading + turn * progress
      },
    })
  }

  async function hopInPlace(walker, hopShape) {
    walker.busyCount += 1
    await hop(stage, walker.animal, hopShape)
    walker.busyCount -= 1
  }

  async function celebrateFoundAnimal(walker) {
    const praiseIndex = Math.floor(Math.random() * praiseWords.length)
    wantedAnimalId = null
    helper.done()
    progress.reward()
    collectAnimal(walker.animalId)
    playSound('chime')
    playSound(walker.animalId)
    say(`praise-${praiseIndex}`)
    burstStars(stage, walker.animal.position.clone().setY(1.4))
    showCaption({ picture: animalPictureAddress(walker.animalId), text: praiseWords[praiseIndex] })
    walker.isCelebrating = true
    walker.busyCount += 1
    await turnToViewer(walker.animal)
    showHappy(walker.animal, true)
    floatHearts(stage, walker.animal.position.clone().setY(walker.animal.userData.height))
    await hop(stage, walker.animal, { height: 1.1, duration: 0.55 })
    await hop(stage, walker.animal, { height: 0.6, duration: 0.4 })
    await stage.wait(0.9)
    showHappy(walker.animal, false)
    walker.busyCount -= 1
    sendAway(walker)

    const newLevel = progress.takeLevelUp()
    if (newLevel) await announceLevel(stage, newLevel, new THREE.Vector3(0, 2, 0))
    fillHerd()
    askForNextAnimal()
  }

  async function askForNextAnimal() {
    await stage.wait(1.5)
    while (stayingWalkers().some((walker) => walker.isEntering)) await stage.wait(0.3)
    const candidateIds = stayingWalkers().map((walker) => walker.animalId)
    wantedAnimalId = pickRandomExcept(candidateIds, lastWantedAnimalId)
    lastWantedAnimalId = wantedAnimalId
    showQuestion()
    helper.ask({ repeat: showQuestion, showHint: hopWantedAnimal })
  }

  function hopWantedAnimal() {
    const wantedWalker = stayingWalkers().find((walker) => walker.animalId === wantedAnimalId && !isBusy(walker))
    if (wantedWalker) hopInPlace(wantedWalker, { height: 0.5, duration: 0.4 })
  }

  async function repeatQuestionSoon(askedAnimalId) {
    await stage.wait(1.8)
    if (wantedAnimalId === askedAnimalId) showQuestion()
  }

  function showQuestion() {
    const words = animalWords[wantedAnimalId]
    say(`find-animal-${wantedAnimalId}`)
    showCaption({ picture: animalPictureAddress(wantedAnimalId), text: words.question })
  }
}

function placed(object, x, y, z) {
  object.position.set(x, y, z)
  return object
}

function buildBarn() {
  return placed(buildObject('barn', { height: BARN_HEIGHT }), 0, 0, -9)
}
