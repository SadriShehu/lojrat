import { words } from '../kit/language.js'

export const mazePairs = [
  { animalId: 'rabbit', foodId: 'carrot', foodEmoji: '🥕' },
  { animalId: 'mouse', foodId: 'cheese', foodEmoji: '🧀' },
  { animalId: 'dog', foodId: 'bone', foodEmoji: '🦴' },
  { animalId: 'cat', foodId: 'fish', foodEmoji: '🐟' },
  { animalId: 'cow', foodId: 'grass', foodEmoji: '🌿' },
  { animalId: 'sheep', foodId: 'grass', foodEmoji: '🌿' },
  { animalId: 'pig', foodId: 'apple', foodEmoji: '🍎' },
  { animalId: 'horse', foodId: 'apple', foodEmoji: '🍎' },
  { animalId: 'duck', foodId: 'bread', foodEmoji: '🍞' },
  { animalId: 'bear', foodId: 'honey', foodEmoji: '🍯' },
]

export const tryAnotherWayText = words.tryAnotherWayText
export const tryAnotherWayVoiceKey = 'maze-try-again'

export function leadText({ animalId }) {
  return words.mazeLeads[animalId]
}

export function leadVoiceKey({ animalId }) {
  return `maze-${animalId}`
}

function buildMazeVoiceLines() {
  const lines = { [tryAnotherWayVoiceKey]: tryAnotherWayText }
  for (const pair of mazePairs) {
    lines[leadVoiceKey(pair)] = leadText(pair)
  }
  return lines
}

export const mazeVoiceLines = buildMazeVoiceLines()
