import * as THREE from 'three'
import { animalIds, buildAnimal, mouthPositionOf } from '../kit/animals.js'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { flyTo, hop, scaleTo, wobble, easeInQuad } from '../kit/motions.js'
import { part, sphere, cone, cylinder, pickRandom, pickRandomExcept, shuffled } from '../kit/parts.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { buildCloud, buildGround, buildTree, paintSky } from '../kit/scenery.js'
import { burstStars } from '../kit/stars.js'
import { animalWords, foodWords, highestGameLevel, numberWords, thanksWord } from '../strings.js'

const POINTS_PER_LEVEL = 5
const ANIMAL_SCALE = 1.5
const FOOD_SPACING = 1.45
const FIRST_FOOD_ROW_Z = 3.8
const FOOD_ROW_SPACING = 1.9
const LONGEST_FOOD_ROW = 5
const NUMBER_COLOR = '#e53935'

const levels = [
  { fewestWanted: 1, mostWanted: 2, otherFoods: 0 },
  { fewestWanted: 1, mostWanted: 3, otherFoods: 1 },
  { fewestWanted: 2, mostWanted: 4, otherFoods: 2 },
  { fewestWanted: 3, mostWanted: 5, otherFoods: 2 },
  { fewestWanted: 3, mostWanted: 5, otherFoods: 3 },
  { fewestWanted: 4, mostWanted: 5, otherFoods: 4 },
].slice(0, highestGameLevel)

const foodBuilders = { apple: buildApple, carrot: buildCarrot, banana: buildBanana }
const foodIds = Object.keys(foodBuilders)

export function startFeed(stage) {
  const progress = createProgress({ highestLevel: levels.length, pointsPerLevel: POINTS_PER_LEVEL })
  let animalId = null
  let foodRowCount = 1

  paintSky(stage)
  stage.root.add(buildGround('#8bd96a'))
  addBackdrop()
  frameScene()
  playRound()

  function addBackdrop() {
    const leftTree = buildTree()
    const rightTree = buildTree()
    const cloud = buildCloud()
    leftTree.position.set(-6, 0, -5)
    rightTree.position.set(6.5, 0, -6)
    cloud.position.set(3, 8, -14)
    stage.root.add(leftTree, rightTree, cloud)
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

    showCaption({ icon: animalWords[animalId].emoji, text: animalWords[animalId].feed })
    say(`feed-${animalId}`)
    await scaleTo(stage, animal, ANIMAL_SCALE)
    await stage.wait(0.9)
    askForWantedFood()

    const foods = servedFoodIds.map((foodId, index) => {
      const food = foodBuilders[foodId]()
      food.userData.foodId = foodId
      food.position.copy(foodPosition(index, servedFoodIds.length))
      food.scale.setScalar(0.001)
      stage.root.add(food)
      scaleTo(stage, food, 1)
      stage.makeTappable(food, handleFoodTap, { radius: 0.7, height: 0.45 })
      return food
    })

    function askForWantedFood() {
      showCaption({ icon: foodWords[wantedFoodId].emoji, text: foodWords[wantedFoodId].want })
      say(`want-${wantedFoodId}`)
    }

    function handleFoodTap(food) {
      if (food.userData.foodId === wantedFoodId) {
        giveFood(food)
        return
      }
      progress.penalize()
      playSound('nudge')
      wobble(stage, food)
      askForWantedFood()
    }

    async function giveFood(food) {
      launchedCount += 1
      const servingNumber = launchedCount
      stage.removeTappable(food)
      playSound('boing')
      await flyTo(stage, food, mouthPositionOf(animal), { arcHeight: 1.2 })
      stage.discard(food)
      progress.reward()
      playSound('munch')
      hop(stage, animal, { height: 0.25, duration: 0.3 })
      say(`number-${servingNumber}`)
      showCaption({
        icon: String(servingNumber),
        iconColor: NUMBER_COLOR,
        text: numberWords[servingNumber - 1],
      })
      eatenCount += 1
      if (eatenCount === wantedCount) finishRound(animal, foods)
    }
  }

  async function finishRound(animal, foods) {
    const leftoverFoods = foods.filter((food) => food.parent === stage.root)
    leftoverFoods.forEach((food) => {
      stage.removeTappable(food)
      scaleTo(stage, food, 0, { duration: 0.3, ease: easeInQuad }).then(() => stage.discard(food))
    })
    await stage.wait(1.1)
    playSound('chime')
    playSound(animalId)
    say('thanks')
    showCaption({ icon: animalWords[animalId].emoji, text: thanksWord })
    burstStars(stage, mouthPositionOf(animal))
    hop(stage, animal, { height: 0.9, duration: 0.6 })
    await stage.wait(2.2)
    await scaleTo(stage, animal, 0, { duration: 0.3, ease: easeInQuad })
    stage.discard(animal)

    const newLevel = progress.takeLevelUp()
    if (newLevel) await announceLevel(stage, newLevel, new THREE.Vector3(0, 2, 1.5))
    playRound()
  }
}

function buildApple() {
  const apple = new THREE.Group()
  apple.add(part(sphere(0.42), '#e53935', { position: [0, 0.42, 0], scale: [1, 0.92, 1] }))
  apple.add(part(cylinder(0.03, 0.22), '#6b3f1d', { position: [0, 0.88, 0] }))
  apple.add(part(sphere(0.14), '#43a047', { position: [0.14, 0.9, 0], scale: [1, 0.35, 0.6] }))
  return apple
}

function buildCarrot() {
  const carrot = new THREE.Group()
  carrot.add(part(cone(0.24, 0.95), '#fb8c00', { position: [0, 0.48, 0], rotation: [Math.PI, 0, 0] }))
  for (const lean of [-0.4, 0, 0.4]) {
    carrot.add(part(cone(0.07, 0.4), '#43a047', { position: [lean * 0.25, 1.1, 0], rotation: [0, 0, -lean] }))
  }
  return carrot
}

function buildBanana() {
  const banana = new THREE.Group()
  banana.add(
    part(new THREE.TorusGeometry(0.45, 0.13, 12, 24, Math.PI * 0.85), '#fdd835', {
      position: [0, 0.6, 0],
      rotation: [0, 0, Math.PI * 1.08],
    }),
  )
  return banana
}
