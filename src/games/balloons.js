import * as THREE from 'three'
import { playSound, say } from '../kit/audio.js'
import { showCaption } from '../kit/caption.js'
import { scaleTo, wobble, easeOutCubic } from '../kit/motions.js'
import { brightColorIds, brightColors } from '../kit/palette.js'
import { buildObject } from '../kit/objects.js'
import { pickRandomExcept } from '../kit/parts.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { buildCloud, paintBackdrop, paintSky } from '../kit/scenery.js'
import { burstStars } from '../kit/stars.js'
import { colorWords, highestGameLevel, praiseWords } from '../strings.js'

const POPS_PER_COLOR = 3
const POINTS_PER_LEVEL = 6
const MAXIMUM_BALLOONS = 8
const WANTED_COLOR_CHANCE = 0.4
const SIDE_MARGIN = 1.1
const OFFSCREEN_MARGIN = 2
const BALLOON_HEIGHT = 2.7
const FARTHEST_BALLOON_DEPTH = -4
const NEAREST_BALLOON_DEPTH = 0.8

const levels = [
  { colorCount: 3, slowestRise: 1.0, fastestRise: 1.3, secondsBetweenBalloons: 0.95 },
  { colorCount: 4, slowestRise: 1.1, fastestRise: 1.5, secondsBetweenBalloons: 0.9 },
  { colorCount: 5, slowestRise: 1.2, fastestRise: 1.6, secondsBetweenBalloons: 0.85 },
  { colorCount: 6, slowestRise: 1.3, fastestRise: 1.8, secondsBetweenBalloons: 0.8 },
  { colorCount: 6, slowestRise: 1.6, fastestRise: 2.2, secondsBetweenBalloons: 0.7 },
  { colorCount: 6, slowestRise: 2.0, fastestRise: 2.6, secondsBetweenBalloons: 0.6 },
].slice(0, highestGameLevel)

export function startBalloons(stage) {
  const progress = createProgress({ highestLevel: levels.length, pointsPerLevel: POINTS_PER_LEVEL })
  const balloons = new Set()
  let wantedColorId = null
  let popsLeft = 0
  let secondsUntilNextBalloon = 0
  let lastSpawnX = 0

  paintSky(stage)
  paintBackdrop(stage, 'sky')
  stage.fitView({
    target: new THREE.Vector3(0, 0, 0),
    direction: new THREE.Vector3(0, 0, 1),
    width: 6,
    height: 9,
  })
  addClouds()
  askForNewColor()

  stage.onFrame((deltaSeconds, elapsedSeconds) => {
    secondsUntilNextBalloon -= deltaSeconds
    if (secondsUntilNextBalloon <= 0 && balloons.size < MAXIMUM_BALLOONS) {
      secondsUntilNextBalloon = currentLevel().secondsBetweenBalloons
      releaseBalloon()
    }
    for (const balloon of balloons) {
      const flight = balloon.userData
      balloon.position.y += flight.riseSpeed * deltaSeconds
      balloon.position.x = flight.laneX + Math.sin(elapsedSeconds * 1.2 + flight.swayPhase) * 0.3
      if (balloon.position.y > edgeHeight(balloon.position.z)) removeBalloon(balloon)
    }
  })

  function currentLevel() {
    return levels[progress.level - 1]
  }

  function edgeHeight(depth) {
    const viewerDistance = stage.camera.position.z
    return (stage.visibleSize.height / 2 + OFFSCREEN_MARGIN) * ((viewerDistance - depth) / viewerDistance)
  }

  function levelColorIds() {
    return brightColorIds.slice(0, currentLevel().colorCount)
  }

  function addClouds() {
    const cloudSpots = [
      [-3.5, 3, -6],
      [3, 0.5, -7],
      [-1.5, -3, -8],
    ]
    for (const [x, y, z] of cloudSpots) {
      const cloud = buildCloud()
      cloud.position.set(x, y, z)
      stage.root.add(cloud)
    }
  }

  function askForNewColor() {
    wantedColorId = pickRandomExcept(levelColorIds(), wantedColorId)
    popsLeft = POPS_PER_COLOR
    showWantedColor()
    say(`find-color-${wantedColorId}`)
  }

  function showWantedColor() {
    showCaption({
      icon: '●',
      iconColor: brightColors[wantedColorId],
      text: colorWords[wantedColorId].find,
    })
  }

  function wantedColorIsFlying() {
    return [...balloons].some((balloon) => balloon.userData.colorId === wantedColorId)
  }

  function releaseBalloon() {
    const colorId =
      !wantedColorIsFlying() || Math.random() < WANTED_COLOR_CHANCE
        ? wantedColorId
        : pickRandomExcept(levelColorIds(), wantedColorId)
    const balloon = buildBalloon(brightColors[colorId])
    balloon.userData = {
      colorId,
      laneX: chooseLaneX(),
      riseSpeed:
        currentLevel().slowestRise +
        Math.random() * (currentLevel().fastestRise - currentLevel().slowestRise),
      swayPhase: Math.random() * Math.PI * 2,
    }
    const depth = FARTHEST_BALLOON_DEPTH + Math.random() * (NEAREST_BALLOON_DEPTH - FARTHEST_BALLOON_DEPTH)
    balloon.position.set(balloon.userData.laneX, -edgeHeight(depth), depth)
    balloons.add(balloon)
    stage.root.add(balloon)
    stage.makeTappable(balloon, handleBalloonTap, { radius: 1.05 })
  }

  function chooseLaneX() {
    const halfWidth = Math.max(stage.visibleSize.width / 2 - SIDE_MARGIN, 0.5)
    const candidates = Array.from({ length: 6 }, () => (Math.random() * 2 - 1) * halfWidth)
    lastSpawnX = candidates.reduce((farthest, candidate) =>
      Math.abs(candidate - lastSpawnX) > Math.abs(farthest - lastSpawnX) ? candidate : farthest,
    )
    return lastSpawnX
  }

  function removeBalloon(balloon) {
    balloons.delete(balloon)
    stage.discard(balloon)
  }

  function handleBalloonTap(balloon) {
    if (popsLeft > 0 && balloon.userData.colorId !== wantedColorId) {
      progress.penalize()
      playSound('nudge')
      wobble(stage, balloon)
      showWantedColor()
      return
    }
    popBalloon(balloon)
    if (popsLeft === 0) return
    progress.reward()
    popsLeft -= 1
    if (popsLeft === 0) celebrateColor()
    else announceColor(balloon.userData.colorId)
  }

  function announceColor(colorId) {
    say(`color-${colorId}`)
    showCaption({ icon: '●', iconColor: brightColors[colorId], text: colorWords[colorId].name })
  }

  async function popBalloon(balloon) {
    balloons.delete(balloon)
    stage.removeTappable(balloon)
    playSound('pop')
    burstStars(stage, balloon.position)
    await scaleTo(stage, balloon, 1.5, { duration: 0.1, ease: easeOutCubic })
    stage.discard(balloon)
  }

  async function celebrateColor() {
    const praiseIndex = Math.floor(Math.random() * praiseWords.length)
    playSound('chime')
    say(`praise-${praiseIndex}`)
    showCaption({ icon: '●', iconColor: brightColors[wantedColorId], text: praiseWords[praiseIndex] })
    await stage.wait(1.8)
    const newLevel = progress.takeLevelUp()
    if (newLevel) await announceLevel(stage, newLevel, new THREE.Vector3(0, 0, 0))
    askForNewColor()
  }
}

function buildBalloon(color) {
  return buildObject('balloon', { height: BALLOON_HEIGHT, color, anchor: 'center' })
}
