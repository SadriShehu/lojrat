const shapesToFind = {
  circle: 'circle',
  square: 'square',
  triangle: 'triangle',
  star: 'star',
  heart: 'heart',
  diamond: 'diamond',
  moon: 'moon',
}

const colorBeforeNoun = {
  red: 'red',
  blue: 'blue',
  yellow: 'yellow',
  green: 'green',
  orange: 'orange',
  pink: 'pink',
}

export const gameTitles = {
  farm: 'Animal farm',
  balloons: 'Balloons',
  feed: 'Feed the animal',
  train: 'Shape train',
  letters: 'Letters',
  numbers: 'Numbers',
  maze: 'Maze',
  puzzle: 'Puzzle',
  memory: 'Memory',
  castle: 'Who is hiding?',
  solar: 'Solar system',
}

export const collectionTitle = 'My collection'
export const homeLabel = 'Back to the map'

export const animals = {
  cow: { name: 'Cow', call: 'Moo!', question: 'Where is the cow?', feed: 'Feed the cow!' },
  dog: { name: 'Dog', call: 'Woof, woof!', question: 'Where is the dog?', feed: 'Feed the dog!' },
  cat: { name: 'Cat', call: 'Meow!', question: 'Where is the cat?', feed: 'Feed the cat!' },
  sheep: { name: 'Sheep', call: 'Baa!', question: 'Where is the sheep?', feed: 'Feed the sheep!' },
  pig: { name: 'Pig', call: 'Oink, oink!', question: 'Where is the pig?', feed: 'Feed the pig!' },
  duck: { name: 'Duck', call: 'Quack, quack!', question: 'Where is the duck?', feed: 'Feed the duck!' },
  horse: { name: 'Horse', call: 'Neigh!', question: 'Where is the horse?', feed: 'Feed the horse!' },
  goat: { name: 'Goat', call: 'Maa!', question: 'Where is the goat?', feed: 'Feed the goat!' },
  rabbit: { name: 'Rabbit', call: 'Hop, hop!', question: 'Where is the rabbit?', feed: 'Feed the rabbit!' },
  mouse: { name: 'Mouse', call: 'Squeak, squeak!', question: 'Where is the mouse?', feed: 'Feed the mouse!' },
  bear: { name: 'Bear', call: 'Grrr!', question: 'Where is the bear?', feed: 'Feed the bear!' },
  lion: { name: 'Lion', call: 'Roar!', question: 'Where is the lion?', feed: 'Feed the lion!' },
  elephant: { name: 'Elephant', call: 'Toot!', question: 'Where is the elephant?', feed: 'Feed the elephant!' },
  hen: { name: 'Hen', call: 'Cluck, cluck!', question: 'Where is the hen?', feed: 'Feed the hen!' },
  rooster: {
    name: 'Rooster',
    call: 'Cock-a-doodle-doo!',
    question: 'Where is the rooster?',
    feed: 'Feed the rooster!',
  },
  chick: { name: 'Chick', call: 'Cheep, cheep!', question: 'Where is the chick?', feed: 'Feed the chick!' },
}

export const foodWishes = {
  apple: 'I want an apple!',
  carrot: 'I want a carrot!',
  banana: 'I want a banana!',
}

export const colors = {
  red: { name: 'Red!', find: 'Find the red balloon!' },
  blue: { name: 'Blue!', find: 'Find the blue balloon!' },
  yellow: { name: 'Yellow!', find: 'Find the yellow balloon!' },
  green: { name: 'Green!', find: 'Find the green balloon!' },
  orange: { name: 'Orange!', find: 'Find the orange balloon!' },
  pink: { name: 'Pink!', find: 'Find the pink balloon!' },
}

export const shapeNames = {
  circle: 'Circle!',
  square: 'Square!',
  triangle: 'Triangle!',
  star: 'Star!',
  heart: 'Heart!',
  diamond: 'Diamond!',
  moon: 'Moon!',
}

export function findShapeText(shapeId) {
  return `Find the ${shapesToFind[shapeId]}!`
}

export function findColoredShapeText(shapeId, colorId) {
  return `Find the ${colorBeforeNoun[colorId]} ${shapesToFind[shapeId]}!`
}

export const hideQuestion = 'Who is hiding?'
export const hideCall = 'Listen! Who is hiding in the castle?'

export const mysteryAnimalText = 'Find it in the games!'

export const digitWords = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']

export const parentWords = {
  settingsTitle: 'Settings',
  gateTitle: 'For grown-ups only',
  gateTask: 'Type these numbers:',
  music: 'Music',
  language: 'Language',
  about: 'About the game',
  privacy: 'Privacy',
  forget: 'Reset progress',
  forgetQuestion: 'Remove the animals of the collection and the chosen friend?',
  forgetYes: 'Yes, remove them',
  forgetNo: 'No',
  close: 'Close',
  back: 'Back',
  version: 'Version',
  aboutText: [
    'Daba Daba is a free game for small children. The child learns animals, colours, shapes, letters and numbers while playing.',
    'The game has no ads and no purchases.',
    'The pictures, the models, the voice and the music were made with artificial intelligence tools.',
    'The planets, the stars and the spacecraft use maps, models and data from NASA and the US Geological Survey. They did not make or check this game.',
  ],
  privacyText: [
    'Daba Daba collects no data about the child or about you.',
    'The game needs no account. It has no ads, no purchases and no links that go out of the game.',
    'This device keeps only four things: the animals of the collection, the chosen friend, the music setting and the language. They are not sent anywhere.',
    'To delete them, use “Reset progress” or delete the game from the device.',
  ],
}

export const levelWord = 'Level'
export const levelCheer = 'Bravo, you did it!'

