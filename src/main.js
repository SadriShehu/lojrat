import * as THREE from 'three'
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
import { startSolar } from './games/solar.js'
import { startTrain } from './games/train.js'
import {
  loadMusicList,
  loadRecordedClipList,
  pauseAudio,
  playMusic,
  resumeAudio,
  setMusicOn,
  stopSpeech,
  unlockAudio,
} from './kit/audio.js'
import { forgetCollection } from './kit/collection.js'
import { languageCode } from './kit/language.js'
import { forgetGuide, showGuide } from './kit/mascot.js'
import { objectPictureAddress } from './kit/objects.js'
import { setUpParentCorner } from './kit/parentCorner.js'
import { readSettings } from './kit/settings.js'
import { createStage } from './kit/stage.js'
import { collectionTitle, galleryTitle, gameTitles, homeLabel, parentWords } from './strings.js'

const MAXIMUM_PIXEL_RATIO = 2
const LONGEST_FRAME_SECONDS = 0.1
const TITLE_PICTURE = './ui/title.webp'
const ROUND_PLATE_PICTURE = './ui/roundPlate.webp'
const GEAR_PICTURE = './ui/gear.webp'
const GREETING_SECONDS = 2.6
const LONGEST_WELCOME_SECONDS = 8
const MENU_MUSIC = 'menu'

const places = [
  { id: 'farm', title: gameTitles.farm, start: startFarm, music: 'farm' },
  { id: 'balloons', title: gameTitles.balloons, start: startBalloons, music: 'sky' },
  { id: 'feed', title: gameTitles.feed, start: startFeed, music: 'farm' },
  { id: 'train', title: gameTitles.train, start: startTrain, music: 'train' },
  { id: 'letters', title: gameTitles.letters, start: startLetters, music: 'room' },
  { id: 'numbers', title: gameTitles.numbers, start: startNumbers, music: 'room' },
  { id: 'maze', title: gameTitles.maze, start: startMaze, music: 'story' },
  { id: 'puzzle', title: gameTitles.puzzle, start: startPuzzle, music: 'room' },
  { id: 'memory', title: gameTitles.memory, start: startMemory, music: 'room' },
  { id: 'solar', title: gameTitles.solar, start: startSolar, music: 'sky' },
  { id: 'castle', title: gameTitles.castle, start: startCastle, music: 'story' },
  { id: 'collection', title: collectionTitle, start: startCollection, music: MENU_MUSIC },
]

const canvas = document.getElementById('stage-canvas')
const gallery = document.getElementById('gallery')
const homeButton = document.getElementById('home-button')
const settingsButton = document.getElementById('settings-button')
const welcome = document.getElementById('welcome')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
const frameTimer = new THREE.Timer()
let activeStage = null

document.documentElement.lang = languageCode
renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAXIMUM_PIXEL_RATIO))
homeButton.setAttribute('aria-label', homeLabel)
homeButton.style.backgroundImage = `url(${ROUND_PLATE_PICTURE})`
homeButton.append(buildPicture(objectPictureAddress('house')))
settingsButton.style.backgroundImage = `url(${ROUND_PLATE_PICTURE})`
settingsButton.setAttribute('aria-label', parentWords.settingsTitle)
settingsButton.append(buildPicture(GEAR_PICTURE))
setUpParentCorner({ button: settingsButton, onMusicChange: setMusicOn, onForget: forgetProgress })
setMusicOn(readSettings().musicIsOn)
buildGallery()
openMenu()
loadRecordedClipList()
loadMusicList()
if (window.Capacitor?.isNativePlatform?.()) unlockAudio()
THREE.DefaultLoadingManager.onLoad = endWelcome
setTimeout(endWelcome, LONGEST_WELCOME_SECONDS * 1000)

for (const gesture of ['pointerdown', 'pointerup', 'touchend', 'click']) {
  document.addEventListener(gesture, unlockAudio)
}
document.addEventListener('contextmenu', (event) => event.preventDefault())
document.addEventListener('visibilitychange', matchAudioToVisibility)
homeButton.addEventListener('click', returnToMenu)
new ResizeObserver(matchCanvasSize).observe(canvas)

renderer.setAnimationLoop((timestamp) => {
  frameTimer.update(timestamp)
  const deltaSeconds = Math.min(frameTimer.getDelta(), LONGEST_FRAME_SECONDS)
  if (!activeStage) return
  activeStage.update(deltaSeconds)
  drawStage()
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
  settingsButton.hidden = false
  gallery.hidden = false
  activeStage = createStage(canvas)
  startMenu(activeStage, { placeIds: places.map((place) => place.id), onPick: openPlace })
  playMusic(MENU_MUSIC)
  drawStage()
}

function openPlace(placeId) {
  const place = places.find((candidate) => candidate.id === placeId)
  activeStage?.dispose()
  gallery.hidden = true
  homeButton.hidden = false
  settingsButton.hidden = true
  activeStage = createStage(canvas)
  place.start(activeStage, { onFinish: returnToMenu })
  playMusic(place.music)
  showGuide(activeStage, 'wave', GREETING_SECONDS)
  drawStage()
}

function forgetProgress() {
  forgetCollection()
  forgetGuide()
  returnToMenu()
}

function drawStage() {
  renderer.render(activeStage.scene, activeStage.camera)
}

function returnToMenu() {
  activeStage?.dispose()
  stopSpeech()
  openMenu()
}

function endWelcome() {
  welcome.classList.add('welcome-over')
}

function matchAudioToVisibility() {
  if (document.hidden) pauseAudio()
  else resumeAudio()
}

function matchCanvasSize() {
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
  activeStage?.resize()
}
