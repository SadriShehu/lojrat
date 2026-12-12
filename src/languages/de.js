const shapesToFind = {
  circle: { noun: 'Kreis', gender: 'masculine' },
  square: { noun: 'Quadrat', gender: 'neuter' },
  triangle: { noun: 'Dreieck', gender: 'neuter' },
  star: { noun: 'Stern', gender: 'masculine' },
  heart: { noun: 'Herz', gender: 'neuter' },
  diamond: { noun: 'Raute', gender: 'feminine' },
  moon: { noun: 'Mond', gender: 'masculine' },
}

const wantedArticles = { masculine: 'den', feminine: 'die', neuter: 'das' }

const colorBeforeNoun = {
  red: { masculine: 'roten', feminine: 'rote', neuter: 'rote' },
  blue: { masculine: 'blauen', feminine: 'blaue', neuter: 'blaue' },
  yellow: { masculine: 'gelben', feminine: 'gelbe', neuter: 'gelbe' },
  green: { masculine: 'grünen', feminine: 'grüne', neuter: 'grüne' },
  orange: { masculine: 'orangen', feminine: 'orange', neuter: 'orange' },
  pink: { masculine: 'rosa', feminine: 'rosa', neuter: 'rosa' },
}

export const gameTitles = {
  farm: 'Bauernhof',
  balloons: 'Luftballons',
  feed: 'Füttere das Tier',
  train: 'Formenzug',
  letters: 'Buchstaben',
  numbers: 'Zahlen',
  maze: 'Labyrinth',
  puzzle: 'Puzzle',
  memory: 'Memory',
  castle: 'Wer versteckt sich?',
}

export const collectionTitle = 'Meine Sammlung'
export const homeLabel = 'Zurück zur Karte'

export const animals = {
  cow: { name: 'Die Kuh', call: 'Muh!', question: 'Wo ist die Kuh?', feed: 'Füttere die Kuh!' },
  dog: { name: 'Der Hund', call: 'Wau, wau!', question: 'Wo ist der Hund?', feed: 'Füttere den Hund!' },
  cat: { name: 'Die Katze', call: 'Miau!', question: 'Wo ist die Katze?', feed: 'Füttere die Katze!' },
  sheep: { name: 'Das Schaf', call: 'Mäh!', question: 'Wo ist das Schaf?', feed: 'Füttere das Schaf!' },
  pig: { name: 'Das Schwein', call: 'Oink, oink!', question: 'Wo ist das Schwein?', feed: 'Füttere das Schwein!' },
  duck: { name: 'Die Ente', call: 'Quak, quak!', question: 'Wo ist die Ente?', feed: 'Füttere die Ente!' },
  horse: { name: 'Das Pferd', call: 'Wieher!', question: 'Wo ist das Pferd?', feed: 'Füttere das Pferd!' },
  goat: { name: 'Die Ziege', call: 'Meck, meck!', question: 'Wo ist die Ziege?', feed: 'Füttere die Ziege!' },
  rabbit: { name: 'Der Hase', call: 'Hopp, hopp!', question: 'Wo ist der Hase?', feed: 'Füttere den Hasen!' },
  mouse: { name: 'Die Maus', call: 'Piep, piep!', question: 'Wo ist die Maus?', feed: 'Füttere die Maus!' },
  bear: { name: 'Der Bär', call: 'Brumm!', question: 'Wo ist der Bär?', feed: 'Füttere den Bären!' },
  lion: { name: 'Der Löwe', call: 'Roaar!', question: 'Wo ist der Löwe?', feed: 'Füttere den Löwen!' },
  elephant: {
    name: 'Der Elefant',
    call: 'Törööö!',
    question: 'Wo ist der Elefant?',
    feed: 'Füttere den Elefanten!',
  },
  hen: { name: 'Das Huhn', call: 'Gack, gack!', question: 'Wo ist das Huhn?', feed: 'Füttere das Huhn!' },
  rooster: { name: 'Der Hahn', call: 'Kikeriki!', question: 'Wo ist der Hahn?', feed: 'Füttere den Hahn!' },
  chick: { name: 'Das Küken', call: 'Piep, piep!', question: 'Wo ist das Küken?', feed: 'Füttere das Küken!' },
}

export const foodWishes = {
  apple: 'Ich möchte einen Apfel!',
  carrot: 'Ich möchte eine Karotte!',
  banana: 'Ich möchte eine Banane!',
}

export const colors = {
  red: { name: 'Rot!', find: 'Finde den roten Luftballon!' },
  blue: { name: 'Blau!', find: 'Finde den blauen Luftballon!' },
  yellow: { name: 'Gelb!', find: 'Finde den gelben Luftballon!' },
  green: { name: 'Grün!', find: 'Finde den grünen Luftballon!' },
  orange: { name: 'Orange!', find: 'Finde den orangen Luftballon!' },
  pink: { name: 'Rosa!', find: 'Finde den rosa Luftballon!' },
}

export const shapeNames = {
  circle: 'Der Kreis!',
  square: 'Das Quadrat!',
  triangle: 'Das Dreieck!',
  star: 'Der Stern!',
  heart: 'Das Herz!',
  diamond: 'Die Raute!',
  moon: 'Der Mond!',
}

