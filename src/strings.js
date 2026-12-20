export const galleryTitle = 'Daba Daba'
export const homeLabel = 'Kthehu te harta'

export const gameTitles = {
  farm: 'Ferma e kafshëve',
  balloons: 'Tullumbacet',
  feed: 'Ushqe kafshën',
  train: 'Treni i formave',
  letters: 'Shkronjat',
  numbers: 'Numrat',
  maze: 'Labirinti',
  puzzle: 'Pazëlli',
  memory: 'Kujtesa',
  castle: 'Kush fshihet?',
}

export const animalWords = {
  cow: { emoji: '🐄', name: 'Lopa', call: 'Muuu!', question: 'Ku është lopa?', feed: 'Ushqe lopën!' },
  dog: { emoji: '🐕', name: 'Qeni', call: 'Ham, ham!', question: 'Ku është qeni?', feed: 'Ushqe qenin!' },
  cat: { emoji: '🐈', name: 'Macja', call: 'Mjau!', question: 'Ku është macja?', feed: 'Ushqe macen!' },
  sheep: { emoji: '🐑', name: 'Delja', call: 'Beee!', question: 'Ku është delja?', feed: 'Ushqe delen!' },
  pig: { emoji: '🐖', name: 'Derri', call: 'Hrr, hrr!', question: 'Ku është derri?', feed: 'Ushqe derrin!' },
  duck: { emoji: '🦆', name: 'Rosa', call: 'Kuak, kuak!', question: 'Ku është rosa?', feed: 'Ushqe rosën!' },
  horse: { emoji: '🐎', name: 'Kali', call: 'Iii-ha-ha!', question: 'Ku është kali?', feed: 'Ushqe kalin!' },
  goat: { emoji: '🐐', name: 'Dhia', call: 'Meee!', question: 'Ku është dhia?', feed: 'Ushqe dhinë!' },
  rabbit: { emoji: '🐇', name: 'Lepuri', call: 'Hop, hop!', question: 'Ku është lepuri?', feed: 'Ushqe lepurin!' },
  mouse: { emoji: '🐁', name: 'Miu', call: 'Ciu, ciu!', question: 'Ku është miu?', feed: 'Ushqe miun!' },
  bear: { emoji: '🐻', name: 'Ariu', call: 'Grrr!', question: 'Ku është ariu?', feed: 'Ushqe ariun!' },
  lion: { emoji: '🦁', name: 'Luani', call: 'Roaar!', question: 'Ku është luani?', feed: 'Ushqe luanin!' },
  elephant: { emoji: '🐘', name: 'Elefanti', call: 'Truuu!', question: 'Ku është elefanti?', feed: 'Ushqe elefantin!' },
  hen: { emoji: '🐔', name: 'Pula', call: 'Ko, ko, ko!', question: 'Ku është pula?', feed: 'Ushqe pulën!' },
  rooster: { emoji: '🐓', name: 'Gjeli', call: 'Kikiriku!', question: 'Ku është gjeli?', feed: 'Ushqe gjelin!' },
  chick: { emoji: '🐤', name: 'Zogu', call: 'Piu, piu!', question: 'Ku është zogu?', feed: 'Ushqe zogun!' },
}

export const foodWords = {
  apple: { emoji: '🍎', want: 'Dua mollë!' },
  carrot: { emoji: '🥕', want: 'Dua karota!' },
  banana: { emoji: '🍌', want: 'Dua banane!' },
}

export const colorWords = {
  red: { name: 'E kuqe!', find: 'Gjej tullumbacen e kuqe!' },
  blue: { name: 'Blu!', find: 'Gjej tullumbacen blu!' },
  yellow: { name: 'E verdhë!', find: 'Gjej tullumbacen e verdhë!' },
  green: { name: 'E gjelbër!', find: 'Gjej tullumbacen e gjelbër!' },
  orange: { name: 'Portokalli!', find: 'Gjej tullumbacen portokalli!' },
  pink: { name: 'Rozë!', find: 'Gjej tullumbacen rozë!' },
}

