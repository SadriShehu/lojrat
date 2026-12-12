import { words } from '../kit/language.js'

const figureLooks = [
  { id: 'cow', emoji: '🐄', backgroundColor: '#bfe9a6', sound: 'cow' },
  { id: 'dog', emoji: '🐶', backgroundColor: '#ffd9a0', sound: 'dog' },
  { id: 'cat', emoji: '🐱', backgroundColor: '#d9c4f5', sound: 'cat' },
  { id: 'apple', emoji: '🍎', backgroundColor: '#c9f0d0' },
  { id: 'train', emoji: '🚂', backgroundColor: '#ffe59a', sound: 'toot' },
  { id: 'duck', emoji: '🦆', backgroundColor: '#a9e4f2', sound: 'duck' },
  { id: 'sun', emoji: '🌞', backgroundColor: '#a8d4ff' },
  { id: 'car', emoji: '🚗', backgroundColor: '#fff0a6' },
  { id: 'fish', emoji: '🐟', backgroundColor: '#ffd0dc' },
  { id: 'butterfly', emoji: '🦋', backgroundColor: '#ffe1b8' },
]

export const puzzleStartIcon = '🧩'
export const puzzleStartText = words.puzzleStartText

export const puzzleFigures = figureLooks.map((look) => ({ ...look, name: words.puzzleFigureNames[look.id] }))

export function figureCaption(figure) {
  return `${figure.name}!`
}

export const puzzleVoiceLines = {
  'puzzle-start': puzzleStartText,
  ...Object.fromEntries(puzzleFigures.map((figure) => [`puzzle-${figure.id}`, figureCaption(figure)])),
}
