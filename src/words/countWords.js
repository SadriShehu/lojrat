export const numberNames = [
  'një',
  'dy',
  'tre',
  'katër',
  'pesë',
  'gjashtë',
  'shtatë',
  'tetë',
  'nëntë',
  'dhjetë',
]

export const countablePlurals = {
  apple: 'mollë',
  balloon: 'tullumbace',
  star: 'yje',
  ball: 'topa',
  duck: 'rosa',
  heart: 'zemra',
}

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
  return `Sa ${countablePlurals[countableId]} janë?`
}

export function findNumberText(number) {
  return `Gjej numrin ${number}!`
}

function buildCountVoiceLines() {
  const lines = {}
  numberNames.forEach((name, index) => {
    const number = index + 1
    lines[`count-${number}`] = numberWord(number)
    lines[`find-number-${number}`] = `Gjej numrin ${name}!`
  })
  for (const countableId of Object.keys(countablePlurals)) {
    lines[`how-many-${countableId}`] = howManyText(countableId)
  }
  return lines
}

export const countVoiceLines = buildCountVoiceLines()
