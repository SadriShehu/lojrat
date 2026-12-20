import * as THREE from 'three'
import { animalIds, animalPictureAddress, buildAnimal, mouthPositionOf, showHappy } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { collectAnimal } from '../kit/collection.js'
import { createHelper } from '../kit/hints.js'
import { flyTo, hop, scaleTo, wobble, easeInQuad } from '../kit/motions.js'
import { buildObject, objectPictureAddress } from '../kit/objects.js'
import { shadeUnder } from '../kit/shade.js'
import { pickRandom, pickRandomExcept, shuffled } from '../kit/parts.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { buildProps, keepViewClear, makePlayful, prepareGrowth } from '../kit/props.js'
import { buildBush, buildCloud, buildFence, buildLandscape, buildMeadowPlants, buildTree, paintSky } from '../kit/scenery.js'
import { burstStars } from '../kit/stars.js'
import { animalWords, foodWords, highestGameLevel, numberWords, thanksWord } from '../strings.js'

const POINTS_PER_LEVEL = 5
const ANIMAL_SCALE = 1.5
const FOOD_SPACING = 1.45
const FIRST_FOOD_ROW_Z = 3.8
const FOOD_ROW_SPACING = 1.9
const LONGEST_FOOD_ROW = 5
const NUMBER_COLOR = '#e53935'
const FLOWER_COUNT = 16
const FOOD_SHADE = { width: 1, depth: 0.6 }
const BITE_COUNT = 3
const BITE_SECONDS = 0.32
const FOOD_IN_FRONT_OF_MOUTH = 0.55
const FOOD_FLIGHT_SECONDS = 0.6
const FOOD_SIZE_IN_MOUTH = 0.42

const BLANKET = { width: 9, depth: 4.4, z: 4.6, squares: 8, colors: ['#e53935', '#fff5f5', '#f48a87'] }
const flowerArea = { minX: -12, maxX: 12, minZ: -5.4, maxZ: 11 }
const fenceCorners = [
  [-18, -2.5],
  [-18, -6.2],
  [18, -6.2],
  [18, -2.5],
]
const treePlaces = [
  [8.6, -9.6],
  [-17, -11],
]
const bushPlaces = [
  [-8.8, -5.2],
  [11.5, -5],
  [-9.5, 6.5],
  [9.8, 7.4],
]
const growingProps = [
  { id: 'flowerPot', height: 0.9, x: 5.8, z: -1.8 },
  { id: 'mushroom', height: 0.8, x: -6.4, z: 2.2 },
  { id: 'sunflower', height: 1.7, x: -2.8, z: -5.7 },
  { id: 'hayBale', height: 1.1, x: 9.8, z: -4.4, turnDegrees: 60 },
  { id: 'pine', height: 5, x: -15.5, z: -8 },
]
const yardProps = [
  { id: 'barn', height: 5.4, x: -1.5, z: -15 },
  { id: 'windmill', height: 8, x: 14, z: -17, turnDegrees: -20 },
  { id: 'appleTree', height: 4.6, x: -6.4, z: -4.2 },
  { id: 'well', height: 2.4, x: 6.6, z: -4, turnDegrees: -25 },
  { id: 'wheelbarrow', height: 1.25, x: -4.3, z: -0.6, turnDegrees: 115 },
  { id: 'basket', height: 1, x: 3.7, z: 0.4, turnDegrees: -20 },
  { id: 'hayBale', height: 1.15, x: -11.6, z: -4.3, turnDegrees: 20 },
  { id: 'hayBale', height: 1.15, x: -12.9, z: -3.6, turnDegrees: 110 },
  { id: 'tractor', height: 2, x: 12.6, z: -9, turnDegrees: 200 },
  { id: 'sunflower', height: 1.7, x: 2.6, z: -5.7 },
  { id: 'sunflower', height: 1.5, x: 3.7, z: -5.8 },
  { id: 'sunflower', height: 1.8, x: 4.7, z: -5.7 },
  { id: 'pine', height: 6, x: -11, z: -13 },
  { id: 'pine', height: 5.2, x: 20, z: -8 },
  { id: 'rock', span: 1.5, x: 13.4, z: 3, turnDegrees: 60 },
  { id: 'mushroom', height: 0.7, x: -12, z: 2.6 },
]
const feedingPlace = { minX: -4.4, maxX: 4.4, minZ: -1.5, maxZ: 9 }

const levels = [
  { fewestWanted: 1, mostWanted: 2, otherFoods: 0 },
  { fewestWanted: 1, mostWanted: 3, otherFoods: 1 },
  { fewestWanted: 2, mostWanted: 4, otherFoods: 2 },
  { fewestWanted: 3, mostWanted: 5, otherFoods: 2 },
  { fewestWanted: 3, mostWanted: 5, otherFoods: 3 },
  { fewestWanted: 4, mostWanted: 5, otherFoods: 4 },
].slice(0, highestGameLevel)

