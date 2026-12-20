import { words } from '../kit/language.js'

export const numberNames = words.numberNames

export const countablePlurals = words.countablePlurals

function capitalized(word) {
  return word[0].toUpperCase() + word.slice(1)
}

export function numberWord(number) {
  return `${capitalized(numberNames[number - 1])}!`
}

export function countedText(number) {
  return `${number} — ${numberWord(number)}`
}

export function howManyText(countableId) {
  return words.howManyText(countablePlurals[countableId])
}

export const findNumberText = words.findNumberText

function buildCountVoiceLines() {
  const lines = {}
  numberNames.forEach((name, index) => {
    const number = index + 1
    lines[`count-${number}`] = numberWord(number)
    lines[`find-number-${number}`] = findNumberText(name)
  })
  for (const countableId of Object.keys(countablePlurals)) {
    lines[`how-many-${countableId}`] = howManyText(countableId)
  }
  return lines
}

export const countVoiceLines = buildCountVoiceLines()
