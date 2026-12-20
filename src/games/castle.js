import * as THREE from 'three'
import { animalIds, animalPictureAddress, buildAnimal, showHappy } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { collectAnimal } from '../kit/collection.js'
import { createHelper } from '../kit/hints.js'
import { easeOutCubic, hop, scaleTo, wobble } from '../kit/motions.js'
import { objectPictureAddress } from '../kit/objects.js'
import { pickRandomExcept, shuffled } from '../kit/parts.js'
import { buildPicture, createPictureTexture, loadPicture, pictureSizeInPixels } from '../kit/pictures.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import {
  buildProp,
  buildProps,
  keepViewClear,
  makePlayful,
  prepareGrowth,
  shrinkOutOfTheWay,
} from '../kit/props.js'
import {
  buildBush,
  buildLandscape,
  buildMeadowPlants,
  buildPlaza,
  buildRoad,
  buildSun,
  paintSky,
} from '../kit/scenery.js'
import { boxCorners } from '../kit/stage.js'
import { burstStars, floatHearts } from '../kit/stars.js'
import { animalWords, hideQuestion, highestGameLevel, praiseWords } from '../strings.js'

const POINTS_PER_LEVEL = 4
const HARD_LEVEL = 5
const GATE = { height: 8.5, z: -4.2 }
const ARCH = { middle: 0.01, height: 0.42, front: 0.135 }
const DOOR = {
  height: 0.47,
  openTurn: 1.85,
  openSeconds: 0.6,
  closeSeconds: 0.45,
  rattleTurn: 0.1,
  rattleSeconds: 0.9,
  glow: 0.38,
}
const SIGN = { z: 3.2, faceHeight: 0.574, pictureSpan: 0.5, popSeconds: 0.35, popGapSeconds: 0.12 }
const SIGN_SIZES = { wide: { height: 2.6, apart: 2.8 }, long: { height: 2.9, apart: 3.1 }, tall: { height: 2, apart: 1.8 } }
const STAGE_SPOT = { z: 0.2, radius: 1.8 }
const WALK_OUT_SECONDS = 1.1
const SHOW_OFF_SECONDS = 1.6
const SHOWN_ANIMAL_SIZE = 1.25
const RUN_OFF_SECONDS = 1.2
const GAIT = { steps: 5, height: 0.18 }
const SOUND_AFTER_CALL_SECONDS = 2.7
const ASK_AGAIN_SECONDS = 2.6
const NOTE = { count: 4, seconds: 1.6, rise: 2.6, size: 0.8, gapSeconds: 0.16, pixels: 96 }
const NOTE_COLOR = '#ffd54f'
const NOTE_EDGE_COLOR = '#ffffff'
const CALL_ICON = '🏰'
const VIEW_DIRECTION = new THREE.Vector3(0, 0.4, 1)
const FRAMES = {
  wide: { halfWidth: 5.2, height: 7 },
  long: { halfWidth: 5.2, height: 5.7 },
  tall: { halfWidth: 3.7, height: 6 },
}
const LONG_SCREEN_ASPECT = 1.9
const PORTRAIT_TOP_BAND_PIXELS = 165
const LANDSCAPE_TOP_BAND_PIXELS = 100
const VIEW_BOTTOM_SHARE = 0.03
const FLOWER_COUNT = 30

const levels = [
  { choices: 2 },
  { choices: 2 },
  { choices: 3 },
  { choices: 3 },
  { choices: 4 },
  { choices: 4 },
].slice(0, highestGameLevel)