const foodBuilders = {
  apple: () => buildObject('apple', { height: 0.95 }),
  carrot: () => buildObject('carrot', { height: 1.25 }),
  banana: () => buildObject('banana', { span: 1.2 }),
}
const foodIds = Object.keys(foodBuilders)

export function startFeed(stage) {
  const progress = createProgress({ highestLevel: levels.length, pointsPerLevel: POINTS_PER_LEVEL })
  const helper = createHelper(stage)
  let animalId = null
  let foodRowCount = 1

  paintSky(stage)
  stage.root.add(
    buildLandscape({ stage }),
    buildMeadowPlants({ stage, flowerCount: FLOWER_COUNT, area: flowerArea, keepClear: [feedingPlace] }),
  )
  addBackdrop()
  frameScene()
  playRound()

  function addBackdrop() {
    const scenery = buildProps(yardProps)
    const cloud = buildCloud()
    cloud.position.set(3, 8, -14)
    for (const [x, z] of treePlaces) {
      const tree = buildTree()
      tree.position.set(x, 0, z)
      scenery.add(tree)
    }
    for (const [x, z] of bushPlaces) {
      const bush = buildBush(1.1)
      bush.position.set(x, 0, z)
      scenery.add(bush)
    }
    keepViewClear(stage, scenery.children)
    makePlayful(stage, scenery.children)
    prepareGrowth(stage, growingProps)
    stage.root.add(scenery, buildFence(fenceCorners), buildBlanket(), cloud)
  }

  function frameScene() {
    const extraDepth = (foodRowCount - 1) * FOOD_ROW_SPACING
    stage.fitView({
      target: new THREE.Vector3(0, 1.3, 1.4 + extraDepth / 2),
      direction: new THREE.Vector3(0, 0.38, 1),
      width: 8,
      height: 6.6 + extraDepth,
    })
  }

  function foodPosition(index, foodCount) {
    const rowCount = Math.ceil(foodCount / LONGEST_FOOD_ROW)
    const firstRowLength = Math.ceil(foodCount / rowCount)
    const row = Math.floor(index / firstRowLength)
    const rowLength = row === 0 ? firstRowLength : foodCount - firstRowLength
    const column = index - row * firstRowLength
    return new THREE.Vector3(
      (column - (rowLength - 1) / 2) * FOOD_SPACING,
      0,
      FIRST_FOOD_ROW_Z + row * FOOD_ROW_SPACING,
    )
  }

  async function playRound() {
    const level = levels[progress.level - 1]
    const wantedFoodId = pickRandom(foodIds)
    const wantedCount =
      level.fewestWanted + Math.floor(Math.random() * (level.mostWanted - level.fewestWanted + 1))
    const servedFoodIds = shuffled([
      ...Array.from({ length: wantedCount }, () => wantedFoodId),
      ...Array.from({ length: level.otherFoods }, () => pickRandomExcept(foodIds, wantedFoodId)),
    ])
    let launchedCount = 0
    let eatenCount = 0

    foodRowCount = Math.ceil(servedFoodIds.length / LONGEST_FOOD_ROW)
    frameScene()

    animalId = pickRandomExcept(animalIds, animalId)
    const animal = buildAnimal(animalId)
    animal.scale.setScalar(0.001)
    stage.root.add(animal)

    showCaption({ picture: animalPictureAddress(animalId), text: animalWords[animalId].feed })
    say(`feed-${animalId}`)
    await scaleTo(stage, animal, ANIMAL_SCALE)
    await stage.wait(0.9)
    askForWantedFood()
    helper.ask({ repeat: askForWantedFood, showHint: hopWantedFoods })

    const foods = servedFoodIds.map((foodId, index) => {
      const food = shadeUnder(foodBuilders[foodId](), FOOD_SHADE.width, FOOD_SHADE.depth)
      food.userData.foodId = foodId
      food.position.copy(foodPosition(index, servedFoodIds.length))
      food.scale.setScalar(0.001)
      stage.root.add(food)
      scaleTo(stage, food, 1)
      stage.makeTappable(food, handleFoodTap, { radius: 0.7, height: 0.45 })
      return food
    })

    function askForWantedFood() {
      showCaption({ picture: objectPictureAddress(wantedFoodId), text: foodWords[wantedFoodId].want })
      say(`want-${wantedFoodId}`)
    }

    function hopWantedFoods() {
      for (const food of foods) {
        if (food.userData.foodId === wantedFoodId && !food.userData.isEaten) hop(stage, food, { height: 0.4, duration: 0.4 })
      }
    }

    function handleFoodTap(food) {
      if (food.userData.foodId === wantedFoodId) {
        giveFood(food)
        return
      }
      helper.miss()
      playSound('nudge')
      wobble(stage, food)
      askForWantedFood()
    }

    async function giveFood(food) {
      launchedCount += 1
      helper.hit()
      const servingNumber = launchedCount
      stage.removeTappable(food)
      food.userData.shade.visible = false
      playSound('boing')
      showOverFace(food)
      showHappy(animal, true)
      scaleTo(stage, food, FOOD_SIZE_IN_MOUTH, { duration: FOOD_FLIGHT_SECONDS, ease: easeInQuad })
      await flyTo(stage, food, placeInFrontOfMouth(animal, food), { duration: FOOD_FLIGHT_SECONDS, arcHeight: 1.2 })
      progress.reward()
      eatInBites(animal, food)
      say(`number-${servingNumber}`)
      showCaption({
        icon: String(servingNumber),
        iconColor: NUMBER_COLOR,
        text: numberWords[servingNumber - 1],
      })
      eatenCount += 1
      if (eatenCount < wantedCount) return
      helper.done()
      finishRound(animal, foods)
    }
  }

  function placeInFrontOfMouth(animal, food) {
    const mouthPlace = mouthPositionOf(animal)
    const towardViewer = stage.camera.position.clone().sub(mouthPlace).normalize()
    const foodHeight = new THREE.Box3().setFromObject(food).getSize(new THREE.Vector3()).y
    mouthPlace.y -= (foodHeight / Math.max(food.scale.y, 0.001)) * FOOD_SIZE_IN_MOUTH * 0.5
    return mouthPlace.addScaledVector(towardViewer, FOOD_IN_FRONT_OF_MOUTH)
  }

  function showOverFace(food) {
    food.userData.isEaten = true
    food.traverse((piece) => {
      if (!piece.isMesh) return
      piece.material = piece.material.clone()
      piece.material.transparent = true
      piece.material.depthTest = false
      piece.renderOrder = 6
    })
  }

  async function eatInBites(animal, food) {
    for (let bite = 1; bite <= BITE_COUNT; bite++) {
      showHappy(animal, true)
      playSound('munch')
      hop(stage, animal, { height: 0.14, duration: BITE_SECONDS })
      await scaleTo(stage, food, FOOD_SIZE_IN_MOUTH * (1 - bite / BITE_COUNT), { duration: BITE_SECONDS / 2, ease: easeInQuad })
      showHappy(animal, false)
      await stage.wait(BITE_SECONDS / 2)
    }
    stage.discard(food)
  }

  async function finishRound(animal, foods) {
    const leftoverFoods = foods.filter((food) => food.parent === stage.root && !food.userData.isEaten)
    leftoverFoods.forEach((food) => {
      stage.removeTappable(food)
      scaleTo(stage, food, 0, { duration: 0.3, ease: easeInQuad }).then(() => stage.discard(food))
    })
    await stage.wait(1.1)
    playSound('chime')
    playSound(animalId)
    collectAnimal(animalId)
    say('thanks')
    showCaption({ picture: animalPictureAddress(animalId), text: thanksWord })
    burstStars(stage, mouthPositionOf(animal))
    showHappy(animal, true)
    hop(stage, animal, { height: 0.9, duration: 0.6 })
    await stage.wait(2.2)
    await scaleTo(stage, animal, 0, { duration: 0.3, ease: easeInQuad })
    stage.discard(animal)

    const newLevel = progress.takeLevelUp()
    if (newLevel) await announceLevel(stage, newLevel, new THREE.Vector3(0, 2, 1.5))
    playRound()
  }
}

function buildBlanket() {
  const canvas = document.createElement('canvas')
  const squarePixels = 32
  canvas.width = squarePixels * 2
  canvas.height = squarePixels * 2
  const context = canvas.getContext('2d')
  for (const [column, row] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ]) {
    context.fillStyle = BLANKET.colors[column + row]
    context.fillRect(column * squarePixels, row * squarePixels, squarePixels, squarePixels)
  }
  const checks = new THREE.CanvasTexture(canvas)
  checks.colorSpace = THREE.SRGBColorSpace
  checks.wrapS = THREE.RepeatWrapping
  checks.wrapT = THREE.RepeatWrapping
  checks.repeat.set(BLANKET.squares / 2, (BLANKET.squares / 2) * (BLANKET.depth / BLANKET.width))
  const blanket = new THREE.Mesh(
    new THREE.PlaneGeometry(BLANKET.width, BLANKET.depth),
    new THREE.MeshStandardMaterial({ map: checks, roughness: 1 }),
  )
  blanket.rotation.x = -Math.PI / 2
  blanket.position.set(0, 0.03, BLANKET.z)
  return blanket
}
