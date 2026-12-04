const VOWELS = ['A', 'E', 'I', 'O', 'U', 'Y']

export const letterFigures = [
  { id: 'cow', emoji: '🐄', name: 'Lopa' },
  { id: 'dog', emoji: '🐕', name: 'Qeni' },
  { id: 'cat', emoji: '🐈', name: 'Macja' },
  { id: 'sheep', emoji: '🐑', name: 'Delja' },
  { id: 'duck', emoji: '🦆', name: 'Rosa' },
  { id: 'ball', emoji: '⚽', name: 'Topi' },
  { id: 'fish', emoji: '🐟', name: 'Peshku' },
  { id: 'star', emoji: '⭐', name: 'Ylli' },
  { id: 'heart', emoji: '❤️', name: 'Zemra' },
  { id: 'moon', emoji: '🌙', name: 'Hëna' },
  { id: 'banana', emoji: '🍌', name: 'Bananja' },
  { id: 'carrot', emoji: '🥕', name: 'Karota' },
  { id: 'egg', emoji: '🥚', name: 'Veza' },
  { id: 'iceCream', emoji: '🍦', name: 'Akullorja' },
  { id: 'clock', emoji: '🕐', name: 'Ora' },
  { id: 'butterfly', emoji: '🦋', name: 'Flutura' },
].map((figure) => ({ ...figure, letter: figure.name[0].toUpperCase() }))

export const extraWrongLetters = ['E', 'I', 'U', 'S']

export const lookAlikeLetterGroups = ['OQ', 'PRB', 'VY', 'EF', 'IT']

export function firstLetterQuestionText(figure) {
  return `${figure.name}! Me çfarë fillon?`
}

export function findLetterText(letter) {
  return `Gjej shkronjën ${letter}!`
}

export function letterPraiseText(figure) {
  return `${figure.letter} — ${figure.name}!`
}

export function firstLetterVoiceKey(figure) {
  return `letter-first-${voiceSlug(figure.id)}`
}

export function findLetterVoiceKey(letter) {
  return `letter-find-${letter.toLowerCase()}`
}

export function letterPraiseVoiceKey(figure) {
  return `letter-word-${voiceSlug(figure.id)}`
}

function voiceSlug(figureId) {
  return figureId.replace(/[A-Z]/g, (capital) => `-${capital.toLowerCase()}`)
}

function spokenLetterName(letter) {
  return VOWELS.includes(letter) ? letter : `${letter}ë`
}

function buildLetterVoiceLines() {
  const lines = {}
  for (const figure of letterFigures) {
    const spokenLetter = spokenLetterName(figure.letter)
    lines[firstLetterVoiceKey(figure)] = firstLetterQuestionText(figure)
    lines[findLetterVoiceKey(figure.letter)] = `Gjej shkronjën ${spokenLetter}!`
    lines[letterPraiseVoiceKey(figure)] = `${spokenLetter}! ${figure.name}!`
  }
  return lines
}

export const letterVoiceLines = buildLetterVoiceLines()