export const shapeWords = {
  circle: { glyph: '●', name: 'Rrethi!', wanted: 'rrethin', gender: 'masculine' },
  square: { glyph: '■', name: 'Katrori!', wanted: 'katrorin', gender: 'masculine' },
  triangle: { glyph: '▲', name: 'Trekëndëshi!', wanted: 'trekëndëshin', gender: 'masculine' },
  star: { glyph: '★', name: 'Ylli!', wanted: 'yllin', gender: 'masculine' },
  heart: { glyph: '♥', name: 'Zemra!', wanted: 'zemrën', gender: 'feminine' },
  diamond: { glyph: '◆', name: 'Rombi!', wanted: 'rombin', gender: 'masculine' },
  moon: { glyph: '☾', name: 'Hëna!', wanted: 'hënën', gender: 'feminine' },
}

const colorAfterNoun = {
  red: { masculine: 'e kuq', feminine: 'e kuqe' },
  blue: { masculine: 'blu', feminine: 'blu' },
  yellow: { masculine: 'e verdhë', feminine: 'e verdhë' },
  green: { masculine: 'e gjelbër', feminine: 'e gjelbër' },
  orange: { masculine: 'portokalli', feminine: 'portokalli' },
  pink: { masculine: 'rozë', feminine: 'rozë' },
}

export function findShapeText(shapeId) {
  return `Gjej ${shapeWords[shapeId].wanted}!`
}

export function findColoredShapeText(shapeId, colorId) {
  const { wanted, gender } = shapeWords[shapeId]
  return `Gjej ${wanted} ${colorAfterNoun[colorId][gender]}!`
}

export const hideQuestion = 'Kush fshihet?'
export const hideCall = 'Dëgjo mirë! Kush fshihet në kështjellë?'

export const collectionTitle = 'Koleksioni im'
export const mysteryAnimalText = 'Gjeje në lojëra!'

export function collectionCountText(foundCount, animalCount) {
  return `${collectionTitle}: ${foundCount} / ${animalCount}`
}

export const levelWord = 'Niveli'
export const levelCheer = 'Bravo, ia dole!'
export const highestGameLevel = 6

export const numberWords = ['Një!', 'Dy!', 'Tre!', 'Katër!', 'Pesë!']

export const praiseWords = ['Bravo!', 'Të lumtë!', 'Shumë mirë!']

export const thanksWord = 'Faleminderit!'

export const trainCall = 'Çuf, çuf!'

function buildVoiceLines() {
  const lines = { thanks: thanksWord, train: trainCall, 'hide-who': hideCall }
  for (const [animalId, words] of Object.entries(animalWords)) {
    lines[`animal-${animalId}`] = `${words.name}! ${words.call}`
    lines[`find-animal-${animalId}`] = words.question
    lines[`feed-${animalId}`] = words.feed
  }
  for (const [foodId, words] of Object.entries(foodWords)) {
    lines[`want-${foodId}`] = words.want
  }
  for (const [colorId, words] of Object.entries(colorWords)) {
    lines[`color-${colorId}`] = words.name
    lines[`find-color-${colorId}`] = words.find
  }
  for (const [shapeId, words] of Object.entries(shapeWords)) {
    lines[`shape-${shapeId}`] = words.name
    lines[`find-shape-${shapeId}`] = findShapeText(shapeId)
    for (const colorId of Object.keys(colorAfterNoun)) {
      lines[`find-shape-${shapeId}-${colorId}`] = findColoredShapeText(shapeId, colorId)
    }
  }
  for (let levelNumber = 2; levelNumber <= highestGameLevel; levelNumber++) {
    lines[`level-${levelNumber}`] = `${levelCheer} ${levelWord} ${levelNumber}!`
  }
  numberWords.forEach((word, index) => {
    lines[`number-${index + 1}`] = word
  })
  praiseWords.forEach((word, index) => {
    lines[`praise-${index}`] = word
  })
  return lines
}

export const voiceLines = buildVoiceLines()