export const numberNames = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']

export const praiseWords = ['Bravo!', 'Well done!', 'Very good!']

export const thanksWord = 'Thank you!'

export const trainCall = 'Choo, choo!'

export const letterFigureNames = {
  cow: 'Cow',
  dog: 'Dog',
  cat: 'Cat',
  sheep: 'Sheep',
  duck: 'Duck',
  ball: 'Ball',
  fish: 'Fish',
  star: 'Star',
  heart: 'Heart',
  moon: 'Moon',
  banana: 'Banana',
  carrot: 'Carrot',
  egg: 'Egg',
  iceCream: 'Ice cream',
  clock: 'Clock',
  butterfly: 'Butterfly',
}

export const extraWrongLetters = ['A', 'O', 'P', 'T', 'L', 'R']

export const lookAlikeLetterGroups = ['CO', 'BPR', 'EF', 'ITL']

export function spokenLetterName(letter) {
  return letter
}

export function firstLetterQuestionText(figureName) {
  return `${figureName}! What does it start with?`
}

export function findLetterText(letter) {
  return `Find the letter ${letter}!`
}

export const countablePlurals = {
  apple: 'apples',
  balloon: 'balloons',
  star: 'stars',
  ball: 'balls',
  duck: 'ducks',
  heart: 'hearts',
}

export function howManyText(plural) {
  return `How many ${plural} are there?`
}

export function findNumberText(number) {
  return `Find the number ${number}!`
}

export const mazeLeads = {
  rabbit: 'Take the rabbit to the carrot!',
  mouse: 'Take the mouse to the cheese!',
  dog: 'Take the dog to the bone!',
  cat: 'Take the cat to the fish!',
  cow: 'Take the cow to the grass!',
  sheep: 'Take the sheep to the grass!',
  pig: 'Take the pig to the apple!',
  horse: 'Take the horse to the apple!',
  duck: 'Take the duck to the bread!',
  bear: 'Take the bear to the honey!',
}

export const tryAnotherWayText = 'Try another way!'

export const memoryLookText = 'Look carefully!'
export const memoryStartText = 'Find the pairs!'

export const puzzleStartText = 'Build the picture!'

export const puzzleFigureNames = {
  cow: 'Cow',
  dog: 'Dog',
  cat: 'Cat',
  apple: 'Apple',
  train: 'Train',
  duck: 'Duck',
  sun: 'Sun',
  car: 'Car',
  fish: 'Fish',
  butterfly: 'Butterfly',
}

export const solarWords = {
  launch: 'Night is here! Tap the rocket!',
  liftOff: 'Lift-off!',
  finished: 'You visited the whole solar system!',
  missions: [
    'The Sun, the Earth and the Moon!',
    'Satellites fly around the Earth!',
    'The small planets are near the Sun!',
    'The giant planets are far from the Sun!',
    'Other planets have moons too!',
    'This is our solar system!',
  ],
  tapStars: 'Tap the stars! Each star is a sun, far away.',
  starPictures: {
    dipper: 'The Big Dipper! Seven stars like a big spoon.',
    cassiopeia: 'Cassiopeia! Five stars like the letter W.',
    orion: 'Orion! Three stars in a row are his belt.',
  },
  bodies: {
    sun: { name: 'The Sun', find: 'Find the Sun!', fact: 'The Sun is a star. It keeps us warm.' },
    mercury: { name: 'Mercury', find: 'Find Mercury!', fact: 'Mercury is the smallest planet.' },
    venus: { name: 'Venus', find: 'Find Venus!', fact: 'Venus is the hottest planet.' },
    earth: { name: 'The Earth', find: 'Find the Earth!', fact: 'The Earth is our home.' },
    moon: { name: 'The Moon', find: 'Find the Moon!', fact: 'The Moon goes around the Earth.' },
    mars: { name: 'Mars', find: 'Find Mars!', fact: 'Mars is the red planet.' },
    jupiter: { name: 'Jupiter', find: 'Find Jupiter!', fact: 'Jupiter is the biggest planet.' },
    saturn: { name: 'Saturn', find: 'Find Saturn!', fact: 'Saturn has big rings.' },
    uranus: { name: 'Uranus', find: 'Find Uranus!', fact: 'Uranus spins lying on its side.' },
    neptune: { name: 'Neptune', find: 'Find Neptune!', fact: 'Neptune is the planet farthest from the Sun.' },
    io: { name: 'Io', find: 'Find the moon Io!', fact: 'The moon Io has hundreds of volcanoes.' },
    europa: { name: 'Europa', find: 'Find the moon Europa!', fact: 'The moon Europa is covered with ice.' },
    ganymede: { name: 'Ganymede', find: 'Find the moon Ganymede!', fact: 'Ganymede is the biggest moon.' },
    titan: { name: 'Titan', find: 'Find the moon Titan!', fact: 'The moon Titan has clouds, rain and lakes.' },
    iss: { name: 'The space station', find: 'Find the space station!', fact: 'Astronauts live in the space station.' },
    hubble: { name: 'The Hubble telescope', find: 'Find the Hubble telescope!', fact: 'Hubble takes pictures of the stars.' },
    starlink: {
      name: 'The Starlink satellites',
      find: 'Find the Starlink satellites!',
      fact: 'Starlink satellites bring the internet.',
    },
    gps: { name: 'The GPS satellite', find: 'Find the GPS satellite!', fact: 'The GPS satellite shows us the way.' },
    weatherSatellite: {
      name: 'The weather satellite',
      find: 'Find the weather satellite!',
      fact: 'The weather satellite stays above one place and watches the clouds.',
    },
  },
}
