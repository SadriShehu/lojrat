export const mazePairs = [
  { animalId: 'rabbit', animalWanted: 'lepurin', foodId: 'carrot', foodEmoji: '🥕', foodPlace: 'te karota' },
  { animalId: 'mouse', animalWanted: 'miun', foodId: 'cheese', foodEmoji: '🧀', foodPlace: 'te djathi' },
  { animalId: 'dog', animalWanted: 'qenin', foodId: 'bone', foodEmoji: '🦴', foodPlace: 'te kocka' },
  { animalId: 'cat', animalWanted: 'macen', foodId: 'fish', foodEmoji: '🐟', foodPlace: 'te peshku' },
  { animalId: 'cow', animalWanted: 'lopën', foodId: 'grass', foodEmoji: '🌿', foodPlace: 'te bari' },
  { animalId: 'sheep', animalWanted: 'delen', foodId: 'grass', foodEmoji: '🌿', foodPlace: 'te bari' },
  { animalId: 'pig', animalWanted: 'derrin', foodId: 'apple', foodEmoji: '🍎', foodPlace: 'te molla' },
  { animalId: 'horse', animalWanted: 'kalin', foodId: 'apple', foodEmoji: '🍎', foodPlace: 'te molla' },
  { animalId: 'duck', animalWanted: 'rosën', foodId: 'bread', foodEmoji: '🍞', foodPlace: 'te buka' },
  { animalId: 'bear', animalWanted: 'ariun', foodId: 'honey', foodEmoji: '🍯', foodPlace: 'te mjalti' },
]

export const tryAnotherWayText = 'Provo një rrugë tjetër!'
export const tryAnotherWayVoiceKey = 'maze-try-again'

export function leadText({ animalWanted, foodPlace }) {
  return `Çoje ${animalWanted} ${foodPlace}!`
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
