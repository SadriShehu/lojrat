import * as THREE from 'three'
import { playSound, say } from '../kit/audio.js'
import { celebrateLevel } from '../kit/bursts.js'
import { showCaption } from '../kit/caption.js'
import { createHelper } from '../kit/hints.js'
import { showGuide } from '../kit/mascot.js'
import { easeOutBack, easeOutCubic, hop, scaleTo } from '../kit/motions.js'
import { objectPictureAddress } from '../kit/objects.js'
import { box, cylinder, part, shuffled, sphere } from '../kit/parts.js'
import { announceLevel, createProgress } from '../kit/progress.js'
import { buildProp } from '../kit/props.js'
import { buildFireflies, buildLandscape, buildPlaza, buildSun, fadeSky, paintSky } from '../kit/scenery.js'
import {
  bodyPictureAddress,
  buildBody,
  buildHalo,
  buildOrbitLine,
  buildStarPicture,
  buildStarSky,
  isGlobe,
  letTapsThrough,
  preloadSpace,
  setStarOpacity,
  starColor,
  trainPlaces,
  widthInRadii,
} from '../kit/space.js'
import { boxCorners } from '../kit/stage.js'
import { burstStars } from '../kit/stars.js'
import { highestGameLevel, praiseWords } from '../strings.js'
import { countedText } from '../words/countWords.js'
import {
  bodyWords,
  finishedText,
  launchText,
  liftOffText,
  missionText,
  starPictureIds,
  starPictureTexts,
  tapStarsText,
} from '../words/solarWords.js'

const FULL_TURN = Math.PI * 2
const UP = new THREE.Vector3(0, 1, 0)
const ROCKET_ICON = '🚀'
const NIGHT_ICON = '🌙'
const COUNTDOWN = { from: 3, seconds: 1.1 }
const SUNSET = { seconds: 3.4, hold: 0.6, sunStart: [-5, 7.5, -24], sunFall: 12 }
const LAUNCH_VIEW = new THREE.Vector3(0, 0.22, 1)
const LAUNCH_FRAME = { halfWidth: 4, height: 7.4, depth: 2 }
const PAD = { radius: 2.3, height: 0.35, towerHeight: 5, towerAside: 2.1 }
const PARKED_ROCKET_HEIGHT = 4
const LIFT_OFF = { seconds: 4, height: 90, skySeconds: 3.2, lookUp: -0.4, shake: 0.05 }
const SMOKE = { count: 22, seconds: 2.4, reach: 4.2, size: 1.1, color: '#f2f0ff' }
const FLAME = { outer: '#ff8a1f', inner: '#fff0a8', length: 0.62, width: 0.15, flicker: 34 }
const TRAVEL = { seconds: 3.6, viewHeight: 8, rocketHeight: 2.6, direction: new THREE.Vector3(0.45, 1, 0).normalize() }
const STREAKS = { count: 90, reach: 13, depth: 9, length: 1.7, speed: 26, color: '#b9c8ff' }
const HOME_SPOT = { wide: [0.8, -0.66], tall: [0.64, -0.78], depthShare: 0.82, size: 0.17, widthShare: 0.2, bob: 0.05 }
const HOME_HEADING = new THREE.Vector3(0.3, 1, 0)
const LOOP = { seconds: 1.3, reach: 0.9 }
const FLY_SECONDS = 1.7
const VISIT_SECONDS = 4.6
const VISIT_TURNS = 1.3
const RETURN_SECONDS = 1.3
const ROCKET_SHARE_OF_BODY = 0.8
const CIRCLE_SHARE = 1.28
const CLOSE_UP = { margin: 1.16, lift: 0.22, elevation: 0.34, sunnyTurn: THREE.MathUtils.degToRad(118) }
const HIDDEN_SPEED = 5
const OPEN_SECONDS = 0.9
const CLOSE_SECONDS = 0.5
const PULSE = { seconds: 0.9, size: 0.28, beats: 2 }
const ASK_AGAIN_SECONDS = 2.8
const PORTRAIT_TOP_BAND_PIXELS = 165
const LANDSCAPE_TOP_BAND_PIXELS = 96
const VIEW_BOTTOM_SHARE = 0.03
const SPACE_LIGHT = { sky: 0.95, sun: 1.9, bounce: '#6573b8' }
const SUNNY_LIGHT = { sky: 0.85, sun: 0.2, glow: 2.4 }
const BEAM = { color: '#8fe8ff', opacity: 0.22, width: 0.5 }
const STAR_PICTURE = { span: 9, margin: 1.2, touch: 0.95, dim: 0.55, neighbours: 0.5, rocketHeight: 1.5, flySeconds: 0.45, showSeconds: 5 }
const STAR_LINE = { color: '#9fd0ff', radius: 0.045 }
const FRONT = new THREE.Vector3(0, 0, 1)
const FINISH = { praiseSeconds: 1.7, seconds: 5.5, stars: 26 }