export function findShapeText(shapeId) {
  const { noun, gender } = shapesToFind[shapeId]
  return `Finde ${wantedArticles[gender]} ${noun}!`
}

export function findColoredShapeText(shapeId, colorId) {
  const { noun, gender } = shapesToFind[shapeId]
  return `Finde ${wantedArticles[gender]} ${colorBeforeNoun[colorId][gender]} ${noun}!`
}

export const hideQuestion = 'Wer versteckt sich?'
export const hideCall = 'Hör gut zu! Wer versteckt sich im Schloss?'

export const mysteryAnimalText = 'Finde es in den Spielen!'

export const digitWords = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun']

export const parentWords = {
  settingsTitle: 'Einstellungen',
  gateTitle: 'Nur für Erwachsene',
  gateTask: 'Tippen Sie diese Zahlen ein:',
  music: 'Musik',
  language: 'Sprache',
  about: 'Über das Spiel',
  privacy: 'Datenschutz',
  forget: 'Fortschritt löschen',
  forgetQuestion: 'Sollen die Tiere der Sammlung und der gewählte Freund gelöscht werden?',
  forgetYes: 'Ja, löschen',
  forgetNo: 'Nein',
  close: 'Schließen',
  back: 'Zurück',
  version: 'Version',
  aboutText: [
    'Daba Daba ist ein kostenloses Spiel für kleine Kinder. Das Kind lernt beim Spielen Tiere, Farben, Formen, Buchstaben und Zahlen.',
    'Das Spiel hat keine Werbung und keine Käufe.',
    'Die Bilder, die Modelle, die Stimme und die Musik wurden mit Werkzeugen der künstlichen Intelligenz gemacht.',
  ],
  privacyText: [
    'Daba Daba sammelt keine Daten über das Kind oder über Sie.',
    'Das Spiel braucht kein Konto. Es hat keine Werbung, keine Käufe und keine Links, die aus dem Spiel führen.',
    'Auf diesem Gerät werden nur vier Dinge gespeichert: die Tiere der Sammlung, der gewählte Freund, die Musik-Einstellung und die Sprache. Sie werden nirgendwohin gesendet.',
    'Zum Löschen nutzen Sie „Fortschritt löschen“ oder löschen Sie das Spiel vom Gerät.',
  ],
}

export const levelWord = 'Level'
export const levelCheer = 'Bravo, geschafft!'

export const numberNames = ['eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn']

export const praiseWords = ['Bravo!', 'Super!', 'Sehr gut!']

export const thanksWord = 'Danke!'

export const trainCall = 'Tschu, tschu!'

export const letterFigureNames = {
  cow: 'Kuh',
  dog: 'Hund',
  cat: 'Katze',
  sheep: 'Schaf',
  duck: 'Ente',
  ball: 'Ball',
  fish: 'Fisch',
  star: 'Stern',
  heart: 'Herz',
  moon: 'Mond',
  banana: 'Banane',
  carrot: 'Karotte',
  egg: 'Ei',
  iceCream: 'Eis',
  clock: 'Uhr',
  butterfly: 'Schmetterling',
}

export const extraWrongLetters = ['A', 'O', 'T', 'L', 'R', 'D', 'N']

export const lookAlikeLetterGroups = ['EF', 'BR', 'UO', 'MN', 'HK', 'TL']

export function spokenLetterName(letter) {
  return letter
}

export function firstLetterQuestionText(figureName) {
  return `${figureName}! Womit beginnt das Wort?`
}

export function findLetterText(letter) {
  return `Finde den Buchstaben ${letter}!`
}

export const countablePlurals = {
  apple: 'Äpfel',
  balloon: 'Luftballons',
  star: 'Sterne',
  ball: 'Bälle',
  duck: 'Enten',
  heart: 'Herzen',
}

export function howManyText(plural) {
  return `Wie viele ${plural} sind es?`
}

export function findNumberText(number) {
  return `Finde die Zahl ${number}!`
}

export const mazeLeads = {
  rabbit: 'Bring den Hasen zur Karotte!',
  mouse: 'Bring die Maus zum Käse!',
  dog: 'Bring den Hund zum Knochen!',
  cat: 'Bring die Katze zum Fisch!',
  cow: 'Bring die Kuh zum Gras!',
  sheep: 'Bring das Schaf zum Gras!',
  pig: 'Bring das Schwein zum Apfel!',
  horse: 'Bring das Pferd zum Apfel!',
  duck: 'Bring die Ente zum Brot!',
  bear: 'Bring den Bären zum Honig!',
}

export const tryAnotherWayText = 'Versuch einen anderen Weg!'

export const memoryLookText = 'Schau gut hin!'
export const memoryStartText = 'Finde die Paare!'

export const puzzleStartText = 'Baue das Bild!'

export const puzzleFigureNames = {
  cow: 'Die Kuh',
  dog: 'Der Hund',
  cat: 'Die Katze',
  apple: 'Der Apfel',
  train: 'Der Zug',
  duck: 'Die Ente',
  sun: 'Die Sonne',
  car: 'Das Auto',
  fish: 'Der Fisch',
  butterfly: 'Der Schmetterling',
}
