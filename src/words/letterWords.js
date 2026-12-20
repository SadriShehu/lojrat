import { words } from '../kit/language.js'

const figureEmojis = {
  cow: '🐄',
  dog: '🐕',
  cat: '🐈',
  sheep: '🐑',
  duck: '🦆',
  ball: '⚽',
  fish: '🐟',
  star: '⭐',
  heart: '❤️',
  moon: '🌙',
  banana: '🍌',
  carrot: '🥕',
  egg: '🥚',
  iceCream: '🍦',
  clock: '🕐',
  butterfly: '🦋',
}

export const letterFigures = Object.entries(figureEmojis).map(([id, emoji]) => {
  const name = words.letterFigureNames[id]
  return { id, emoji, name, letter: name[0].toUpperCase() }
})

export const extraWrongLetters = words.extraWrongLetters

export const lookAlikeLetterGroups = words.lookAlikeLetterGroups

export function firstLetterQuestionText(figure) {
  return words.firstLetterQuestionText(figure.name)
}

export const findLetterText = words.findLetterText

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

function buildLetterVoiceLines() {
  const lines = {}
  for (const figure of letterFigures) {
    const spokenLetter = words.spokenLetterName(figure.letter)
    lines[firstLetterVoiceKey(figure)] = firstLetterQuestionText(figure)
    lines[findLetterVoiceKey(figure.letter)] = findLetterText(spokenLetter)
    lines[letterPraiseVoiceKey(figure)] = `${spokenLetter}! ${figure.name}!`
  }
  return lines
}

export const letterVoiceLines = buildLetterVoiceLines()