// Sizes and distances are pressed together to fit the screen. The order is right: what is bigger, farther or
// faster in the NASA fact sheets is also bigger, farther or faster here.
const missions = [
  {
    asks: ['sun', 'earth', 'moon'],
    picture: 'earth',
    hasStarPicture: true,
    isSunny: true,
    view: { wide: [0, 0.55, 1], tall: [0, 1.5, 1] },
    frame: { wide: [7.6, 1.6, 4.6], tall: [7.2, 1.4, 7.6] },
    touch: 0.95,
    bodies: {
      sun: { size: 2.1, at: [0, 0, 0] },
      earth: { size: 1, around: 'sun', distance: 5.9, seconds: 80, startAt: 305, closeUp: 'sunny' },
      moon: { size: 0.36, around: 'earth', distance: 2, seconds: 22, startAt: 215, keepsItsFace: true },
    },
  },
  {
    asks: ['iss', 'hubble', 'starlink', 'gps', 'weatherSatellite'],
    picture: 'iss',
    hasStarPicture: true,
    view: { wide: [0, 0.42, 1], tall: [0, 0.75, 1] },
    frame: { wide: [7, 2.9, 3], tall: [5.9, 4.4, 4] },
    touch: 0.8,
    bodies: {
      earth: { size: 2.4, at: [0, 0, 0], turnSeconds: 96 },
      iss: { size: 1.5, around: 'earth', distance: 3.25, seconds: 22, startAt: 250, inclination: 51.6, closeUp: 'outward' },
      hubble: { size: 0.95, around: 'earth', distance: 3.75, seconds: 27, startAt: 20, inclination: 28.5, closeUp: 'outward' },
      starlink: { size: 0.62, around: 'earth', distance: 4.3, seconds: 33, startAt: 150, inclination: -53, closeUp: 'outward' },
      gps: { size: 1.3, around: 'earth', distance: 5.3, seconds: 48, startAt: 200, inclination: -55, closeUp: 'outward' },
      weatherSatellite: { size: 1.3, around: 'earth', distance: 6.4, staysAbove: 15, closeUp: 'outward', hasBeam: true },
    },
  },
  {
    asks: ['mercury', 'venus', 'earth', 'mars'],
    picture: 'mars',
    hasStarPicture: true,
    view: { wide: [0, 0.16, 1], tall: [0, 0.16, 1] },
    frame: { wide: [6.6, 1.9, 1.2], tall: [3, 4.7, 1.2] },
    touch: 0.9,
    bodies: {
      sun: { size: 6, at: { wide: [-14.4, 1.5, -4], tall: [-6.6, 9.6, -4] } },
      mercury: { size: 0.52, at: { wide: [-5.6, -0.3, 0], tall: [-1.2, 3.6, 0] } },
      venus: { size: 1.24, at: { wide: [-2.6, 0.5, 0], tall: [1.2, 1.5, 0] } },
      earth: { size: 1.3, at: { wide: [1.4, -0.4, 0], tall: [-1.3, -0.9, 0] } },
      mars: { size: 0.7, at: { wide: [4.8, 0.5, 0], tall: [1.1, -3, 0] } },
    },
  },
  {
    asks: ['jupiter', 'saturn', 'uranus', 'neptune'],
    picture: 'saturn',
    view: { wide: [0, 0.2, 1], tall: [0, 0.2, 1] },
    frame: { wide: [10.6, 2.9, 2], tall: [4.5, 7.8, 2] },
    touch: 1,
    bodies: {
      jupiter: { size: 2.35, at: { wide: [-7.9, 0, 0], tall: [-1.8, 5.2, 0] } },
      saturn: { size: 1.95, at: { wide: [-0.9, 0.1, 0], tall: [0, -0.2, 0] } },
      uranus: { size: 1, at: { wide: [5.4, 0.7, 0], tall: [-2.3, -4.9, 0] } },
      neptune: { size: 0.96, at: { wide: [9.1, -0.6, 0], tall: [1.6, -6, 0] } },
    },
  },
  {
    asks: ['io', 'europa', 'ganymede', 'titan'],
    picture: 'io',
    view: { wide: [0, 0.5, 1], tall: [0, 0.9, 1] },
    frame: { wide: [10.3, 1.8, 4], tall: [5.2, 1.8, 10] },
    touch: 0.85,
    bodies: {
      jupiter: { size: 1.75, at: { wide: [-5, 0, 0], tall: [0, 0, -5] } },
      io: { size: 0.44, around: 'jupiter', distance: 2.8, seconds: 18, startAt: 290, isInEquator: true, keepsItsFace: true, closeUp: 'outward' },
      europa: { size: 0.38, around: 'jupiter', distance: 3.8, seconds: 36, startAt: 200, isInEquator: true, keepsItsFace: true, closeUp: 'outward' },
      ganymede: { size: 0.62, around: 'jupiter', distance: 5, seconds: 73, startAt: 330, isInEquator: true, keepsItsFace: true, closeUp: 'outward' },
      saturn: { size: 1.45, at: { wide: [5.6, 0, 0], tall: [0, 0, 5.2] } },
      titan: { size: 0.6, around: 'saturn', distance: 4.5, seconds: 160, startAt: 250, isInEquator: true, keepsItsFace: true, closeUp: 'outward' },
    },
  },
  {
    asks: ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'],
    picture: 'sun',
    isSunny: true,
    view: { wide: [0, 0.75, 1], tall: [0, 2.4, 1] },
    frame: { wide: [13.4, 1, 11.6], tall: [13, 1, 13.4] },
    touch: 0.95,
    bodies: {
      sun: { size: 1.7, at: [0, 0, 0] },
      mercury: { size: 0.42, around: 'sun', distance: 2.7, seconds: 26, startAt: 250, closeUp: 'sunny' },
      venus: { size: 0.64, around: 'sun', distance: 4, seconds: 42, startAt: 30, closeUp: 'sunny' },
      earth: { size: 0.68, around: 'sun', distance: 5.5, seconds: 58, startAt: 290, closeUp: 'sunny' },
      mars: { size: 0.5, around: 'sun', distance: 6.9, seconds: 80, startAt: 170, closeUp: 'sunny' },
      jupiter: { size: 1.3, around: 'sun', distance: 9, seconds: 130, startAt: 330, closeUp: 'sunny' },
      saturn: { size: 1.1, around: 'sun', distance: 11, seconds: 170, startAt: 215, closeUp: 'sunny' },
      uranus: { size: 0.84, around: 'sun', distance: 12.6, seconds: 230, startAt: 110, closeUp: 'sunny' },
      neptune: { size: 0.82, around: 'sun', distance: 13.9, seconds: 290, startAt: 20, closeUp: 'sunny' },
    },
  },
].slice(0, highestGameLevel)