const quietAnimalIds = ['rabbit']
const hidingAnimalIds = animalIds.filter((animalId) => !quietAnimalIds.includes(animalId))
const soundFamilies = [
  ['sheep', 'goat'],
  ['hen', 'rooster', 'chick'],
]
const noteGlyphs = ['♪', '♫']
const flowerArea = { minX: -14, maxX: 14, minZ: -3, maxZ: 9 }
const clearPlaces = [
  { minX: -2, maxX: 2, minZ: GATE.z, maxZ: 2.4 },
  { minX: -6.4, maxX: 6.4, minZ: 2.2, maxZ: 4.4 },
  { minX: -6.4, maxX: 6.4, minZ: GATE.z - 2, maxZ: GATE.z + 2 },
]
const bushPlaces = [
  [-6.6, -3.2],
  [6.8, -3.1],
  [-12, 6.8],
  [12.4, 7.2],
]
const castleProps = [
  { id: 'wizardTower', height: 9, x: -11.5, z: -10, turnDegrees: 20 },
  { id: 'lampPost', height: 3, x: -3.1, z: -2.1 },
  { id: 'lampPost', height: 3, x: 3.1, z: -2.1 },
  { id: 'pine', height: 6.4, x: -8.6, z: -7.6 },
  { id: 'pine', height: 5.4, x: 9.4, z: -8.2 },
  { id: 'pine', height: 7, x: 14, z: -12 },
  { id: 'appleTree', height: 4.6, x: -15, z: -5 },
  { id: 'appleTree', height: 4.4, x: 12.6, z: -3.6 },
  { id: 'rock', span: 1.5, x: -8, z: -1.8, turnDegrees: 60 },
  { id: 'rock', span: 1.2, x: 9.8, z: 5.6, turnDegrees: 140 },
  { id: 'mushroom', height: 0.8, x: -9.6, z: 5.8 },
  { id: 'flowerPot', height: 0.9, x: 7, z: -1.6 },
]
const growingProps = [
  { id: 'crystals', height: 1.5, x: -6.8, z: 1, turnDegrees: 20 },
  { id: 'mushroomHouse', height: 2.8, x: 8.2, z: 0.6, turnDegrees: -30 },
  { id: 'unicorn', height: 2, x: -9.2, z: 3.4, turnDegrees: 50 },
  { id: 'dragon', height: 2.4, x: 8.6, z: 3.8, turnDegrees: -40 },
  { id: 'treeHouse', height: 7, x: 16, z: -6.5, turnDegrees: -15 },
]

const noteCanvases = noteGlyphs.map(drawNote)

function drawNote(glyph) {
  const canvas = document.createElement('canvas')
  canvas.width = NOTE.pixels
  canvas.height = NOTE.pixels
  const context = canvas.getContext('2d')
  context.font = `bold ${NOTE.pixels * 0.8}px sans-serif`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.lineJoin = 'round'
  context.lineWidth = NOTE.pixels * 0.12
  context.strokeStyle = NOTE_EDGE_COLOR
  context.fillStyle = NOTE_COLOR
  context.strokeText(glyph, NOTE.pixels / 2, NOTE.pixels / 2)
  context.fillText(glyph, NOTE.pixels / 2, NOTE.pixels / 2)
  return canvas
}

function placed(object, x, y, z) {
  object.position.set(x, y, z)
  return object
}

function buildDoors() {
  const doors = new THREE.Group()
  const address = objectPictureAddress('gateDoors')
  const wood = createPictureTexture(address)
  const material = new THREE.MeshStandardMaterial({
    map: wood,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.9,
    emissive: '#ffffff',
    emissiveMap: wood,
    emissiveIntensity: DOOR.glow,
  })
  const doorHeight = GATE.height * DOOR.height
  const leaves = [-1, 1].map((side) => {
    const hinge = new THREE.Group()
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material)
    hinge.add(panel)
    doors.add(hinge)
    return { side, hinge, panel }
  })

  loadPicture(address).then(() => {
    const pixels = pictureSizeInPixels(address)
    const leafWidth = ((pixels.contentWidth / 2) * doorHeight) / pixels.contentHeight
    const sideMargin = (pixels.width - pixels.contentWidth) / 2 / pixels.width
    const upMargin = (pixels.height - pixels.contentHeight) / 2 / pixels.height
    for (const { side, hinge, panel } of leaves) {
      const { uv } = panel.geometry.attributes
      const firstAcross = side < 0 ? sideMargin : 0.5
      const lastAcross = side < 0 ? 0.5 : 1 - sideMargin
      for (let index = 0; index < uv.count; index++) {
        uv.setXY(
          index,
          firstAcross + uv.getX(index) * (lastAcross - firstAcross),
          upMargin + uv.getY(index) * (1 - upMargin * 2),
        )
      }
      uv.needsUpdate = true
      panel.scale.set(leafWidth, doorHeight, 1)
      panel.position.set((-side * leafWidth) / 2, doorHeight / 2, 0)
      hinge.position.x = side * leafWidth
    }
  })

  doors.position.set(GATE.height * ARCH.middle, 0, GATE.height * ARCH.front)
  doors.userData.turn = (angle) => leaves.forEach(({ side, hinge }) => (hinge.rotation.y = side * angle))
  return doors
}

