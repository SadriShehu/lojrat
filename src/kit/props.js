import * as THREE from 'three'
import { playSound } from './audio.js'
import { hop, scaleTo, wobble } from './motions.js'
import { loadModel, loadedModel } from './models.js'
import { createShadeMaker } from './shade.js'
import { burstStars } from './stars.js'

const MODEL_FOLDER = './models'
const SHADE_SPREAD = 1.15
const CLEARING_SPEED = 12
const SMALLEST_SHOWN_SIZE = 0.02
const UNMEASURED_PROP = { reach: 1.5, height: 4 }
const LAUNCH = { height: 6, seconds: 1.8 }
const DRIVE = { reach: 1.6, seconds: 1.1 }
const playfulMoves = {
  rocket: launch,
  hotAirBalloon: launch,
  plane: launch,
  toyCar: drive,
  tractor: drive,
  tree: wobble,
  appleTree: wobble,
  pine: wobble,
  plant: wobble,
  sunflower: wobble,
  bush: wobble,
  lampPost: wobble,
  signal: wobble,
}
const growthPlans = new WeakMap()

const buildGroundShade = createShadeMaker()

function launch(stage, thing) {
  const restingHeight = thing.position.y
  return stage.tween({
    duration: LAUNCH.seconds,
    update: (progress) => {
      thing.position.y = restingHeight + Math.sin(progress * Math.PI) * LAUNCH.height
      thing.rotation.y += 0.12 * Math.sin(progress * Math.PI)
    },
  })
}

function drive(stage, thing) {
  const start = thing.position.clone()
  const ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(thing.quaternion)
  return stage.tween({
    duration: DRIVE.seconds,
    update: (progress) => {
      thing.position.copy(start).addScaledVector(ahead, Math.sin(progress * Math.PI) * DRIVE.reach)
    },
  })
}

function jump(stage, thing) {
  return hop(stage, thing, { height: 0.55, duration: 0.45 })
}

export function buildProp(propId, { height, span, shade = buildGroundShade } = {}) {
  const prop = new THREE.Group()
  const address = `${MODEL_FOLDER}/${propId}.glb`
  prop.userData.propId = propId

  function showBody(model) {
    if (!model) return
    const { size } = model.userData
    const scale = height ?? span / Math.max(size.x, size.z)
    const body = model.clone()
    body.scale.setScalar(scale)
    prop.add(body)
    prop.userData.reach = (Math.max(size.x, size.z) * scale) / 2
    prop.userData.height = size.y * scale
    if (!shade) return
    prop.userData.shade = shade(size.x * scale * SHADE_SPREAD, size.z * scale * SHADE_SPREAD, 0, 0, 0)
    prop.add(prop.userData.shade)
  }

  if (loadedModel(address)) showBody(loadedModel(address))
  else loadModel(address).then(showBody)
  return prop
}

export function buildProps(plan, shade = buildGroundShade) {
  const props = new THREE.Group()
  for (const { id, x = 0, y = 0, z = 0, turnDegrees = 0, shaded = true, ...size } of plan) {
    const prop = buildProp(id, { ...size, shade: shaded ? shade : null })
    prop.position.set(x, y, z)
    prop.rotation.y = THREE.MathUtils.degToRad(turnDegrees)
    props.add(prop)
  }
  return props
}

export function keepViewClear(stage, things, corridorShare = 1) {
  const viewAxis = new THREE.Vector3()
  const toThing = new THREE.Vector3()
  stage.onFrame((deltaSeconds) => {
    const corridor = (Math.min(stage.visibleSize.width, stage.visibleSize.height) / 2) * corridorShare
    const viewLength = stage.viewDistance()
    stage.camera.getWorldDirection(viewAxis)
    for (const thing of things) {
      const { reach, height } = { ...UNMEASURED_PROP, ...thing.userData }
      thing.getWorldPosition(toThing).sub(stage.camera.position)
      toThing.y += height / 2
      const along = toThing.dot(viewAxis)
      const aside = Math.sqrt(Math.max(toThing.lengthSq() - along * along, 0))
      const isInTheWay = along > -reach && along < viewLength && aside < corridor + reach
      const shown = THREE.MathUtils.damp(thing.userData.shown ?? 1, isInTheWay ? 0 : 1, CLEARING_SPEED, deltaSeconds)
      thing.userData.shown = shown
      thing.visible = shown > SMALLEST_SHOWN_SIZE
      thing.scale.setScalar(Math.max(shown, SMALLEST_SHOWN_SIZE))
    }
  })
}

export function makePlayful(stage, things) {
  async function play(thing) {
    if (thing.userData.isPlaying) return
    thing.userData.isPlaying = true
    playSound('boing')
    await (playfulMoves[thing.userData.propId] ?? jump)(stage, thing)
    thing.userData.isPlaying = false
  }

  for (const thing of things) stage.makeTappable(thing, play)
}

export function prepareGrowth(stage, parent, plan, things = null) {
  growthPlans.set(stage, { parent, plan, things })
}

export async function growScenery(stage, levelNumber) {
  const growth = growthPlans.get(stage)
  const planned = growth?.plan[levelNumber - 2]
  if (!planned) return
  const { id, x = 0, y = 0, z = 0, turnDegrees = 0, ...size } = planned
  const thing = buildProp(id, size)
  thing.position.set(x, y, z)
  thing.rotation.y = THREE.MathUtils.degToRad(turnDegrees)
  thing.scale.setScalar(0.001)
  growth.parent.add(thing)
  playSound('chime')
  burstStars(stage, thing.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1, 0)), 10)
  await scaleTo(stage, thing, 1, { duration: 0.6 })
  makePlayful(stage, [thing])
  growth.things?.push(thing)
}
