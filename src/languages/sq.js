const VOWELS = ['A', 'E', 'I', 'O', 'U', 'Y']

const shapesToFind = {
  circle: { wanted: 'rrethin', gender: 'masculine' },
  square: { wanted: 'katrorin', gender: 'masculine' },
  triangle: { wanted: 'trekëndëshin', gender: 'masculine' },
  star: { wanted: 'yllin', gender: 'masculine' },
  heart: { wanted: 'zemrën', gender: 'feminine' },
  diamond: { wanted: 'rombin', gender: 'masculine' },
  moon: { wanted: 'hënën', gender: 'feminine' },
}

const colorAfterNoun = {
  red: { masculine: 'e kuq', feminine: 'e kuqe' },
  blue: { masculine: 'blu', feminine: 'blu' },
  yellow: { masculine: 'e verdhë', feminine: 'e verdhë' },
  green: { masculine: 'e gjelbër', feminine: 'e gjelbër' },
  orange: { masculine: 'portokalli', feminine: 'portokalli' },
  pink: { masculine: 'rozë', feminine: 'rozë' },
}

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

export const collectionTitle = 'Koleksioni im'
export const homeLabel = 'Kthehu te harta'

export const animals = {
  cow: { name: 'Lopa', call: 'Muuu!', question: 'Ku është lopa?', feed: 'Ushqe lopën!' },
  dog: { name: 'Qeni', call: 'Ham, ham!', question: 'Ku është qeni?', feed: 'Ushqe qenin!' },
  cat: { name: 'Macja', call: 'Mjau!', question: 'Ku është macja?', feed: 'Ushqe macen!' },
  sheep: { name: 'Delja', call: 'Beee!', question: 'Ku është delja?', feed: 'Ushqe delen!' },
  pig: { name: 'Derri', call: 'Hrr, hrr!', question: 'Ku është derri?', feed: 'Ushqe derrin!' },
  duck: { name: 'Rosa', call: 'Kuak, kuak!', question: 'Ku është rosa?', feed: 'Ushqe rosën!' },
  horse: { name: 'Kali', call: 'Iii-ha-ha!', question: 'Ku është kali?', feed: 'Ushqe kalin!' },
  goat: { name: 'Dhia', call: 'Meee!', question: 'Ku është dhia?', feed: 'Ushqe dhinë!' },
  rabbit: { name: 'Lepuri', call: 'Hop, hop!', question: 'Ku është lepuri?', feed: 'Ushqe lepurin!' },
  mouse: { name: 'Miu', call: 'Ciu, ciu!', question: 'Ku është miu?', feed: 'Ushqe miun!' },
  bear: { name: 'Ariu', call: 'Grrr!', question: 'Ku është ariu?', feed: 'Ushqe ariun!' },
  lion: { name: 'Luani', call: 'Roaar!', question: 'Ku është luani?', feed: 'Ushqe luanin!' },
  elephant: { name: 'Elefanti', call: 'Truuu!', question: 'Ku është elefanti?', feed: 'Ushqe elefantin!' },
  hen: { name: 'Pula', call: 'Ko, ko, ko!', question: 'Ku është pula?', feed: 'Ushqe pulën!' },
  rooster: { name: 'Gjeli', call: 'Kikiriku!', question: 'Ku është gjeli?', feed: 'Ushqe gjelin!' },
  chick: { name: 'Zogu', call: 'Piu, piu!', question: 'Ku është zogu?', feed: 'Ushqe zogun!' },
}

export const foodWishes = {
  apple: 'Dua mollë!',
  carrot: 'Dua karota!',
  banana: 'Dua banane!',
}

export const colors = {
  red: { name: 'E kuqe!', find: 'Gjej tullumbacen e kuqe!' },
  blue: { name: 'Blu!', find: 'Gjej tullumbacen blu!' },
  yellow: { name: 'E verdhë!', find: 'Gjej tullumbacen e verdhë!' },
  green: { name: 'E gjelbër!', find: 'Gjej tullumbacen e gjelbër!' },
  orange: { name: 'Portokalli!', find: 'Gjej tullumbacen portokalli!' },
  pink: { name: 'Rozë!', find: 'Gjej tullumbacen rozë!' },
}

export const shapeNames = {
  circle: 'Rrethi!',
  square: 'Katrori!',
  triangle: 'Trekëndëshi!',
  star: 'Ylli!',
  heart: 'Zemra!',
  diamond: 'Rombi!',
  moon: 'Hëna!',
}

export function findShapeText(shapeId) {
  return `Gjej ${shapesToFind[shapeId].wanted}!`
}

export function findColoredShapeText(shapeId, colorId) {
  const { wanted, gender } = shapesToFind[shapeId]
  return `Gjej ${wanted} ${colorAfterNoun[colorId][gender]}!`
}

