import { words } from './kit/language.js'
import { numberNames, numberWord } from './words/countWords.js'

const animalEmojis = {
  cow: '🐄',
  dog: '🐕',
  cat: '🐈',
  sheep: '🐑',
  pig: '🐖',
  duck: '🦆',
  horse: '🐎',
  goat: '🐐',
  rabbit: '🐇',
  mouse: '🐁',
  bear: '🐻',
  lion: '🦁',
  elephant: '🐘',
  hen: '🐔',
  rooster: '🐓',
  chick: '🐤',
}

const foodEmojis = { apple: '🍎', carrot: '🥕', banana: '🍌' }

const shapeGlyphs = {
  circle: '●',
  square: '■',
  triangle: '▲',
  star: '★',
  heart: '♥',
  diamond: '◆',
  moon: '☾',
}

const SPOKEN_NUMBER_COUNT = 5

export const galleryTitle = 'Daba Daba'
export const homeLabel = words.homeLabel

export const gameTitles = words.gameTitles

export const animalWords = Object.fromEntries(
  Object.entries(animalEmojis).map(([animalId, emoji]) => [animalId, { emoji, ...words.animals[animalId] }]),
)

export const foodWords = Object.fromEntries(
  Object.entries(foodEmojis).map(([foodId, emoji]) => [foodId, { emoji, want: words.foodWishes[foodId] }]),
)

export const colorWords = words.colors

export const shapeWords = Object.fromEntries(
  Object.entries(shapeGlyphs).map(([shapeId, glyph]) => [shapeId, { glyph, name: words.shapeNames[shapeId] }]),
)

export const findShapeText = words.findShapeText

export const findColoredShapeText = words.findColoredShapeText

export const hideQuestion = words.hideQuestion
export const hideCall = words.hideCall

export const collectionTitle = words.collectionTitle
export const mysteryAnimalText = words.mysteryAnimalText

export function collectionCountText(foundCount, animalCount) {
  return `${collectionTitle}: ${foundCount} / ${animalCount}`
}

export const digitWords = words.digitWords

export const parentWords = words.parentWords

export const levelWord = words.levelWord
export const levelCheer = words.levelCheer
export const highestGameLevel = 6

export const numberWords = Array.from({ length: SPOKEN_NUMBER_COUNT }, (_, index) => numberWord(index + 1))

export const praiseWords = words.praiseWords

export const thanksWord = words.thanksWord

export const trainCall = words.trainCall

function buildVoiceLines() {
  const lines = { thanks: thanksWord, train: trainCall, 'hide-who': hideCall }
  for (const [animalId, animal] of Object.entries(animalWords)) {
    lines[`animal-${animalId}`] = `${animal.name}!`
    lines[`find-animal-${animalId}`] = animal.question
    lines[`feed-${animalId}`] = animal.feed
  }
  for (const [foodId, food] of Object.entries(foodWords)) {
    lines[`want-${foodId}`] = food.want
  }
  for (const [colorId, color] of Object.entries(colorWords)) {
    lines[`color-${colorId}`] = color.name
    lines[`find-color-${colorId}`] = color.find
  }
  for (const [shapeId, shape] of Object.entries(shapeWords)) {
    lines[`shape-${shapeId}`] = shape.name
    lines[`find-shape-${shapeId}`] = findShapeText(shapeId)
    for (const colorId of Object.keys(colorWords)) {
      lines[`find-shape-${shapeId}-${colorId}`] = findColoredShapeText(shapeId, colorId)
    }
  }
  for (let levelNumber = 2; levelNumber <= highestGameLevel; levelNumber++) {
    lines[`level-${levelNumber}`] = `${levelCheer} ${levelWord} ${numberNames[levelNumber - 1]}!`
  }
  numberWords.forEach((word, index) => {
    lines[`number-${index + 1}`] = word
  })
  praiseWords.forEach((word, index) => {
    lines[`praise-${index}`] = word
  })
  return lines
}

export const voiceLines = buildVoiceLines()
