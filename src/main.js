import * as THREE from 'three'
import './styles.css'
import { startBalloons } from './games/balloons.js'
import { startCastle } from './games/castle.js'
import { startCollection } from './games/collection.js'
import { startFarm } from './games/farm.js'
import { startFeed } from './games/feed.js'
import { startLetters } from './games/letters.js'
import { startMaze } from './games/maze.js'
import { startMenu } from './games/menu.js'
import { startMemory } from './games/memory.js'
import { startNumbers } from './games/numbers.js'
import { startPuzzle } from './games/puzzle.js'
import { startTrain } from './games/train.js'
import { loadRecordedClipList, stopSpeech, unlockAudio } from './kit/audio.js'
import { showGuide } from './kit/mascot.js'
import { objectPictureAddress } from './kit/objects.js'
import { createStage } from './kit/stage.js'
import { collectionTitle, galleryTitle, gameTitles, homeLabel } from './strings.js'

const MAXIMUM_PIXEL_RATIO = 2
const LONGEST_FRAME_SECONDS = 0.1
const TITLE_PICTURE = './ui/title.webp'
const ROUND_PLATE_PICTURE = './ui/roundPlate.webp'
const GREETING_SECONDS = 2.6

const places = [
  { id: 'farm', title: gameTitles.farm, start: startFarm },
  { id: 'balloons', title: gameTitles.balloons, start: startBalloons },
  { id: 'feed', title: gameTitles.feed, start: startFeed },
  { id: 'train', title: gameTitles.train, start: startTrain },
  { id: 'letters', title: gameTitles.letters, start: startLetters },
  { id: 'numbers', title: gameTitles.numbers, start: startNumbers },
  { id: 'maze', title: gameTitles.maze, start: startMaze },
  { id: 'puzzle', title: gameTitles.puzzle, start: startPuzzle },
  { id: 'memory', title: gameTitles.memory, start: startMemory },
  { id: 'castle', title: gameTitles.castle, start: startCastle },
  { id: 'collection', title: collectionTitle, start: startCollection },
]

const canvas = document.getElementById('stage-canvas')
const gallery = document.getElementById('gallery')
const homeButton = document.getElementById('home-button')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
const frameTimer = new THREE.Timer()
let activeStage = null

renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAXIMUM_PIXEL_RATIO))
homeButton.setAttribute('aria-label', homeLabel)
homeButton.style.backgroundImage = `url(${ROUND_PLATE_PICTURE})`
homeButton.append(buildPicture(objectPictureAddress('house')))
buildGallery()
openMenu()
loadRecordedClipList()

for (const gesture of ['pointerdown', 'pointerup', 'touchend', 'click']) {
  document.addEventListener(gesture, unlockAudio)
}
document.addEventListener('contextmenu', (event) => event.preventDefault())
homeButton.addEventListener('click', returnToMenu)
new ResizeObserver(matchCanvasSize).observe(canvas)

renderer.setAnimationLoop((timestamp) => {
  frameTimer.update(timestamp)
  const deltaSeconds = Math.min(frameTimer.getDelta(), LONGEST_FRAME_SECONDS)
  if (!activeStage) return
  activeStage.update(deltaSeconds)
  renderer.render(activeStage.scene, activeStage.camera)
})

function buildGallery() {
  const cards = document.getElementById('gallery-cards')
  document.getElementById('gallery-title').append(buildPicture(TITLE_PICTURE, galleryTitle))
  for (const place of places) {
    const card = document.createElement('button')
    card.dataset.game = place.id
    card.setAttribute('aria-label', place.title)
    card.textContent = place.title
    card.addEventListener('click', () => openPlace(place.id))
    cards.append(card)
  }
}

function buildPicture(address, description = '') {
  const picture = document.createElement('img')
  picture.src = address
  picture.alt = description
  return picture
}

function openMenu() {
  homeButton.hidden = true
  gallery.hidden = false
  activeStage = createStage(canvas)
  startMenu(activeStage, { placeIds: places.map((place) => place.id), onPick: openPlace })
}

function openPlace(placeId) {
  activeStage?.dispose()
  gallery.hidden = true
  homeButton.hidden = false
  activeStage = createStage(canvas)
  places.find((place) => place.id === placeId).start(activeStage)
  showGuide(activeStage, 'wave', GREETING_SECONDS)
}

function returnToMenu() {
  activeStage?.dispose()
  stopSpeech()
  openMenu()
}

function matchCanvasSize() {
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
  activeStage?.resize()
}
