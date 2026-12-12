import { animalPictureAddress } from './animals.js'
import { showNewSticker } from './caption.js'

const STORAGE_KEY = 'daba-daba-collection'

function readCollection() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []
  } catch {
    return []
  }
}

export function collectedAnimalIds() {
  return readCollection()
}

export function forgetCollection() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    return
  }
}

export function collectAnimal(animalId) {
  const collected = readCollection()
  if (collected.includes(animalId)) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...collected, animalId]))
  } catch {
    return
  }
  showNewSticker(animalPictureAddress(animalId))
}
