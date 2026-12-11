import { animalWords } from '../strings.js'

export const memoryLookIcon = '👀'
export const memoryLookText = 'Shiko mirë!'
export const memoryLookVoiceKey = 'memory-look'

export const memoryStartIcon = '🃏'
export const memoryStartText = 'Gjej çiftet!'
export const memoryStartVoiceKey = 'memory-start'

export function cardCaption(animalId) {
  return `${animalWords[animalId].name}!`
}

export function cardVoiceKey(animalId) {
  return `memory-${animalId}`
}

export function pairCaption(animalId) {
  const { name, call } = animalWords[animalId]
  return `${name}! ${call}`
}

export function pairVoiceKey(animalId) {
  return `animal-${animalId}`
}

function buildMemoryVoiceLines() {
  const lines = {
    [memoryLookVoiceKey]: memoryLookText,
    [memoryStartVoiceKey]: memoryStartText,
  }
  for (const animalId of Object.keys(animalWords)) {
    lines[cardVoiceKey(animalId)] = cardCaption(animalId)
  }
  return lines
}

export const memoryVoiceLines = buildMemoryVoiceLines()