export const hideQuestion = 'Kush fshihet?'
export const hideCall = 'Dëgjo mirë! Kush fshihet në kështjellë?'

export const mysteryAnimalText = 'Gjeje në lojëra!'

export const digitWords = ['zero', 'një', 'dy', 'tre', 'katër', 'pesë', 'gjashtë', 'shtatë', 'tetë', 'nëntë']

export const parentWords = {
  settingsTitle: 'Cilësimet',
  gateTitle: 'Vetëm për të rriturit',
  gateTask: 'Shkruani këta numra:',
  music: 'Muzika',
  language: 'Gjuha',
  about: 'Rreth lojës',
  privacy: 'Privatësia',
  forget: 'Fshi përparimin',
  forgetQuestion: 'Të fshihen kafshët e koleksionit dhe shoku i zgjedhur?',
  forgetYes: 'Po, fshiji',
  forgetNo: 'Jo',
  close: 'Mbyll',
  back: 'Kthehu',
  version: 'Versioni',
  aboutText: [
    'Daba Daba është një lojë falas për fëmijë të vegjël. Fëmija mëson kafshët, ngjyrat, format, shkronjat dhe numrat duke luajtur.',
    'Loja nuk ka reklama dhe nuk ka blerje.',
    'Figurat, modelet, zëri dhe muzika janë bërë me mjete të inteligjencës artificiale.',
  ],
  privacyText: [
    'Daba Daba nuk mbledh asnjë të dhënë për fëmijën ose për ju.',
    'Loja nuk kërkon llogari, nuk ka reklama, nuk ka blerje dhe nuk ka lidhje që të nxjerrin jashtë lojës.',
    'Në këtë pajisje ruhen vetëm katër gjëra: kafshët e koleksionit, shoku i zgjedhur, cilësimi i muzikës dhe gjuha. Ato nuk dërgohen askund.',
    'Për t’i fshirë, përdorni «Fshi përparimin» ose fshini lojën nga pajisja.',
  ],
}

export const levelWord = 'Niveli'
export const levelCheer = 'Bravo, ia dole!'

export const numberNames = ['një', 'dy', 'tre', 'katër', 'pesë', 'gjashtë', 'shtatë', 'tetë', 'nëntë', 'dhjetë']

export const praiseWords = ['Bravo!', 'Të lumtë!', 'Shumë mirë!']

export const thanksWord = 'Faleminderit!'

export const trainCall = 'Çuf, çuf!'

export const letterFigureNames = {
  cow: 'Lopa',
  dog: 'Qeni',
  cat: 'Macja',
  sheep: 'Delja',
  duck: 'Rosa',
  ball: 'Topi',
  fish: 'Peshku',
  star: 'Ylli',
  heart: 'Zemra',
  moon: 'Hëna',
  banana: 'Bananja',
  carrot: 'Karota',
  egg: 'Veza',
  iceCream: 'Akullorja',
  clock: 'Ora',
  butterfly: 'Flutura',
}

export const extraWrongLetters = ['E', 'I', 'U', 'S']

export const lookAlikeLetterGroups = ['OQ', 'PRB', 'VY', 'EF', 'IT']

export function spokenLetterName(letter) {
  return VOWELS.includes(letter) ? letter : `${letter}ë`
}

export function firstLetterQuestionText(figureName) {
  return `${figureName}! Me çfarë fillon?`
}

export function findLetterText(letter) {
  return `Gjej shkronjën ${letter}!`
}

export const countablePlurals = {
  apple: 'mollë',
  balloon: 'tullumbace',
  star: 'yje',
  ball: 'topa',
  duck: 'rosa',
  heart: 'zemra',
}

export function howManyText(plural) {
  return `Sa ${plural} janë?`
}

export function findNumberText(number) {
  return `Gjej numrin ${number}!`
}

export const mazeLeads = {
  rabbit: 'Çoje lepurin te karota!',
  mouse: 'Çoje miun te djathi!',
  dog: 'Çoje qenin te kocka!',
  cat: 'Çoje macen te peshku!',
  cow: 'Çoje lopën te bari!',
  sheep: 'Çoje delen te bari!',
  pig: 'Çoje derrin te molla!',
  horse: 'Çoje kalin te molla!',
  duck: 'Çoje rosën te buka!',
  bear: 'Çoje ariun te mjalti!',
}

export const tryAnotherWayText = 'Provo një rrugë tjetër!'

export const memoryLookText = 'Shiko mirë!'
export const memoryStartText = 'Gjej çiftet!'

export const puzzleStartText = 'Ndërto figurën!'

export const puzzleFigureNames = {
  cow: 'Lopa',
  dog: 'Qeni',
  cat: 'Macja',
  apple: 'Molla',
  train: 'Treni',
  duck: 'Rosa',
  sun: 'Dielli',
  car: 'Makina',
  fish: 'Peshku',
  butterfly: 'Flutura',
}