const easeInOut = (progress) => progress * progress * (3 - 2 * progress)
const pointsOf = ({ asks, hasStarPicture }) => asks.length + (hasStarPicture ? 1 : 0)

function buildRocket() {
  const rocket = new THREE.Group()
  const body = buildProp('rocket', { height: 1, shade: null })
  const flame = new THREE.Group()
  for (const [color, share] of [[FLAME.outer, 1], [FLAME.inner, 0.55]]) {
    const shape = new THREE.ConeGeometry(FLAME.width * share, FLAME.length * share, 18).rotateX(Math.PI)
    shape.translate(0, (-FLAME.length * share) / 2, 0)
    const fire = new THREE.Mesh(
      shape,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, fog: false }),
    )
    fire.renderOrder = share < 1 ? 3 : 2
    flame.add(fire)
  }
  body.position.y = -0.5
  flame.position.y = -0.42
  rocket.add(body, flame)
  Object.assign(rocket.userData, { flame, thrust: 0 })
  return rocket
}

function buildLaunchPad() {
  const pad = new THREE.Group()
  const { radius, height, towerHeight, towerAside } = PAD
  pad.add(
    buildPlaza(radius + 1.4),
    part(cylinder(radius, height), '#c9ced9', { position: [0, height / 2, 0] }),
    part(cylinder(radius * 0.72, 0.04), '#f4c542', { position: [0, height + 0.02, 0] }),
    part(cylinder(radius * 0.6, 0.04), '#9aa3b5', { position: [0, height + 0.04, 0] }),
  )
  for (const x of [-0.32, 0.32]) {
    for (const z of [-0.32, 0.32]) {
      pad.add(part(box(0.11, towerHeight, 0.11), '#e8503f', { position: [towerAside + x, towerHeight / 2, z - 0.4] }))
    }
  }
  for (let floor = 1; floor <= 4; floor++) {
    pad.add(part(box(0.85, 0.1, 0.85), '#ffffff', { position: [towerAside, (floor * towerHeight) / 4, -0.4] }))
  }
  pad.add(part(box(1.3, 0.12, 0.24), '#e8503f', { position: [towerAside - 0.95, towerHeight * 0.72, -0.4] }))
  return pad
}

function azimuthOf(direction) {
  return Math.atan2(direction.x, direction.z)
}

function elevationOf(direction) {
  return Math.atan2(direction.y, Math.hypot(direction.x, direction.z))
}

function directionFrom(azimuth, elevation) {
  const flat = Math.cos(elevation)
  return new THREE.Vector3(Math.sin(azimuth) * flat, Math.sin(elevation), Math.cos(azimuth) * flat)
}

function shortestTurn(from, to) {
  return THREE.MathUtils.euclideanModulo(to - from + Math.PI, FULL_TURN) - Math.PI
}

