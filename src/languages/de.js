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
  solar: 'Sonnensystem',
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
    'Die Planeten, die Sterne und die Raumfahrzeuge nutzen Karten, Modelle und Daten der NASA und des US Geological Survey. Sie haben dieses Spiel weder gemacht noch geprüft.',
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

export const solarWords = {
  launch: 'Es ist Nacht! Tippe auf die Rakete!',
  liftOff: 'Wir fliegen los!',
  finished: 'Du hast das ganze Sonnensystem besucht!',
  missions: [
    'Die Sonne, die Erde und der Mond!',
    'Satelliten fliegen um die Erde!',
    'Die kleinen Planeten sind nah an der Sonne!',
    'Die Riesenplaneten sind weit weg von der Sonne!',
    'Auch andere Planeten haben Monde!',
    'Das ist unser Sonnensystem!',
  ],
  tapStars: 'Tippe auf die Sterne! Jeder Stern ist eine ferne Sonne.',
  starPictures: {
    dipper: 'Der Große Wagen! Sieben Sterne.',
    cassiopeia: 'Kassiopeia! Fünf Sterne wie der Buchstabe W.',
    orion: 'Orion! Drei Sterne in einer Reihe sind sein Gürtel.',
  },
  bodies: {
    sun: { name: 'Die Sonne', find: 'Finde die Sonne!', fact: 'Die Sonne ist ein Stern. Sie wärmt uns.' },
    mercury: { name: 'Merkur', find: 'Finde den Merkur!', fact: 'Merkur ist der kleinste Planet.' },
    venus: { name: 'Venus', find: 'Finde die Venus!', fact: 'Venus ist der heißeste Planet.' },
    earth: { name: 'Die Erde', find: 'Finde die Erde!', fact: 'Die Erde ist unser Zuhause.' },
    moon: { name: 'Der Mond', find: 'Finde den Mond!', fact: 'Der Mond kreist um die Erde.' },
    mars: { name: 'Mars', find: 'Finde den Mars!', fact: 'Mars ist der rote Planet.' },
    jupiter: { name: 'Jupiter', find: 'Finde den Jupiter!', fact: 'Jupiter ist der größte Planet.' },
    saturn: { name: 'Saturn', find: 'Finde den Saturn!', fact: 'Saturn hat große Ringe.' },
    uranus: { name: 'Uranus', find: 'Finde den Uranus!', fact: 'Uranus dreht sich im Liegen.' },
    neptune: { name: 'Neptun', find: 'Finde den Neptun!', fact: 'Neptun ist am weitesten von der Sonne weg.' },
    io: { name: 'Io', find: 'Finde den Mond Io!', fact: 'Der Mond Io hat Hunderte Vulkane.' },
    europa: { name: 'Europa', find: 'Finde den Mond Europa!', fact: 'Der Mond Europa ist mit Eis bedeckt.' },
    ganymede: { name: 'Ganymed', find: 'Finde den Mond Ganymed!', fact: 'Ganymed ist der größte Mond.' },
    titan: { name: 'Titan', find: 'Finde den Mond Titan!', fact: 'Der Mond Titan hat Wolken, Regen und Seen.' },
    iss: { name: 'Die Raumstation', find: 'Finde die Raumstation!', fact: 'In der Raumstation leben Astronauten.' },
    hubble: {
      name: 'Das Hubble-Teleskop',
      find: 'Finde das Hubble-Teleskop!',
      fact: 'Hubble macht Bilder von den Sternen.',
    },
    starlink: {
      name: 'Die Starlink-Satelliten',
      find: 'Finde die Starlink-Satelliten!',
      fact: 'Starlink-Satelliten bringen das Internet.',
    },
    gps: { name: 'Der GPS-Satellit', find: 'Finde den GPS-Satelliten!', fact: 'Der GPS-Satellit zeigt uns den Weg.' },
    weatherSatellite: {
      name: 'Der Wettersatellit',
      find: 'Finde den Wettersatelliten!',
      fact: 'Der Wettersatellit bleibt über einem Ort und sieht die Wolken.',
    },
  },
}
