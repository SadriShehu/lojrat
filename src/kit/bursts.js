import * as THREE from 'three'
import { playSound } from './audio.js'
import { easeOutCubic } from './motions.js'
import { buildObject } from './objects.js'
import { brightColors } from './palette.js'

const FLASH_SECONDS = 0.2
const FLASH_PIXELS = 64
const RING_SECONDS = 0.5
const SHRED_COUNT = 18
const SHRED_SECONDS = 0.95
const CONFETTI_COUNT = 34
const CONFETTI_SECONDS = 1.5
const SLOWING = 3.2
const FALL_SPEED = 3.4
const FULL_TURN = Math.PI * 2
const FIREWORK = { count: 6, gapSeconds: 0.38, size: 2.4 }
const PAPER_RAIN = { count: 90, seconds: 3.4, size: 0.2 }
const BALLOON_RELEASE = { count: 12, seconds: 3.2, height: 1.7 }

const confettiColors = Object.values(brightColors)

function randomDirection() {
  const height = Math.random() * 2 - 1
  const around = Math.random() * FULL_TURN
  const flat = Math.sqrt(1 - height * height)
  return new THREE.Vector3(Math.cos(around) * flat, height * 0.8 + 0.25, Math.sin(around) * flat).normalize()
}

function drawSoftGlow() {
  const canvas = document.createElement('canvas')
  canvas.width = FLASH_PIXELS
  canvas.height = FLASH_PIXELS
  const context = canvas.getContext('2d')
  const middle = FLASH_PIXELS / 2
  const glow = context.createRadialGradient(middle, middle, 0, middle, middle, middle)
  glow.addColorStop(0, 'rgba(255, 255, 255, 1)')
  glow.addColorStop(0.45, 'rgba(255, 255, 255, 0.55)')
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)')
  context.fillStyle = glow
  context.fillRect(0, 0, FLASH_PIXELS, FLASH_PIXELS)
  return new THREE.CanvasTexture(canvas)
}

const softGlow = drawSoftGlow()

function glowMaterial(color, map = null) {
  return new THREE.MeshBasicMaterial({ color, map, transparent: true, depthWrite: false, fog: false })
}

function buildFlyingPieces(count, shape, materials, size, fastest) {
  return Array.from({ length: count }, (_, index) => {
    const piece = new THREE.Mesh(shape, materials[index % materials.length])
    const direction = randomDirection()
    return {
      piece,
      direction,
      start: direction.clone().multiplyScalar(size * 0.3),
      speed: fastest * (0.45 + Math.random() * 0.55),
      size: 0.6 + Math.random() * 0.8,
      spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(22),
    }
  })
}

function moveFlyingPieces(flights, seconds, progress) {
  const travelled = (1 - Math.exp(-SLOWING * seconds)) / SLOWING
  const shown = Math.min(progress * 12, 1) * Math.min((1 - progress) * 3.5, 1)
  for (const { piece, direction, start, speed, size, spin } of flights) {
    piece.position.copy(start).addScaledVector(direction, speed * travelled)
    piece.position.y -= FALL_SPEED * seconds * seconds * 0.5
    piece.rotation.set(spin.x * seconds, spin.y * seconds, spin.z * seconds)
    piece.scale.setScalar(Math.max(size * shown, 0.001))
  }
}

export function burstBalloon(stage, position, color, size) {
  const burst = new THREE.Group()
  const towardViewer = new THREE.Group()
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMaterial('#ffffff', softGlow))
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.5, 56), glowMaterial(new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.6)))
  const rubber = new THREE.MeshStandardMaterial({ color, roughness: 0.3, side: THREE.DoubleSide })
  const paper = confettiColors.map((paperColor) => new THREE.MeshBasicMaterial({ color: paperColor, side: THREE.DoubleSide }))
  const shreds = buildFlyingPieces(SHRED_COUNT, new THREE.CircleGeometry(size * 0.085, 3), [rubber], size, size * 3.4)
  const confetti = buildFlyingPieces(CONFETTI_COUNT, new THREE.PlaneGeometry(size * 0.045, size * 0.08), paper, size, size * 4.6)

  burst.position.copy(position)
  towardViewer.quaternion.copy(stage.camera.quaternion)
  towardViewer.add(flash, ring)
  burst.add(towardViewer, ...shreds.map(({ piece }) => piece), ...confetti.map(({ piece }) => piece))
  stage.root.add(burst)

  stage.tween({
    duration: FLASH_SECONDS,
    update: (progress) => {
      flash.scale.setScalar(size * (0.8 + easeOutCubic(progress) * 1.6))
      flash.material.opacity = 0.9 * (1 - progress) ** 2
    },
  })
  stage.tween({
    duration: RING_SECONDS,
    update: (progress) => {
      ring.scale.setScalar(size * (0.5 + easeOutCubic(progress) * 2.4))
      ring.material.opacity = 0.9 * (1 - progress) ** 2
    },
  })
  stage.tween({
    duration: SHRED_SECONDS,
    update: (progress) => moveFlyingPieces(shreds, progress * SHRED_SECONDS, progress),
  })
  stage
    .tween({
      duration: CONFETTI_SECONDS,
      update: (progress) => moveFlyingPieces(confetti, progress * CONFETTI_SECONDS, progress),
    })
    .then(() => stage.discard(burst))
}

