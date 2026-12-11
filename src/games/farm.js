import * as THREE from 'three'
import { animalIds, animalPictureAddress, buildAnimal } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { hop, wobble } from '../kit/motions.js'
import { buildObject } from '../kit/objects.js'
import { pickRandom, pickRandomExcept } from '../kit/parts.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { buildCloud, buildMeadowPlants, buildGround, buildSun, buildTree, paintSky } from '../kit/scenery.js'
import { burstStars } from '../kit/stars.js'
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
const FLOWER_COUNT = 18

const levels = [
  { herdSize: 3, walkSpeed: 0.8 },
  { herdSize: 4, walkSpeed: 0.9 },
  { herdSize: 5, walkSpeed: 1.0 },
  { herdSize: 6, walkSpeed: 1.2 },
  { herdSize: 7, walkSpeed: 1.4 },
  { herdSize: 8, walkSpeed: 1.6 },
].slice(0, highestGameLevel)

const landscapeField = {
  halfWidth: 5,
  farDepth: -3.4,
  nearDepth: 3.2,
}

const flowerArea = { minX: -9, maxX: 9, minZ: -7, maxZ: 5 }

const portraitField = {
  halfWidth: 2.5,
  farDepth: -4.6,
  nearDepth: 4.6,
}

export function startFarm(stage) {
  const progress = createProgress({ highestLevel: levels.length, pointsPerLevel: POINTS_PER_LEVEL })
  const herd = new Map()
  const clouds = [buildCloud(), buildCloud()]
  let field = landscapeField
  let wantedAnimalId = null
  let lastWantedAnimalId = null

  paintSky(stage)
  stage.root.add(buildGround(), buildBarn(), buildMeadowPlants({ flowerCount: FLOWER_COUNT, area: flowerArea }))
  stage.root.add(placed(buildTree(), -8.5, 0, -7.5), placed(buildTree(), 8.5, 0, -8))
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
    const corners = [-1, 1].flatMap((side) => [
      new THREE.Vector3(side * reach, 0, field.nearDepth + FIELD_EDGE),
      new THREE.Vector3(side * reach, TALLEST_ANIMAL, field.farDepth),
    ])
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
      isBusy: false,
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
    walker.isBusy = false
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
    const walkers = stayingWalkers().filter((walker) => !walker.isEntering)
    for (const [index, walker] of walkers.entries()) {
      for (const neighbour of walkers.slice(index + 1)) {
        pushApart(walker.animal, neighbour.animal)
      }
    }
  }

  function pushApart(animal, neighbour) {
    const offsetX = neighbour.position.x - animal.position.x
    const offsetZ = neighbour.position.z - animal.position.z
    const distance = Math.hypot(offsetX, offsetZ) || 0.001
    const neededSpace = (PERSONAL_SPACE * (animal.userData.size + neighbour.userData.size)) / 2
    if (distance >= neededSpace) return
    const push = (neededSpace - distance) / 2 / distance
    animal.position.x -= offsetX * push
    animal.position.z -= offsetZ * push
    neighbour.position.x += offsetX * push
    neighbour.position.z += offsetZ * push
  }

  function moveWalker(walker, deltaSeconds, elapsedSeconds) {
    if (walker.isBusy) return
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
      animal.position.y = Math.abs(Math.sin(elapsedSeconds * GAIT_SPEED + walker.gaitPhase)) * GAIT_HEIGHT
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
    if (!walker || walker.isLeaving) return
    if (walker.animalId === wantedAnimalId) {
      celebrateFoundAnimal(walker)
      return
    }
    introduceAnimal(walker)
    if (!wantedAnimalId) return
    progress.penalize()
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

  async function hopInPlace(walker, hopShape) {
    walker.isBusy = true
    await hop(stage, walker.animal, hopShape)
    walker.isBusy = false
  }

  async function celebrateFoundAnimal(walker) {
    const praiseIndex = Math.floor(Math.random() * praiseWords.length)
    wantedAnimalId = null
    progress.reward()
    playSound('chime')
    playSound(walker.animalId)
    say(`praise-${praiseIndex}`)
    burstStars(stage, walker.animal.position.clone().setY(1.4))
    showCaption({ picture: animalPictureAddress(walker.animalId), text: praiseWords[praiseIndex] })
    await hopInPlace(walker, { height: 1.1, duration: 0.6 })
    await stage.wait(1)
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