export function startSolar(stage, { onFinish }) {
  const progress = createProgress({ highestLevel: missions.length, pointsPerLevel: missions.map(pointsOf) })
  const helper = createHelper(stage)
  const rocket = buildRocket()
  const clock = { speed: 1 }
  const bodies = new Map()
  let missionGroup = null
  let mission = null
  let starSky = null
  let wantedId = null
  let finishQuestion = null
  let answerStar = null
  let handleRocketTap = () => {}
  let frameScene = () => {}
  let rocketIsHome = false
  let rocketIsLooping = false
  let pictureStars = []
  let callNumber = 0

  preloadSpace()
  stage.root.add(rocket)
  stage.makeTappable(rocket, tapRocket, { radius: 0.5 })
  stage.onResize(() => {
    placeBodies()
    frameScene()
  })
  stage.onFrame((deltaSeconds, elapsedSeconds) => {
    moveBodies(deltaSeconds * clock.speed)
    if (rocketIsHome && !rocketIsLooping) keepRocketHome(elapsedSeconds)
    burnFlame(elapsedSeconds)
    pictureStars.forEach((entry) => twinkle(entry, elapsedSeconds))
  })
  play()

  async function play() {
    await launchFromMeadow()
    let picturesShown = 0
    for (let number = 1; number <= missions.length; number++) {
      await travelTo(number)
      for (const bodyId of shuffled(mission.asks)) await askFor(bodyId)
      const { hasStarPicture } = mission
      if (number === missions.length) break
      await closeMission()
      if (hasStarPicture) await drawStars(starPictureIds[picturesShown++ % starPictureIds.length])
      const newLevel = progress.takeLevelUp()
      if (newLevel) await announceLevel(stage, newLevel, stage.currentView().target)
    }
    await finish()
    onFinish()
  }

  async function finish() {
    const { target } = stage.currentView()
    showCaption({ picture: objectPictureAddress('trophy'), text: `${praiseWords[0]} ${finishedText}` })
    playSound('chime')
    say('praise-0')
    burstStars(stage, target, FINISH.stars, 2)
    celebrateLevel(stage, target, missions.length)
    showGuide(stage, 'cheer', FINISH.seconds)
    loopRocket()
    await stage.wait(FINISH.praiseSeconds)
    say('solar-finished')
    await stage.wait(FINISH.seconds - FINISH.praiseSeconds)
  }

  function layout() {
    return stage.isPortrait() ? 'tall' : 'wide'
  }

  function forLayout(choice) {
    return Array.isArray(choice) ? choice : choice[layout()]
  }

  function frameAround(points, direction) {
    const topBandPixels = stage.isPortrait() ? PORTRAIT_TOP_BAND_PIXELS : LANDSCAPE_TOP_BAND_PIXELS
    stage.frameAround(points, direction, {
      top: topBandPixels / Math.max(stage.canvas.clientHeight, 1),
      bottom: VIEW_BOTTOM_SHARE,
    })
  }

  // ——— The rocket ———

  function tapRocket() {
    handleRocketTap()
  }

  function burnFlame(elapsedSeconds) {
    const { flame, thrust } = rocket.userData
    flame.visible = thrust > 0.02
    flame.scale.set(1, Math.max(thrust * (0.85 + 0.15 * Math.sin(elapsedSeconds * FLAME.flicker)), 0.001), 1)
  }

  function aimRocket(heading, share = 1) {
    const nose = heading.clone().normalize()
    const front = stage.camera.position.clone().sub(rocket.position).projectOnPlane(nose)
    if (front.lengthSq() < 1e-6) return
    front.normalize()
    const side = nose.clone().cross(front)
    const turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, nose, front))
    rocket.quaternion.slerp(turn, share)
  }

  function homeSpot() {
    const [across, above] = HOME_SPOT[layout()]
    const spot = new THREE.Vector3(across - stage.safeBands.side * 2, above, 0.5).unproject(stage.camera)
    const ray = spot.sub(stage.camera.position).normalize()
    return stage.camera.position.clone().addScaledVector(ray, stage.viewDistance() * HOME_SPOT.depthShare)
  }

  function homeSize() {
    return Math.min(stage.visibleSize.height * HOME_SPOT.size, stage.visibleSize.width * HOME_SPOT.widthShare)
  }

  function homeHeading() {
    return HOME_HEADING.clone().applyQuaternion(stage.camera.quaternion)
  }

  function keepRocketHome(elapsedSeconds) {
    const size = homeSize()
    rocket.position.copy(homeSpot()).addScaledVector(UP, Math.sin(elapsedSeconds * 1.8) * size * HOME_SPOT.bob)
    rocket.scale.setScalar(size)
    aimRocket(homeHeading())
  }

  async function flyHome(seconds = RETURN_SECONDS) {
    const start = rocket.position.clone()
    const startSize = rocket.scale.x
    await stage.tween({
      duration: seconds,
      ease: easeInOut,
      update: (share) => {
        rocket.position.lerpVectors(start, homeSpot(), share)
        rocket.scale.setScalar(THREE.MathUtils.lerp(startSize, homeSize(), share))
        aimRocket(homeHeading(), 0.15)
        rocket.userData.thrust = 0.8 * (1 - share)
      },
    })
    rocketIsHome = true
  }

  async function flyAlong(curve, endSize, seconds) {
    const startSize = rocket.scale.x
    rocketIsHome = false
    await stage.tween({
      duration: seconds,
      ease: easeInOut,
      update: (share) => {
        curve.getPoint(share, rocket.position)
        rocket.scale.setScalar(THREE.MathUtils.lerp(startSize, endSize, share))
        aimRocket(curve.getTangent(Math.min(share, 0.999)), 0.3)
        rocket.userData.thrust = 1
      },
    })
  }

  async function loopRocket() {
    if (!rocketIsHome || rocketIsLooping) return
    rocketIsLooping = true
    playSound('whoosh')
    await stage.tween({
      duration: LOOP.seconds,
      update: (share) => {
        if (!rocketIsHome) return
        const size = homeSize()
        const turn = easeInOut(share) * FULL_TURN
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(stage.camera.quaternion)
        const above = new THREE.Vector3(0, 1, 0).applyQuaternion(stage.camera.quaternion)
        const heading = above.clone().multiplyScalar(Math.cos(turn)).addScaledVector(right, -Math.sin(turn))
        rocket.position
          .copy(homeSpot())
          .addScaledVector(right, (Math.cos(turn) - 1) * size * LOOP.reach)
          .addScaledVector(above, Math.sin(turn) * size * LOOP.reach)
        rocket.scale.setScalar(size)
        aimRocket(heading, 0.4)
        rocket.userData.thrust = Math.sin(share * Math.PI)
      },
    })
    rocketIsLooping = false
  }

  // ——— The launch ———

  async function launchFromMeadow() {
    const meadow = new THREE.Group()
    const sun = buildSun()
    const restingHeight = PAD.height + PARKED_ROCKET_HEIGHT / 2
    sun.position.set(...SUNSET.sunStart)
    meadow.add(buildLandscape({ stage, hasButterflies: false, hasClouds: false }), buildLaunchPad(), sun)
    rocket.position.set(0, restingHeight, 0)
    rocket.scale.setScalar(PARKED_ROCKET_HEIGHT)
    paintSky(stage, { moodName: 'sunset' })
    stage.root.add(meadow)
    frameScene = () => {
      const { halfWidth, height, depth } = LAUNCH_FRAME
      frameAround(boxCorners([-halfWidth, 0, -depth], [halfWidth, height, depth]), LAUNCH_VIEW)
    }
    frameScene()
    buildStarSky(stage).then((sky) => {
      starSky = sky
      setStarOpacity(sky, 0)
      stage.root.add(sky)
    })

    await stage.wait(SUNSET.hold)
    showCaption({ icon: NIGHT_ICON, text: launchText })
    say('solar-launch')
    fadeSky(stage, 'night', SUNSET.seconds)
    await stage.tween({
      duration: SUNSET.seconds,
      update: (share) => {
        sun.position.y = SUNSET.sunStart[1] - share * share * SUNSET.sunFall
        if (starSky) setStarOpacity(starSky, share)
      },
    })
    meadow.remove(sun)
    stage.discard(sun)
    meadow.add(buildFireflies(stage))
    await waitForLaunch()
    await liftOff(meadow, restingHeight)
  }

  function waitForLaunch() {
    return new Promise((resolve) => {
      handleRocketTap = () => {
        handleRocketTap = () => {}
        helper.done()
        resolve()
      }
      helper.ask({
        repeat: () => {
          showCaption({ icon: NIGHT_ICON, text: launchText })
          say('solar-launch')
        },
        showHint: () => {
          playSound('boing')
          hop(stage, rocket, { height: 0.7 })
        },
      })
    })
  }

  async function liftOff(meadow, restingHeight) {
    for (let number = COUNTDOWN.from; number >= 1; number--) {
      showCaption({ icon: ROCKET_ICON, text: countedText(number) })
      say(`count-${number}`)
      playSound('nudge')
      await stage.tween({
        duration: COUNTDOWN.seconds,
        update: () => {
          rocket.position.x = (Math.random() - 0.5) * LIFT_OFF.shake * (COUNTDOWN.from + 1 - number)
        },
      })
    }
    showCaption({ icon: ROCKET_ICON, text: liftOffText })
    say('solar-lift-off')
    playSound('rocket')
    blowSmoke(meadow)
    fadeSky(stage, 'space', LIFT_OFF.skySeconds)
    const start = stage.currentView()
    const { width, height } = start
    stage.resetTurning()
    frameScene = () => {}
    await stage.tween({
      duration: LIFT_OFF.seconds,
      update: (share) => {
        const climbed = share ** 2.4 * LIFT_OFF.height
        const look = easeInOut(Math.min(share * 1.3, 1))
        rocket.position.set((Math.random() - 0.5) * LIFT_OFF.shake, restingHeight + climbed, 0)
        rocket.userData.thrust = Math.min(share * 6, 1)
        stage.fitView({
          target: new THREE.Vector3(
            start.target.x * (1 - look),
            THREE.MathUtils.lerp(start.target.y, restingHeight, look) + climbed,
            start.target.z * (1 - look),
          ),
          direction: directionFrom(
            azimuthOf(start.direction) * (1 - look),
            THREE.MathUtils.lerp(elevationOf(start.direction), LIFT_OFF.lookUp, look),
          ),
          width,
          height,
        })
      },
    })
    stage.discard(meadow)
    stage.scene.fog = null
    stage.tintBounceLight(SPACE_LIGHT.bounce)
  }

  function blowSmoke(meadow) {
    const puffs = Array.from({ length: SMOKE.count }, (_, index) => {
      const puff = part(sphere(1), SMOKE.color, { position: [0, PAD.height, 0] })
      const around = (index / SMOKE.count) * FULL_TURN
      Object.assign(puff.material, { transparent: true, emissive: new THREE.Color('#8a7fa8') })
      puff.scale.setScalar(0.001)
      meadow.add(puff)
      return { puff, around, reach: SMOKE.reach * (0.5 + Math.random() * 0.5), size: SMOKE.size * (0.6 + Math.random() * 0.7) }
    })
    stage.tween({
      duration: SMOKE.seconds,
      update: (share) => {
        const travelled = easeOutCubic(share)
        for (const { puff, around, reach, size } of puffs) {
          puff.position.set(Math.sin(around) * reach * travelled, 0.4 + size * travelled, Math.cos(around) * reach * travelled)
          puff.scale.setScalar(Math.max(size * travelled, 0.001))
          puff.material.opacity = 0.9 * (1 - share ** 2)
        }
      },
    })
  }

  // ——— The way between two missions ———

  async function travelTo(number) {
    const { direction, seconds, viewHeight, rocketHeight } = TRAVEL
    mission = missions[number - 1]
    handleRocketTap = () => {}
    rocketIsHome = false
    stage.resetTurning()
    frameScene = () => stage.fitView({ target: new THREE.Vector3(), direction: FRONT, width: viewHeight, height: viewHeight })
    frameScene()
    shineSpaceLight(SPACE_LIGHT)
    showCaption({ picture: bodyPictureAddress(mission.picture), text: missionText(number) })
    say(`solar-mission-${number}`)
    playSound('whoosh')
    const streaks = buildStreaks()
    stage.root.add(streaks)
    rocket.scale.setScalar(rocketHeight)
    const start = direction.clone().multiplyScalar(-viewHeight)
    const end = direction.clone().multiplyScalar(viewHeight)
    rocket.position.copy(start)
    let lastShare = 0
    await stage.tween({
      duration: seconds,
      update: (share) => {
        const along = 0.5 + 4 * (share - 0.5) ** 3
        rocket.position.lerpVectors(start, end, along)
        rocket.userData.thrust = 1
        aimRocket(direction)
        streaks.userData.rush((share - lastShare) * seconds, Math.sin(share * Math.PI))
        lastShare = share
      },
    })
    stage.discard(streaks)
    await openMission()
  }

  function buildStreaks() {
    const { direction } = TRAVEL
    const { count, reach, depth, length, speed, color } = STREAKS
    const spread = (size) => (Math.random() - 0.5) * 2 * size
    const heads = Array.from({ length: count }, () => new THREE.Vector3(spread(reach), spread(reach), spread(depth) - 3))
    const shape = new THREE.BufferGeometry()
    shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 6), 3))
    const streaks = new THREE.LineSegments(
      shape,
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }),
    )
    streaks.frustumCulled = false
    streaks.userData.rush = (deltaSeconds, strength) => {
      heads.forEach((head, index) => {
        head.addScaledVector(direction, -speed * deltaSeconds)
        if (head.dot(direction) < -reach) head.addScaledVector(direction, reach * 2)
        const tail = head.clone().addScaledVector(direction, length * strength)
        shape.attributes.position.setXYZ(index * 2, head.x, head.y, head.z)
        shape.attributes.position.setXYZ(index * 2 + 1, tail.x, tail.y, tail.z)
      })
      shape.attributes.position.needsUpdate = true
      streaks.material.opacity = strength * 0.8
    }
    return streaks
  }

  // ——— A mission ———

  function shineSpaceLight({ sky, sun }) {
    stage.lights.sky.intensity = sky
    stage.lights.sun.intensity = sun
  }

  async function openMission() {
    const group = new THREE.Group()
    missionGroup = group
    for (const [bodyId, plan] of Object.entries(mission.bodies)) addBody(bodyId, plan)
    if (mission.isSunny) {
      group.add(new THREE.PointLight('#fff3dc', SUNNY_LIGHT.glow, 0, 0))
      shineSpaceLight(SUNNY_LIGHT)
    }
    placeBodies()
    moveBodies(0)
    group.scale.setScalar(0.001)
    stage.root.add(group)
    frameScene = () => {
      const [x, y, z] = forLayout(mission.frame)
      frameAround(boxCorners([-x, -y, -z], [x, y, z]), new THREE.Vector3(...forLayout(mission.view)))
    }
    frameScene()
    rocket.position.copy(homeSpot()).addScaledVector(homeHeading(), -stage.visibleSize.height * 0.5)
    rocket.scale.setScalar(homeSize())
    handleRocketTap = loopRocket
    flyHome(OPEN_SECONDS)
    await scaleTo(stage, group, 1, { duration: OPEN_SECONDS, ease: easeOutBack })
  }

  async function closeMission() {
    const group = missionGroup
    for (const { pieces } of bodies.values()) for (const { thing } of pieces) stage.removeTappable(thing)
    await scaleTo(stage, group, 0, { duration: CLOSE_SECONDS, ease: easeOutCubic })
    bodies.clear()
    stage.discard(group)
    missionGroup = null
    shineSpaceLight(SPACE_LIGHT)
  }

  function addBody(bodyId, plan) {
    const parent = plan.around ? bodies.get(plan.around).focus : null
    const entry = { bodyId, plan, parent, angle: THREE.MathUtils.degToRad(plan.startAt ?? 0), pieces: [], focus: null }
    let holder = missionGroup
    if (parent) {
      const isNearThePlanet = plan.isInEquator || !isGlobe(bodyId)
      holder = new THREE.Group()
      holder.rotation.x = THREE.MathUtils.degToRad(plan.inclination ?? 0)
      holder.add(buildOrbitLine(plan.distance))
      ;(isNearThePlanet ? parent.userData.axis : parent).add(holder)
    }
    for (const offset of trainPlaces(bodyId)) {
      const thing = buildBody(bodyId, plan.size)
      const touch = isGlobe(bodyId) ? Math.max(plan.size * 1.12, mission.touch) : mission.touch
      if (plan.turnSeconds) thing.userData.turnSpeed = FULL_TURN / plan.turnSeconds
      stage.makeTappable(thing, () => handleBodyTap(entry, thing), { radius: touch })
      holder.add(thing)
      entry.pieces.push({ thing, offset })
    }
    entry.focus = entry.pieces[Math.floor(entry.pieces.length / 2)].thing
    if (plan.hasBeam) entry.focus.add(buildBeam(plan.distance - mission.bodies[plan.around].size))
    bodies.set(bodyId, entry)
  }

  function buildBeam(length) {
    const shape = new THREE.ConeGeometry(BEAM.width, length, 24, 1, true).rotateZ(-Math.PI / 2)
    shape.translate(-length / 2, 0, 0)
    return letTapsThrough(
      new THREE.Mesh(
        shape,
        new THREE.MeshBasicMaterial({
          color: BEAM.color,
          transparent: true,
          opacity: BEAM.opacity,
          side: THREE.DoubleSide,
          depthWrite: false,
          fog: false,
        }),
      ),
    )
  }

  function placeBodies() {
    for (const { plan, focus } of bodies.values()) if (plan.at) focus.position.set(...forLayout(plan.at))
  }

  function isBehindItsPlanet({ focus, parent }) {
    const center = parent.getWorldPosition(new THREE.Vector3())
    const toCamera = stage.camera.position.clone().sub(center).normalize()
    const away = focus.getWorldPosition(new THREE.Vector3()).sub(center)
    const depth = away.dot(toCamera)
    return depth < 0 && away.addScaledVector(toCamera, -depth).length() < parent.userData.radius
  }

  function moveBodies(deltaSeconds) {
    for (const entry of bodies.values()) {
      const { plan, parent, pieces } = entry
      if (plan.staysAbove !== undefined) {
        entry.angle = parent.userData.globe.rotation.y + THREE.MathUtils.degToRad(plan.staysAbove)
      } else if (parent) {
        const hurry = isBehindItsPlanet(entry) ? HIDDEN_SPEED : 1
        entry.angle += (deltaSeconds * hurry * FULL_TURN) / plan.seconds
      }
      for (const { thing, offset } of pieces) {
        const { globe, turnSpeed } = thing.userData
        if (parent) {
          const angle = entry.angle + offset
          thing.position.set(Math.cos(angle) * plan.distance, 0, -Math.sin(angle) * plan.distance)
          if (!globe) thing.rotation.y = angle
          if (plan.keepsItsFace) globe.rotation.y = angle + Math.PI
        }
        if (globe && !plan.keepsItsFace) globe.rotation.y += turnSpeed * deltaSeconds
      }
    }
  }

  // ——— One question ———

  function askFor(bodyId) {
    return new Promise((resolve) => {
      wantedId = bodyId
      finishQuestion = resolve
      ask()
      helper.ask({ repeat: ask, showHint: () => pulse(bodies.get(bodyId)) })
    })
  }

  function ask() {
    callNumber += 1
    showCaption({ picture: bodyPictureAddress(wantedId), text: bodyWords[wantedId].find })
    say(`solar-find-${wantedId}`)
  }

  function pulse({ pieces }) {
    playSound('boing')
    for (const { thing } of pieces) {
      if (thing.userData.isPulsing) continue
      thing.userData.isPulsing = true
      stage
        .tween({
          duration: PULSE.seconds,
          update: (share) => thing.scale.setScalar(1 + PULSE.size * Math.sin(share * Math.PI * PULSE.beats) ** 2),
        })
        .then(() => {
          thing.userData.isPulsing = false
        })
    }
  }

  function isInFrontOf(thing, wanted) {
    const eye = stage.camera.position
    const ray = thing.getWorldPosition(new THREE.Vector3()).sub(eye).normalize()
    return wanted.pieces.some((piece) => {
      const toWanted = piece.thing.getWorldPosition(new THREE.Vector3()).sub(eye)
      return toWanted.addScaledVector(ray, -toWanted.dot(ray)).length() < mission.touch
    })
  }

  function handleBodyTap(entry, thing) {
    if (!wantedId) return
    const wanted = bodies.get(wantedId)
    const coversTheWanted = entry.parent && entry.parent === wanted.parent && isInFrontOf(thing, wanted)
    if (entry === wanted || (coversTheWanted && !isBehindItsPlanet(wanted))) {
      visit(wanted)
      return
    }
    callNumber += 1
    helper.miss()
    pulse(entry)
    playSound('nudge')
    say(`solar-name-${entry.bodyId}`)
    showCaption({ picture: bodyPictureAddress(entry.bodyId), text: `${bodyWords[entry.bodyId].name}!` })
    askAgainSoon()
  }

  async function askAgainSoon() {
    const thisCall = callNumber
    await stage.wait(ASK_AGAIN_SECONDS)
    if (wantedId && thisCall === callNumber) ask()
  }

  function setClock(speed) {
    const start = clock.speed
    return stage.tween({
      duration: 0.4,
      update: (share) => {
        clock.speed = THREE.MathUtils.lerp(start, speed, share)
      },
    })
  }

  function glideTo(goal, seconds) {
    const start = stage.currentView()
    const turn = shortestTurn(azimuthOf(start.direction), azimuthOf(goal.direction))
    stage.resetTurning()
    return stage.tween({
      duration: seconds,
      ease: easeInOut,
      update: (share) => {
        stage.fitView({
          target: start.target.clone().lerp(goal.target, share),
          direction: directionFrom(
            azimuthOf(start.direction) + turn * share,
            THREE.MathUtils.lerp(elevationOf(start.direction), elevationOf(goal.direction), share),
          ),
          width: start.width * (goal.width / start.width) ** share,
          height: start.height * (goal.height / start.height) ** share,
        })
      },
    })
  }

  async function glideBack(seconds) {
    const start = stage.currentView()
    stage.resetTurning()
    frameScene()
    const goal = stage.currentView()
    stage.fitView(start)
    await glideTo(goal, seconds)
    frameScene()
  }

  function closeUpDirection({ plan, parent }, center) {
    const ownDirection = stage.currentView().direction
    if (!plan.closeUp) return ownDirection
    const outward = center.clone().sub(parent.getWorldPosition(new THREE.Vector3()))
    const turn = plan.closeUp === 'sunny' ? CLOSE_UP.sunnyTurn : 0
    return directionFrom(azimuthOf(outward) + turn, CLOSE_UP.elevation)
  }

  async function visit(entry) {
    const { bodyId, plan, focus } = entry
    const { fact } = bodyWords[bodyId]
    const picture = bodyPictureAddress(bodyId)
    const praiseIndex = Math.floor(Math.random() * praiseWords.length)
    const keepFrame = frameScene
    wantedId = null
    callNumber += 1
    helper.done()
    progress.reward()
    playSound('chime')
    say(`praise-${praiseIndex}`)
    showCaption({ picture, text: praiseWords[praiseIndex] })
    playSound('whoosh')
    await setClock(0)

    const center = focus.getWorldPosition(new THREE.Vector3())
    const radius = isGlobe(bodyId) ? plan.size : plan.size * 0.5
    const rocketSize = radius * ROCKET_SHARE_OF_BODY
    const circle = radius * Math.max(widthInRadii(bodyId), 1.1) * CIRCLE_SHARE + rocketSize * 0.4
    const direction = closeUpDirection(entry, center)
    const span = (circle + rocketSize * 0.5) * 2 * CLOSE_UP.margin
    const closeView = {
      target: center.clone().addScaledVector(UP, radius * CLOSE_UP.lift),
      direction,
      width: span,
      height: Math.max(span * 0.72, radius * 3.4),
    }
    const right = UP.clone().cross(direction).normalize()
    const toward = direction.clone().multiplyScalar(0.94).addScaledVector(UP, 0.18).normalize()
    const placeOnCircle = (turn) =>
      center
        .clone()
        .addScaledVector(right, Math.cos(turn) * circle)
        .addScaledVector(toward, Math.sin(turn) * circle)
    const start = rocket.position.clone()
    const end = placeOnCircle(0)
    const middle = start.clone().lerp(end, 0.6).addScaledVector(right, circle)
    frameScene = () => {}
    await Promise.all([
      glideTo(closeView, FLY_SECONDS),
      flyAlong(new THREE.QuadraticBezierCurve3(start, middle, end), rocketSize, FLY_SECONDS),
    ])

    showCaption({ picture, text: fact })
    say(`solar-fact-${bodyId}`)
    burstStars(stage, center.clone().addScaledVector(direction, radius * 1.2), 14, radius * 0.7)
    await stage.tween({
      duration: VISIT_SECONDS,
      update: (share) => {
        const turn = share * FULL_TURN * VISIT_TURNS
        rocket.position.copy(placeOnCircle(turn))
        aimRocket(placeOnCircle(turn + 0.05).sub(rocket.position), 0.3)
      },
    })

    frameScene = keepFrame
    await Promise.all([glideBack(RETURN_SECONDS), flyHome(RETURN_SECONDS)])
    await setClock(1)
    finishQuestion()
  }

  // ——— A picture of stars ———

  async function drawStars(pictureId) {
    const picture = await buildStarPicture(pictureId, STAR_PICTURE.span)
    if (!picture) {
      progress.reward()
      return
    }
    const { sky, stars, lines, size } = picture
    const group = new THREE.Group()
    const shown = stars.map((star, index) => buildPictureStar(star, index, distanceToNearest(star, stars)))
    const drawnLines = new Set()
    group.add(sky, ...shown.map(({ star }) => star))
    stage.root.add(group)
    starSky.visible = false
    stage.resetTurning()
    frameScene = () => {
      const x = size.x / 2 + STAR_PICTURE.margin
      const y = size.y / 2 + STAR_PICTURE.margin
      frameAround(boxCorners([-x, -y, 0], [x, y, 0]), FRONT)
    }
    frameScene()
    pictureStars = shown
    stage.removeTappable(rocket)
    setStarOpacity(sky, STAR_PICTURE.neighbours)

    function askForStars() {
      showCaption({ picture: bodyPictureAddress(pictureId), text: tapStarsText })
      say('solar-tap-stars')
    }

    askForStars()
    await new Promise((resolve) => {
      answerStar = (tapped) => {
        const entry = tapped.isLit() ? darkStarNear(tapped, shown) : tapped
        if (!entry) return
        entry.light()
        helper.hit()
        playSound('twinkle')
        flyToStar(entry.star.position)
        burstStars(stage, entry.star.position, 6, 0.4)
        lines.forEach(([first, second], index) => {
          if (drawnLines.has(index) || !shown[first].isLit() || !shown[second].isLit()) return
          drawnLines.add(index)
          group.add(buildStarLine(shown[first].star.position, shown[second].star.position))
        })
        if (shown.every(({ isLit }) => isLit())) resolve()
      }
      helper.ask({
        repeat: askForStars,
        showHint: () => {
          const next = shown.find(({ isLit }) => !isLit())
          playSound('boing')
          scaleTo(stage, next.star, 1.7, { duration: 0.35 }).then(() => scaleTo(stage, next.star, 1, { duration: 0.35 }))
        },
      })
    })
    answerStar = null
    helper.done()
    progress.reward()
    playSound('chime')
    showCaption({ picture: bodyPictureAddress(pictureId), text: starPictureTexts[pictureId] })
    say(`solar-stars-${pictureId}`)
    burstStars(stage, new THREE.Vector3(0, 0, 1), 24, 1.6)
    flyHome()
    await stage.wait(STAR_PICTURE.showSeconds)
    pictureStars = []
    stage.makeTappable(rocket, tapRocket)
    stage.discard(group)
    starSky.visible = true
  }

  function distanceToNearest(star, stars) {
    return Math.min(...stars.filter((other) => other !== star).map(({ place }) => place.distanceTo(star.place)))
  }

  function darkStarNear({ star }, shown) {
    const dark = shown.filter((entry) => !entry.isLit() && entry.star.position.distanceTo(star.position) < STAR_PICTURE.touch)
    const distanceOf = (entry) => entry.star.position.distanceTo(star.position)
    return dark.sort((first, second) => distanceOf(first) - distanceOf(second))[0]
  }

  function twinkle({ halo, isLit, brightness, index }, elapsedSeconds) {
    halo.scale.setScalar(brightness * (isLit() ? 1.5 : 1 + 0.18 * Math.sin(elapsedSeconds * 2.6 + index * 1.7)))
  }

  function buildPictureStar({ place, magnitude, colorIndex }, index, roomAround) {
    const star = new THREE.Group()
    const brightness = Math.min(THREE.MathUtils.clamp(2.6 - magnitude * 0.25, 1.6, 2.6), roomAround * 1.5)
    const halo = buildHalo(starColor(colorIndex), brightness)
    const core = buildHalo('#ffffff', brightness * 0.45)
    let lit = false
    halo.material.opacity = STAR_PICTURE.dim
    star.position.copy(place)
    star.add(halo, core)
    const entry = {
      star,
      halo,
      brightness,
      index,
      isLit: () => lit,
      light: () => {
        lit = true
        halo.material.opacity = 1
      },
    }
    stage.makeTappable(star, () => answerStar?.(entry), { radius: STAR_PICTURE.touch })
    return entry
  }

  function buildStarLine(from, to) {
    const { color, radius } = STAR_LINE
    const line = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, from.distanceTo(to), 8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, fog: false }),
    )
    line.position.lerpVectors(from, to, 0.5)
    line.quaternion.setFromUnitVectors(UP, to.clone().sub(from).normalize())
    return line
  }

  function flyToStar(place) {
    const start = rocket.position.clone()
    const end = place.clone().add(new THREE.Vector3(0.9, -0.9, 0.8))
    const middle = start.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 0, 1))
    return flyAlong(new THREE.QuadraticBezierCurve3(start, middle, end), STAR_PICTURE.rocketHeight, STAR_PICTURE.flySeconds)
  }
}
