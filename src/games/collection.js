import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { animalIds, animalPictureAddress, buildAnimal, showHappy, whenAnimalLoads } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { collectedAnimalIds } from '../kit/collection.js'
import { chooseGuide, chosenGuideId, showGuide } from '../kit/mascot.js'
import { hop, wobble } from '../kit/motions.js'
import { buildObject, objectPictureAddress } from '../kit/objects.js'
import { buildLandscape, buildMeadowPlants, paintSky } from '../kit/scenery.js'
import { boxCorners } from '../kit/stage.js'
import { animalWords, collectionCountText, mysteryAnimalText } from '../strings.js'

const WIDE_COLUMNS = 6
const TALL_COLUMNS = 4
const PLACE_WIDTH = 2.5
const STEP_DEPTH = 2.4
const STEP_RISE = 0.9
const LOWEST_STEP_HEIGHT = 0.4
const STEP_COLOR = '#edd3a4'
const MAT_COLORS = ['#f8c6d3', '#bfe3f5', '#fbe7a3', '#c9ecc0']
const MAT_RADIUS = 1
const STATUE_COLOR = '#b6c0cf'
const DISPLAY_HEIGHT = 1.7
const HAPPY_SECONDS = 1.8
const FRIEND_MARK = { span: 0.5, lift: 0.28, ahead: 0.35, bobSpeed: 2.4, bobReach: 0.08 }
const FLOWER_COUNT = 24
const VIEW_DIRECTION = new THREE.Vector3(0, 0.5, 1)
const PORTRAIT_TOP_BAND_PIXELS = 165
const LANDSCAPE_TOP_BAND_PIXELS = 100
const VIEW_BOTTOM_SHARE = 0.04
const VIEW_SIDE_SHARE = 0.03

const flowerArea = { minX: -14, maxX: 14, minZ: -2, maxZ: 9 }

export function startCollection(stage) {
  const collected = collectedAnimalIds()
  const statueMaterial = new THREE.MeshStandardMaterial({ color: STATUE_COLOR, roughness: 1 })
  const figures = animalIds.map(buildDisplayAnimal)
  const friendMark = buildObject('heart', { span: FRIEND_MARK.span, anchor: 'center' })
  let stand = null

  paintSky(stage, { advancesTime: false })
  stage.root.add(buildLandscape({ stage }), ...figures, friendMark)
  arrangeStand()
  stage.onFrame((_, elapsedSeconds) => {
    friendMark.position.y = friendMark.userData.restingHeight + Math.sin(elapsedSeconds * FRIEND_MARK.bobSpeed) * FRIEND_MARK.bobReach
  })
  stage.root.add(buildMeadowPlants({ stage, flowerCount: FLOWER_COUNT, area: flowerArea, keepClear: [standPlace()] }))
  stage.onResize(arrangeStand)
  showCount()

  function showCount() {
    showCaption({
      picture: objectPictureAddress('trophy'),
      text: collectionCountText(collected.length, animalIds.length),
    })
  }

  function buildDisplayAnimal(animalId) {
    const animal = buildAnimal(animalId)
    const isCollected = collected.includes(animalId)
    animal.scale.setScalar(DISPLAY_HEIGHT / animal.userData.height)
    if (!isCollected) whenAnimalLoads(animalId).then(() => turnIntoStatue(animal))
    stage.makeTappable(animal, isCollected ? greet : hintAtMystery, {
      radius: animal.userData.height * 0.5,
      height: animal.userData.height * 0.5,
    })
    return animal
  }

  function turnIntoStatue(animal) {
    animal.traverse((piece) => {
      if (piece.isMesh && piece.material.isMeshStandardMaterial && piece.material.map) piece.material = statueMaterial
    })
  }

  function markFriend() {
    const friend = figures.find((animal) => animal.userData.animalId === chosenGuideId())
    friendMark.visible = collected.includes(friend.userData.animalId)
    friendMark.position.copy(friend.position)
    friendMark.position.z += FRIEND_MARK.ahead
    friendMark.userData.restingHeight = friend.position.y + DISPLAY_HEIGHT + FRIEND_MARK.lift
  }

  async function greet(animal) {
    const { animalId } = animal.userData
    const words = animalWords[animalId]
    chooseGuide(animalId)
    markFriend()
    showGuide(stage, 'wave', HAPPY_SECONDS)
    playSound(animalId)
    say(`animal-${animalId}`)
    showCaption({ picture: animalPictureAddress(animalId), text: `${words.name}! ${words.call}` })
    showHappy(animal, true)
    hop(stage, animal, { height: 0.7, duration: 0.5 })
    await stage.wait(HAPPY_SECONDS)
    showHappy(animal, false)
  }

  function hintAtMystery(animal) {
    playSound('nudge')
    wobble(stage, animal)
    showCaption({ icon: '❓', text: mysteryAnimalText })
  }

  function columnCount() {
    return stage.isPortrait() ? TALL_COLUMNS : WIDE_COLUMNS
  }

  function standPlace() {
    const columns = columnCount()
    const rows = Math.ceil(animalIds.length / columns)
    const halfWidth = (columns * PLACE_WIDTH) / 2 + 0.5
    return { minX: -halfWidth, maxX: halfWidth, minZ: -rows * STEP_DEPTH, maxZ: STEP_DEPTH / 2 + 0.4, rows, columns }
  }

  function arrangeStand() {
    const { rows, columns, minX, maxX, minZ, maxZ } = standPlace()
    if (stand) stage.discard(stand)
    stand = new THREE.Group()
    for (let row = 0; row < rows; row++) {
      const height = LOWEST_STEP_HEIGHT + row * STEP_RISE
      const step = new THREE.Mesh(
        new RoundedBoxGeometry(maxX - minX, height, STEP_DEPTH, 3, 0.12),
        new THREE.MeshStandardMaterial({ color: STEP_COLOR, roughness: 0.85 }),
      )
      step.position.set(0, height / 2, -row * STEP_DEPTH)
      stand.add(step)
    }
    figures.forEach((animal, index) => {
      const row = Math.floor(index / columns)
      const rowLength = Math.min(columns, animalIds.length - row * columns)
      const column = index - row * columns
      const height = LOWEST_STEP_HEIGHT + row * STEP_RISE
      const mat = new THREE.Mesh(
        new THREE.CircleGeometry(MAT_RADIUS, 40),
        new THREE.MeshStandardMaterial({ color: MAT_COLORS[index % MAT_COLORS.length], roughness: 1 }),
      )
      animal.position.set((column - (rowLength - 1) / 2) * PLACE_WIDTH, height, -row * STEP_DEPTH)
      delete animal.userData.restingHeight
      mat.rotation.x = -Math.PI / 2
      mat.position.copy(animal.position).setY(height + 0.01)
      stand.add(mat)
    })
    stage.root.add(stand)
    markFriend()
    const topBandPixels = stage.isPortrait() ? PORTRAIT_TOP_BAND_PIXELS : LANDSCAPE_TOP_BAND_PIXELS
    stage.frameAround(
      boxCorners([minX, 0, minZ], [maxX, LOWEST_STEP_HEIGHT + (rows - 1) * STEP_RISE + DISPLAY_HEIGHT, maxZ]),
      VIEW_DIRECTION,
      {
        top: topBandPixels / Math.max(stage.canvas.clientHeight, 1),
        bottom: VIEW_BOTTOM_SHARE,
        side: VIEW_SIDE_SHARE,
      },
    )
  }
}