function buildPath() {
  const path = new THREE.Group()
  const waypoints = [GATE.z - 0.6, (GATE.z + STAGE_SPOT.z) / 2, STAGE_SPOT.z].map((z) => new THREE.Vector3(0, 0, z))
  path.add(buildRoad(waypoints), placed(buildPlaza(STAGE_SPOT.radius), 0, 0, STAGE_SPOT.z))
  return path
}

export function startCastle(stage) {
  const progress = createProgress({ highestLevel: levels.length, pointsPerLevel: POINTS_PER_LEVEL })
  const helper = createHelper(stage)
  const doors = buildDoors()
  const gate = buildProp('castleGate', { height: GATE.height, shade: null })
  const gateway = placed(new THREE.Group().add(gate, doors), 0, 0, GATE.z)
  const signs = []
  let hiddenAnimalId = null
  let lastHiddenAnimalId = null
  let hiddenAnimal = null
  let isListening = false
  let callNumber = 0
  let exitSide = 1

  paintSky(stage)
  const scenery = buildProps(castleProps)
  scenery.add(...bushPlaces.map(([x, z]) => placed(buildBush(1.1), x, 0, z)))
  keepViewClear(stage, scenery.children)
  makePlayful(stage, scenery.children)
  prepareGrowth(stage, growingProps)
  stage.root.add(buildLandscape({ stage }), scenery, buildPath(), gateway)
  stage.root.add(buildMeadowPlants({ stage, flowerCount: FLOWER_COUNT, area: flowerArea, keepClear: clearPlaces }))
  stage.root.add(placed(buildSun(), -10, 13, -24))
  stage.makeTappable(doors, knock, { radius: GATE.height * ARCH.height * 0.6, height: GATE.height * ARCH.height * 0.5 })

  frameScene()
  stage.onResize(() => {
    frameScene()
    placeSigns()
  })
  stage.onFrame(turnSignsToViewer)
  stage.onFrame((deltaSeconds) => shrinkOutOfTheWay(gateway, gateHidesTheGame(), deltaSeconds))
  startRound()

  function screenShape() {
    if (stage.isPortrait()) return 'tall'
    return stage.canvas.clientWidth / Math.max(stage.canvas.clientHeight, 1) >= LONG_SCREEN_ASPECT ? 'long' : 'wide'
  }

  function frameScene() {
    const { halfWidth, height } = FRAMES[screenShape()]
    const topBandPixels = stage.isPortrait() ? PORTRAIT_TOP_BAND_PIXELS : LANDSCAPE_TOP_BAND_PIXELS
    stage.frameAround(boxCorners([-halfWidth, 0, GATE.z], [halfWidth, height, SIGN.z + 0.9]), VIEW_DIRECTION, {
      top: topBandPixels / Math.max(stage.canvas.clientHeight, 1),
      bottom: VIEW_BOTTOM_SHARE,
    })
  }

  function signSize() {
    return SIGN_SIZES[screenShape()]
  }

  function buildSign(animalId) {
    const sign = new THREE.Group()
    const board = new THREE.Group()
    const shield = buildPicture(objectPictureAddress('shield'), { height: 1, upright: true })
    const picture = buildPicture(animalPictureAddress(animalId), {
      span: SIGN.pictureSpan,
      anchor: 'center',
      upright: true,
    })
    shield.children[0].renderOrder = 1
    picture.children[0].renderOrder = 2
    picture.position.set(0, SIGN.faceHeight, 0.02)
    board.add(shield, picture)
    sign.add(board)
    sign.userData.animalId = animalId
    sign.userData.board = board
    return sign
  }

  function showSigns(choiceIds) {
    const { height } = signSize()
    choiceIds.forEach((animalId, index) => {
      const sign = buildSign(animalId)
      sign.scale.setScalar(0.001)
      signs.push(sign)
      stage.root.add(sign)
      stage.makeTappable(sign, handleSignTap, { radius: height * 0.45, height: height * 0.57 })
      stage.wait(index * SIGN.popGapSeconds).then(() => {
        playSound('boing')
        scaleTo(stage, sign, 1, { duration: SIGN.popSeconds })
      })
    })
    placeSigns()
  }

  function placeSigns() {
    const { height, apart } = signSize()
    signs.forEach((sign, index) => {
      sign.position.set((index - (signs.length - 1) / 2) * apart, 0, SIGN.z)
      sign.userData.board.scale.setScalar(height)
      delete sign.userData.restingHeight
    })
  }

  function hideSigns() {
    for (const sign of signs.splice(0)) {
      stage.removeTappable(sign)
      scaleTo(stage, sign, 0, { duration: 0.25, ease: easeOutCubic }).then(() => stage.discard(sign))
    }
  }

  function turnSignsToViewer() {
    for (const sign of signs) {
      sign.rotation.y = Math.atan2(stage.camera.position.x - sign.position.x, stage.camera.position.z - sign.position.z)
    }
  }

  function gateHidesTheGame() {
    const eye = stage.camera.position
    if (eye.z >= GATE.z) return false
    const halfWidth = gate.userData.reach ?? 0
    const signMiddle = signSize().height * SIGN.faceHeight
    const places = [new THREE.Vector3(0, 0, STAGE_SPOT.z), ...signs.map((sign) => sign.position)]
    return places.some((place) => {
      const share = (GATE.z - eye.z) / (place.z - eye.z)
      const across = THREE.MathUtils.lerp(eye.x, place.x, share)
      const above = THREE.MathUtils.lerp(eye.y, place.y + signMiddle, share)
      return Math.abs(across) < halfWidth && above < GATE.height
    })
  }

  function chooseOtherAnimals(count) {
    const isHard = progress.level >= HARD_LEVEL
    const family = soundFamilies.find((members) => members.includes(hiddenAnimalId)) ?? []
    const others = animalIds.filter((animalId) => animalId !== hiddenAnimalId && (isHard || !family.includes(animalId)))
    return shuffled(others).slice(0, count)
  }

  async function startRound() {
    hiddenAnimalId = pickRandomExcept(hidingAnimalIds, lastHiddenAnimalId)
    lastHiddenAnimalId = hiddenAnimalId
    hiddenAnimal = buildAnimal(hiddenAnimalId)
    hiddenAnimal.visible = false
    hiddenAnimal.scale.setScalar(SHOWN_ANIMAL_SIZE)
    hiddenAnimal.position.set(doors.position.x, 0, GATE.z)
    stage.root.add(hiddenAnimal)
    showSigns(shuffled([hiddenAnimalId, ...chooseOtherAnimals(levels[progress.level - 1].choices - 1)]))
    await stage.wait(0.9)
    isListening = true
    callOut()
    helper.ask({ repeat: callOut, showHint: hopRightSign })
  }

  async function callOut() {
    const thisCall = ++callNumber
    say('hide-who')
    showCaption({ icon: CALL_ICON, text: hideQuestion })
    await stage.wait(SOUND_AFTER_CALL_SECONDS)
    if (isListening && thisCall === callNumber) soundFromGate()
  }

  function soundFromGate() {
    playSound(hiddenAnimalId)
    rattleDoors()
    floatNotes()
  }

  function knock() {
    if (!isListening) return
    callNumber += 1
    soundFromGate()
  }

  function rattleDoors() {
    stage.tween({
      duration: DOOR.rattleSeconds,
      update: (progress) => {
        if (!isListening) return
        doors.userData.turn(Math.abs(Math.sin(progress * Math.PI * 5)) * DOOR.rattleTurn * (1 - progress))
      },
    })
  }

  function swingDoors(firstTurn, lastTurn, seconds) {
    return stage.tween({
      duration: seconds,
      ease: easeOutCubic,
      update: (progress) => doors.userData.turn(firstTurn + (lastTurn - firstTurn) * progress),
    })
  }

  function floatNotes() {
    const start = doors.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, GATE.height * ARCH.height * 0.55, 0.5))
    for (let index = 0; index < NOTE.count; index++) {
      const note = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: new THREE.CanvasTexture(noteCanvases[index % noteCanvases.length]),
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      )
      const across = (index - (NOTE.count - 1) / 2) * 0.7
      const delay = index * NOTE.gapSeconds
      note.material.map.colorSpace = THREE.SRGBColorSpace
      stage.root.add(note)
      stage
        .tween({
          duration: NOTE.seconds + delay,
          update: (progress) => {
            const life = Math.max(progress * (NOTE.seconds + delay) - delay, 0) / NOTE.seconds
            note.position.set(
              start.x + across + Math.sin(life * 6 + index) * 0.25,
              start.y + life * NOTE.rise,
              start.z + life * 0.8,
            )
            note.scale.setScalar(NOTE.size * (0.6 + life * 0.4))
            note.material.opacity = Math.min(life * 6, 1) * Math.min((1 - life) * 2.5, 1)
          },
        })
        .then(() => stage.discard(note))
    }
  }

  function hopRightSign({ afterMiss }) {
    const rightSign = signs.find((sign) => sign.userData.animalId === hiddenAnimalId)
    if (!rightSign) return
    hop(stage, rightSign, { height: 0.6, duration: 0.45 })
    if (!afterMiss) soundFromGate()
  }

  function handleSignTap(sign) {
    if (!isListening) return
    if (sign.userData.animalId === hiddenAnimalId) {
      revealAnimal()
      return
    }
    const { animalId } = sign.userData
    const words = animalWords[animalId]
    callNumber += 1
    helper.miss()
    playSound('nudge')
    playSound(animalId)
    say(`animal-${animalId}`)
    wobble(stage, sign)
    showCaption({ picture: animalPictureAddress(animalId), text: `${words.name}! ${words.call}` })
    askAgainSoon()
  }

  async function askAgainSoon() {
    const thisCall = callNumber
    await stage.wait(ASK_AGAIN_SECONDS)
    if (isListening && thisCall === callNumber) callOut()
  }

  function walk(animal, destination, seconds) {
    const start = animal.position.clone()
    animal.rotation.y = Math.atan2(destination.x - start.x, destination.z - start.z)
    return stage
      .tween({
        duration: seconds,
        update: (progress) => {
          animal.position.lerpVectors(start, destination, progress)
          animal.position.y = Math.abs(Math.sin(progress * Math.PI * GAIT.steps)) * GAIT.height
        },
      })
      .then(() => {
        animal.position.y = 0
      })
  }

  async function revealAnimal() {
    const animal = hiddenAnimal
    const animalId = hiddenAnimalId
    const words = animalWords[animalId]
    const praiseIndex = Math.floor(Math.random() * praiseWords.length)
    isListening = false
    callNumber += 1
    helper.done()
    progress.reward()
    collectAnimal(animalId)
    playSound('chime')
    hideSigns()
    await swingDoors(0, DOOR.openTurn, DOOR.openSeconds)
    animal.visible = true
    playSound(animalId)
    say(`animal-${animalId}`)
    showCaption({ picture: animalPictureAddress(animalId), text: `${words.name}! ${words.call}` })
    await walk(animal, new THREE.Vector3(0, 0, STAGE_SPOT.z), WALK_OUT_SECONDS)
    showHappy(animal, true)
    burstStars(stage, animal.position.clone().setY(animal.userData.height * SHOWN_ANIMAL_SIZE * 0.7))
    floatHearts(stage, animal.position.clone().setY(animal.userData.height * SHOWN_ANIMAL_SIZE))
    await hop(stage, animal, { height: 1.1, duration: 0.55 })
    say(`praise-${praiseIndex}`)
    showCaption({ picture: animalPictureAddress(animalId), text: praiseWords[praiseIndex] })
    await hop(stage, animal, { height: 0.6, duration: 0.4 })
    await stage.wait(SHOW_OFF_SECONDS)
    showHappy(animal, false)
    exitSide = -exitSide
    await walk(
      animal,
      new THREE.Vector3(exitSide * (stage.visibleSize.width / 2 + 3), 0, STAGE_SPOT.z + 1),
      RUN_OFF_SECONDS,
    )
    stage.discard(animal)
    await swingDoors(DOOR.openTurn, 0, DOOR.closeSeconds)

    const newLevel = progress.takeLevelUp()
    if (newLevel) await announceLevel(stage, newLevel, new THREE.Vector3(0, 3, 1))
    startRound()
  }
}
