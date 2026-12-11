import * as THREE from 'three'
import './styles.css'
import { startBalloons } from './games/balloons.js'
import { startFarm } from './games/farm.js'
import { startFeed } from './games/feed.js'
import { startLetters } from './games/letters.js'
import { startMaze } from './games/maze.js'
import { startMemory } from './games/memory.js'
import { startNumbers } from './games/numbers.js'
import { startPuzzle } from './games/puzzle.js'
import { startTrain } from './games/train.js'
import { loadRecordedClipList, stopSpeech, unlockAudio } from './kit/audio.js'
import { objectPictureAddress } from './kit/objects.js'
import { createStage } from './kit/stage.js'
import { galleryTitle, gameTitles } from './strings.js'

const MAXIMUM_PIXEL_RATIO = 2
const LONGEST_FRAME_SECONDS = 0.1
const TITLE_PICTURE = './ui/title.webp'
const MENU_WIDE_PICTURE = './ui/menu-wide.webp'
const MENU_TALL_PICTURE = './ui/menu-tall.webp'
const ROUND_PLATE_PICTURE = './ui/roundPlate.webp'
const COVER_FOLDER = './ui/covers'
const LOGO_FOLDER = './ui/logos'

const games = [
  { id: 'farm', cardColor: '#58b947', start: startFarm },
  { id: 'balloons', cardColor: '#3d9be9', start: startBalloons },
  { id: 'feed', cardColor: '#f2913d', start: startFeed },
  { id: 'train', cardColor: '#a35fd0', start: startTrain },
  { id: 'letters', cardColor: '#e2557b', start: startLetters },
  { id: 'numbers', cardColor: '#17a2a2', start: startNumbers },
  { id: 'maze', cardColor: '#8a6d3b', start: startMaze },
  { id: 'puzzle', cardColor: '#5b6ee1', start: startPuzzle },
  { id: 'memory', cardColor: '#d9483b', start: startMemory },
]

const canvas = document.getElementById('stage-canvas')
const gallery = document.getElementById('gallery')
const homeButton = document.getElementById('home-button')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
const frameTimer = new THREE.Timer()
const tallScreen = window.matchMedia('(orientation: portrait)')
let activeStage = null

renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAXIMUM_PIXEL_RATIO))
homeButton.style.backgroundImage = `url(${ROUND_PLATE_PICTURE})`
homeButton.append(buildPicture(objectPictureAddress('house')))
buildGallery()
showMenuPicture()
loadRecordedClipList()

for (const gesture of ['pointerdown', 'pointerup', 'touchend', 'click']) {
  document.addEventListener(gesture, unlockAudio)
}
document.addEventListener('contextmenu', (event) => event.preventDefault())
homeButton.addEventListener('click', returnToGallery)
tallScreen.addEventListener('change', showMenuPicture)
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
  for (const game of games) {
    const card = document.createElement('button')
    const cover = buildPicture(`${COVER_FOLDER}/${game.id}.webp`)
    const logo = buildPicture(`${LOGO_FOLDER}/${game.id}.webp`)
    card.className = 'game-card'
    card.style.setProperty('--card-color', game.cardColor)
    card.dataset.game = game.id
    card.setAttribute('aria-label', gameTitles[game.id])
    cover.className = 'game-card-cover'
    logo.className = 'game-card-logo'
    card.append(cover, logo)
    card.addEventListener('click', () => openGame(game))
    cards.append(card)
  }
}

function showMenuPicture() {
  gallery.style.backgroundImage = `url(${tallScreen.matches ? MENU_TALL_PICTURE : MENU_WIDE_PICTURE})`
}

function buildPicture(address, description = '') {
  const picture = document.createElement('img')
  picture.src = address
  picture.alt = description
  return picture
}

function openGame(game) {
  gallery.hidden = true
  homeButton.hidden = false
  activeStage = createStage(canvas)
  game.start(activeStage)
}

function returnToGallery() {
  activeStage?.dispose()
  activeStage = null
  stopSpeech()
  homeButton.hidden = true
  gallery.hidden = false
}

function matchCanvasSize() {
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
  activeStage?.resize()
}
