import { words } from '../kit/language.js'

const { solarWords } = words

export const launchText = solarWords.launch
export const liftOffText = solarWords.liftOff
export const finishedText = solarWords.finished
export const tapStarsText = solarWords.tapStars
export const bodyWords = solarWords.bodies
export const starPictureTexts = solarWords.starPictures
export const starPictureIds = Object.keys(solarWords.starPictures)

export function missionText(missionNumber) {
  return solarWords.missions[missionNumber - 1]
}

function buildSolarVoiceLines() {
  const lines = {
    'solar-launch': launchText,
    'solar-lift-off': liftOffText,
    'solar-tap-stars': tapStarsText,
    'solar-finished': finishedText,
  }
  solarWords.missions.forEach((text, index) => {
    lines[`solar-mission-${index + 1}`] = text
  })
  for (const [bodyId, body] of Object.entries(bodyWords)) {
    lines[`solar-name-${bodyId}`] = `${body.name}!`
    lines[`solar-find-${bodyId}`] = body.find
    lines[`solar-fact-${bodyId}`] = body.fact
  }
  for (const [pictureId, text] of Object.entries(starPictureTexts)) {
    lines[`solar-stars-${pictureId}`] = text
  }
  return lines
}

export const solarVoiceLines = buildSolarVoiceLines()
