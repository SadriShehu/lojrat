import * as THREE from 'three'
import { playSound, say } from '../kit/audio.js'
import { burstBalloon } from '../kit/bursts.js'
import { showCaption } from '../kit/caption.js'
import { createHelper } from '../kit/hints.js'
import { scaleTo, wobble, easeOutCubic } from '../kit/motions.js'
import { brightColorIds, brightColors } from '../kit/palette.js'
import { buildObject } from '../kit/objects.js'
import { pickRandomExcept } from '../kit/parts.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { buildProp, prepareGrowth } from '../kit/props.js'
import { buildLandscape, landHeightAt, paintSky } from '../kit/scenery.js'
import { burstStars } from '../kit/stars.js'
import { colorWords, highestGameLevel, praiseWords } from '../strings.js'

const POPS_PER_COLOR = 3
const POINTS_PER_LEVEL = 6
const MAXIMUM_BALLOONS = 8
const WANTED_COLOR_CHANCE = 0.4
const SIDE_MARGIN = 1.1
const OFFSCREEN_MARGIN = 2
const BALLOON_HEIGHT = 2.7
const BALLOON_DEPTH_REACH = 2.6
const EDGE_REACH = 1.3
const GROUND_DROP = 13
const LAND_FLAT_RADIUS = 14
const POP_SWELL = { size: 1.28, seconds: 0.07 }
const NAMING_SECONDS = 1.2
const PLANE = { height: 5, lift: 9, depth: -52, reach: 70, speed: 5.5 }
const landmarks = [
  { id: 'castle', height: 14, x: 15, z: -60 },
  { id: 'circusTent', height: 9, x: -15, z: -45 },
  { id: 'windmill', height: 9, x: 27, z: -41, turnDegrees: -30 },
  { id: 'barn', height: 7, x: -31, z: -54, turnDegrees: 25 },
]
const growingProps = [
  { id: 'hotAirBalloon', height: 7, x: -30, y: 3, z: -52, shade: null },
  { id: 'hotAirBalloon', height: 8, x: 33, y: 6, z: -66, shade: null },
  { id: 'hotAirBalloon', height: 6, x: 9, y: 16, z: -60, shade: null },
  { id: 'hotAirBalloon', height: 7, x: -14, y: 15, z: -72, shade: null },
  { id: 'hotAirBalloon', height: 8, x: 40, y: 13, z: -80, shade: null },
]
const skyBalloons = [
  { height: 8, x: -18, y: 5, z: -40, drift: 0.5 },
  { height: 9, x: 22, y: 10, z: -58, drift: -0.35 },
  { height: 9, x: -3, y: 13, z: -78, drift: 0.25 },
]

const levels = [
  { colorCount: 3, slowestRise: 1.0, fastestRise: 1.3, secondsBetweenBalloons: 0.95 },
  { colorCount: 4, slowestRise: 1.1, fastestRise: 1.5, secondsBetweenBalloons: 0.9 },
  { colorCount: 5, slowestRise: 1.2, fastestRise: 1.6, secondsBetweenBalloons: 0.85 },
  { colorCount: 6, slowestRise: 1.2, fastestRise: 1.6, secondsBetweenBalloons: 0.85 },
  { colorCount: 6, slowestRise: 1.3, fastestRise: 1.6, secondsBetweenBalloons: 0.8 },
  { colorCount: 6, slowestRise: 1.3, fastestRise: 1.7, secondsBetweenBalloons: 0.75 },
].slice(0, highestGameLevel)