function buildViewerGroup(stage, position) {
  const group = new THREE.Group()
  group.position.copy(position)
  group.quaternion.copy(stage.camera.quaternion)
  stage.root.add(group)
  return group
}

async function showFireworks(stage, position) {
  const halfWidth = stage.visibleSize.width / 2
  const halfHeight = stage.visibleSize.height / 2
  const group = buildViewerGroup(stage, position)
  for (let index = 0; index < FIREWORK.count; index++) {
    const place = new THREE.Vector3((Math.random() * 2 - 1) * halfWidth * 0.7, (0.1 + Math.random() * 0.6) * halfHeight, 0.5)
    playSound('pop')
    burstBalloon(stage, group.localToWorld(place), confettiColors[index % confettiColors.length], FIREWORK.size)
    await stage.wait(FIREWORK.gapSeconds)
  }
  stage.discard(group)
}

function rainPaper(stage, position) {
  const halfWidth = stage.visibleSize.width / 2
  const halfHeight = stage.visibleSize.height / 2
  const group = buildViewerGroup(stage, position)
  const shape = new THREE.PlaneGeometry(PAPER_RAIN.size * 0.6, PAPER_RAIN.size)
  const papers = confettiColors.map((color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false }))
  const pieces = Array.from({ length: PAPER_RAIN.count }, (_, index) => {
    const piece = new THREE.Mesh(shape, papers[index % papers.length])
    group.add(piece)
    return {
      piece,
      across: (Math.random() * 2 - 1) * halfWidth,
      start: halfHeight * (1.1 + Math.random() * 1.6),
      sway: Math.random() * FULL_TURN,
      spin: 4 + Math.random() * 8,
    }
  })
  stage
    .tween({
      duration: PAPER_RAIN.seconds,
      update: (progress) => {
        for (const { piece, across, start, sway, spin } of pieces) {
          piece.position.set(
            across + Math.sin(progress * 9 + sway) * 0.4,
            start - progress * (start + halfHeight * 1.2),
            0.6,
          )
          piece.rotation.set(progress * spin, progress * spin * 0.7, sway)
        }
      },
    })
    .then(() => stage.discard(group))
}

function releaseBalloons(stage, position) {
  const halfWidth = stage.visibleSize.width / 2
  const halfHeight = stage.visibleSize.height / 2
  const group = buildViewerGroup(stage, position)
  const flights = Array.from({ length: BALLOON_RELEASE.count }, (_, index) => {
    const balloon = buildObject('balloon', {
      height: BALLOON_RELEASE.height,
      color: confettiColors[index % confettiColors.length],
      anchor: 'center',
    })
    group.add(balloon)
    return {
      balloon,
      across: ((index + 0.5) / BALLOON_RELEASE.count * 2 - 1) * halfWidth * 0.95,
      delay: Math.random() * 0.35,
      sway: Math.random() * FULL_TURN,
    }
  })
  stage
    .tween({
      duration: BALLOON_RELEASE.seconds,
      update: (progress) => {
        for (const { balloon, across, delay, sway } of flights) {
          const risen = Math.max(progress - delay, 0) / (1 - delay)
          balloon.position.set(
            across + Math.sin(risen * 7 + sway) * 0.35,
            -halfHeight - BALLOON_RELEASE.height + risen * (halfHeight * 2 + BALLOON_RELEASE.height * 2.5),
            0.6,
          )
        }
      },
    })
    .then(() => stage.discard(group))
}

const levelShows = [showFireworks, rainPaper, releaseBalloons]

export function celebrateLevel(stage, position, levelNumber) {
  levelShows[levelNumber % levelShows.length](stage, position)
}
