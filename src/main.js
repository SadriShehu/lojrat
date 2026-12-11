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
import { createStage } from './kit/stage.js'
import { galleryTitle, gameTitles } from './strings.js'

const MAXIMUM_PIXEL_RATIO = 2
const LONGEST_FRAME_SECONDS = 0.1

const games = [
  { id: 'farm', picture: '🐄', cardColor: '#58b947', start: startFarm },
  { id: 'balloons', picture: '🎈', cardColor: '#3d9be9', start: startBalloons },
  { id: 'feed', picture: '🍎', cardColor: '#f2913d', start: startFeed },
  { id: 'train', picture: '🚂', cardColor: '#a35fd0', start: startTrain },
  { id: 'letters', pictureBlocks: ['A', 'B', 'C'], cardColor: '#e2557b', start: startLetters },
  { id: 'numbers', pictureBlocks: ['1', '2', '3'], cardColor: '#17a2a2', start: startNumbers },
  { id: 'maze', picture: '🐭🧀', cardColor: '#8a6d3b', start: startMaze },
  { id: 'puzzle', picture: '🧩', cardColor: '#5b6ee1', start: startPuzzle },
  { id: 'memory', picture: '🐥🐥', cardColor: '#d9483b', start: startMemory },
]

const canvas = document.getElementById('stage-canvas')
const gallery = document.getElementById('gallery')
const homeButton = document.getElementById('home-button')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
const frameTimer = new THREE.Timer()
let activeStage = null

renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAXIMUM_PIXEL_RATIO))
buildGallery()
loadRecordedClipList()

for (const gesture of ['pointerdown', 'pointerup', 'touchend', 'click']) {
  document.addEventListener(gesture, unlockAudio)
}
document.addEventListener('contextmenu', (event) => event.preventDefault())
homeButton.addEventListener('click', returnToGallery)
new ResizeObserver(matchCanvasSize).observe(canvas)

renderer.setAnimationLoop((timestamp) => {
  frameTimer.update(timestamp)
  const deltaSeconds = Math.min(frameTimer.getDelta(), LONGEST_FRAME_SECONDS)
  if (!activeStage) return
  activeStage.update(deltaSeconds)
  renderer.render(activeStage.scene, activeStage.camera)
})

function buildGallery() {
  document.getElementById('gallery-title').textContent = galleryTitle
  const cards = document.getElementById('gallery-cards')
  for (const game of games) {
    const card = document.createElement('button')
    const picture = document.createElement('span')
    const title = document.createElement('span')
    card.className = 'game-card'
    card.style.background = game.cardColor
    card.dataset.game = game.id
    picture.className = 'game-card-picture'
    picture.classList.toggle('picture-pair', [...(game.picture ?? '')].length > 1)
    if (game.pictureBlocks) picture.append(...game.pictureBlocks.map(buildPictureBlock))
    else picture.textContent = game.picture
    title.textContent = gameTitles[game.id]
    card.append(picture, title)
    card.addEventListener('click', () => openGame(game))
    cards.append(card)
  }
}

function buildPictureBlock(glyph) {
  const block = document.createElement('span')
  block.className = 'picture-block'
  block.textContent = glyph
  return block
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
