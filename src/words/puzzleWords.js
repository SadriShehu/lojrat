export const puzzleStartIcon = '🧩'
export const puzzleStartText = 'Ndërto figurën!'

export const puzzleFigures = [
  { id: 'cow', emoji: '🐄', name: 'Lopa', backgroundColor: '#bfe9a6', sound: 'cow' },
  { id: 'dog', emoji: '🐶', name: 'Qeni', backgroundColor: '#ffd9a0', sound: 'dog' },
  { id: 'cat', emoji: '🐱', name: 'Macja', backgroundColor: '#d9c4f5', sound: 'cat' },
  { id: 'apple', emoji: '🍎', name: 'Molla', backgroundColor: '#c9f0d0' },
  { id: 'train', emoji: '🚂', name: 'Treni', backgroundColor: '#ffe59a', sound: 'toot' },
  { id: 'duck', emoji: '🦆', name: 'Rosa', backgroundColor: '#a9e4f2', sound: 'duck' },
  { id: 'sun', emoji: '🌞', name: 'Dielli', backgroundColor: '#a8d4ff' },
  { id: 'car', emoji: '🚗', name: 'Makina', backgroundColor: '#fff0a6' },
  { id: 'fish', emoji: '🐟', name: 'Peshku', backgroundColor: '#ffd0dc' },
  { id: 'butterfly', emoji: '🦋', name: 'Flutura', backgroundColor: '#ffe1b8' },
]

export function figureCaption(figure) {
  return `${figure.name}!`
}

export const puzzleVoiceLines = {
  'puzzle-start': puzzleStartText,
  ...Object.fromEntries(puzzleFigures.map((figure) => [`puzzle-${figure.id}`, figureCaption(figure)])),
}