export function startBalloons(stage) {
  const progress = createProgress({ highestLevel: levels.length, pointsPerLevel: POINTS_PER_LEVEL })
  const balloons = new Set()
  const helper = createHelper(stage)
  let wantedColorId = null
  let popsLeft = 0
  let secondsUntilNextBalloon = 0
  let lastSpawnX = 0

  const floaters = skyBalloons.map(buildSkyBalloon)
  const plane = buildProp('plane', { height: PLANE.height, shade: null })

  paintSky(stage)
  prepareGrowth(stage, growingProps)
  plane.rotation.y = Math.PI
  plane.position.set(-PLANE.reach, PLANE.lift, PLANE.depth)
  stage.root.add(buildLandBelow(), plane, ...floaters)
  stage.fitView({
    target: new THREE.Vector3(0, 0, 0),
    direction: new THREE.Vector3(0, 0, 1),
    width: 6,
    height: 9,
  })
  askForNewColor()

  stage.onFrame((deltaSeconds, elapsedSeconds) => {
    secondsUntilNextBalloon -= deltaSeconds
    if (secondsUntilNextBalloon <= 0 && balloons.size < MAXIMUM_BALLOONS) {
      secondsUntilNextBalloon = currentLevel().secondsBetweenBalloons
      releaseBalloon()
    }
    plane.position.x += PLANE.speed * deltaSeconds
    plane.position.y = PLANE.lift + Math.sin(elapsedSeconds * 0.7) * 0.8
    plane.rotation.z = Math.sin(elapsedSeconds * 0.7) * 0.08
    if (plane.position.x > PLANE.reach) plane.position.x = -PLANE.reach
    for (const floater of floaters) {
      const { home, drift } = floater.userData
      floater.position.set(
        home.x + Math.sin(elapsedSeconds * 0.12 * drift * 4) * 6,
        home.y + Math.sin(elapsedSeconds * 0.5 + home.x) * 0.7,
        home.z,
      )
    }
    for (const balloon of balloons) {
      const flight = balloon.userData
      balloon.position.y += flight.riseSpeed * deltaSeconds
      balloon.position.x = flight.laneX + Math.sin(elapsedSeconds * 1.2 + flight.swayPhase) * 0.3
      if (balloon.position.y > edgeHeight()) removeBalloon(balloon)
    }
  })

  function currentLevel() {
    return levels[progress.level - 1]
  }

  function edgeHeight() {
    return (stage.visibleSize.height / 2 + OFFSCREEN_MARGIN) * EDGE_REACH
  }

  function buildLandBelow() {
    const land = buildLandscape({ stage, flatRadius: LAND_FLAT_RADIUS, hasButterflies: false })
    for (const { id, height, x, z, turnDegrees = 0 } of landmarks) {
      const landmark = buildProp(id, { height })
      landmark.position.set(x, landHeightAt(x, z, LAND_FLAT_RADIUS) - 0.4, z)
      landmark.rotation.y = THREE.MathUtils.degToRad(turnDegrees)
      land.add(landmark)
    }
    land.position.y = -GROUND_DROP
    return land
  }

  function buildSkyBalloon({ height, x, y, z, drift }) {
    const floater = buildProp('hotAirBalloon', { height, shade: null })
    floater.position.set(x, y, z)
    floater.userData.home = new THREE.Vector3(x, y, z)
    floater.userData.drift = drift
    return floater
  }

  function levelColorIds() {
    return brightColorIds.slice(0, currentLevel().colorCount)
  }

  function askForNewColor() {
    wantedColorId = pickRandomExcept(levelColorIds(), wantedColorId)
    popsLeft = POPS_PER_COLOR
    askForWantedColor()
    helper.ask({ repeat: askForWantedColor, showHint: wobbleWantedBalloons })
  }

  function askForWantedColor() {
    showWantedColor()
    say(`find-color-${wantedColorId}`)
  }

  function wobbleWantedBalloons() {
    for (const balloon of balloons) {
      if (balloon.userData.colorId === wantedColorId) wobble(stage, balloon)
    }
  }

  async function nameThenAskAgain(colorId) {
    const askedColorId = wantedColorId
    announceColor(colorId)
    await stage.wait(NAMING_SECONDS)
    if (popsLeft > 0 && wantedColorId === askedColorId) askForWantedColor()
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
    const depth = (Math.random() * 2 - 1) * BALLOON_DEPTH_REACH
    balloon.position.set(balloon.userData.laneX, -edgeHeight(), depth)
    balloons.add(balloon)
    stage.root.add(balloon)
    stage.makeTappable(balloon, handleBalloonTap, { radius: 1.05 })
  }

  function chooseLaneX() {
    const safeWidth = stage.visibleSize.width * (1 - stage.safeBands.side * 2)
    const halfWidth = Math.max(safeWidth / 2 - SIDE_MARGIN, 0.5)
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
      helper.miss()
      playSound('nudge')
      wobble(stage, balloon)
      nameThenAskAgain(balloon.userData.colorId)
      return
    }
    popBalloon(balloon)
    if (popsLeft === 0) return
    progress.reward()
    popsLeft -= 1
    if (popsLeft === 0) {
      celebrateColor()
      return
    }
    helper.hit()
    announceColor(balloon.userData.colorId)
  }

  function announceColor(colorId) {
    say(`color-${colorId}`)
    showCaption({ icon: '●', iconColor: brightColors[colorId], text: colorWords[colorId].name })
  }

  async function popBalloon(balloon) {
    balloons.delete(balloon)
    stage.removeTappable(balloon)
    playSound('pop')
    await scaleTo(stage, balloon, POP_SWELL.size, { duration: POP_SWELL.seconds, ease: easeOutCubic })
    burstBalloon(stage, balloon.position, brightColors[balloon.userData.colorId], BALLOON_HEIGHT)
    burstStars(stage, balloon.position)
    stage.discard(balloon)
  }

  async function celebrateColor() {
    helper.done()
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
