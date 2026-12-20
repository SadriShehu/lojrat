import * as THREE from 'three'
import { hideCaption } from './caption.js'

const VERTICAL_FIELD_OF_VIEW = 40
const HALF_VERTICAL_TANGENT = Math.tan(THREE.MathUtils.degToRad(VERTICAL_FIELD_OF_VIEW / 2))
const SMALLEST_FRAMED_SIZE = 1
const TURN_START_PIXELS = 10
const TURN_PER_PIXEL = 0.008
const LIFT_PER_PIXEL = 0.004
const LOWEST_LIFT = THREE.MathUtils.degToRad(5)
const HIGHEST_LIFT = THREE.MathUtils.degToRad(80)
const WORLD_UP = new THREE.Vector3(0, 1, 0)
const SUN_PLACE = new THREE.Vector3(4, 9, 7)
const SAFE_AREA = { top: '--safe-top', right: '--safe-right', bottom: '--safe-bottom', left: '--safe-left' }
const SAFE_AREA_CHECK_SECONDS = 0.5

export function createStage(canvas) {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(VERTICAL_FIELD_OF_VIEW, 1, 0.1, 300)
  const root = new THREE.Group()
  const raycaster = new THREE.Raycaster()
  const tapHandlers = new Map()
  const frameHandlers = new Set()
  const resizeHandlers = new Set()
  const disposeHandlers = new Set()
  const tweens = new Set()
  const timers = new Set()
  const visibleSize = { width: 1, height: 1 }
  const safeBands = { left: 0, right: 0, top: 0, bottom: 0, side: 0 }
  const turning = { around: 0, lift: 0, pointerId: null, lastX: 0, lastY: 0, travelled: 0 }
  let view = {
    target: new THREE.Vector3(),
    direction: new THREE.Vector3(0, 0, 1),
    upward: WORLD_UP,
    width: 10,
    height: 10,
  }
  let framing = null
  let elapsedSeconds = 0
  let secondsSinceSafeAreaCheck = 0
  let disposed = false

  scene.add(root, camera)
  const skyLight = new THREE.HemisphereLight(0xffffff, 0xcfe8c0, 1.6)
  const sunLight = new THREE.DirectionalLight(0xffffff, 1.7)
  scene.add(skyLight, sunLight)

  const pointerListeners = {
    pointerdown: handlePointerDown,
    pointermove: handlePointerMove,
    pointerup: handlePointerEnd,
    pointercancel: handlePointerEnd,
  }
  for (const [eventName, listener] of Object.entries(pointerListeners)) canvas.addEventListener(eventName, listener)
  measureSafeBands()
  aimLights()
  applyView()

  function aspectRatio() {
    return canvas.clientWidth / Math.max(canvas.clientHeight, 1)
  }

  function safeAspectRatio() {
    return aspectRatio() * (1 - safeBands.side * 2)
  }

  function measureSafeBands() {
    const style = getComputedStyle(document.documentElement)
    const pixels = (name) => Number.parseFloat(style.getPropertyValue(name)) || 0
    const width = Math.max(canvas.clientWidth, 1)
    const height = Math.max(canvas.clientHeight, 1)
    const measured = {
      left: pixels(SAFE_AREA.left) / width,
      right: pixels(SAFE_AREA.right) / width,
      top: pixels(SAFE_AREA.top) / height,
      bottom: pixels(SAFE_AREA.bottom) / height,
    }
    const hasChanged = Object.keys(measured).some((edge) => measured[edge] !== safeBands[edge])
    Object.assign(safeBands, measured, { side: Math.max(measured.left, measured.right) })
    return hasChanged
  }

  function followSafeArea(deltaSeconds) {
    secondsSinceSafeAreaCheck += deltaSeconds
    if (secondsSinceSafeAreaCheck < SAFE_AREA_CHECK_SECONDS) return
    secondsSinceSafeAreaCheck = 0
    if (measureSafeBands()) resize()
  }

  function isPortrait() {
    return aspectRatio() < 1
  }

  function fitView(nextView) {
    framing = null
    setView(nextView)
  }

  function setView(nextView) {
    view = { ...view, ...nextView }
    aimLights()
    applyView()
  }

  function aimLights() {
    skyLight.position.copy(view.upward)
    sunLight.position.copy(SUN_PLACE).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(WORLD_UP, view.upward))
  }

  function tintBounceLight(color) {
    skyLight.groundColor.set(color)
  }

  function measureView({ width, height }) {
    const aspect = safeAspectRatio()
    const distance = Math.max(height / 2 / HALF_VERTICAL_TANGENT, width / 2 / (HALF_VERTICAL_TANGENT * aspect))
    return { width: 2 * distance * HALF_VERTICAL_TANGENT * aspect, height: 2 * distance * HALF_VERTICAL_TANGENT }
  }

  function turnedDirection() {
    const direction = view.direction.clone().normalize()
    const flat = direction.clone().projectOnPlane(view.upward)
    if (flat.lengthSq() < 1e-6) return direction
    const ownLift = Math.atan2(direction.dot(view.upward), flat.length())
    const lift = THREE.MathUtils.clamp(
      ownLift + turning.lift,
      Math.min(ownLift, LOWEST_LIFT),
      Math.max(ownLift, HIGHEST_LIFT),
    )
    turning.lift = lift - ownLift
    return flat
      .normalize()
      .applyAxisAngle(view.upward, turning.around)
      .multiplyScalar(Math.cos(lift))
      .addScaledVector(view.upward, Math.sin(lift))
  }

  function applyView() {
    const aspect = aspectRatio()
    const distanceForHeight = view.height / 2 / HALF_VERTICAL_TANGENT
    const distanceForWidth = view.width / 2 / (HALF_VERTICAL_TANGENT * safeAspectRatio())
    const distance = Math.max(distanceForHeight, distanceForWidth)
    camera.aspect = aspect
    camera.up.copy(view.upward)
    camera.position.copy(view.target).addScaledVector(turnedDirection(), distance)
    camera.lookAt(view.target)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    visibleSize.height = 2 * distance * HALF_VERTICAL_TANGENT
    visibleSize.width = visibleSize.height * aspect
  }

  function frameAround(points, direction, { top = 0, bottom = 0, side = 0, upward = WORLD_UP } = {}) {
    if (points.length === 0) return
    framing = { points, direction, bands: { top, bottom, side, upward } }
    const rightBand = side + safeBands.right
    const leftBand = side + safeBands.left
    const topBand = top + safeBands.top
    const bottomBand = bottom + safeBands.bottom
    setView({ target: new THREE.Vector3(), direction, upward, width: SMALLEST_FRAMED_SIZE, height: SMALLEST_FRAMED_SIZE })
    const screenRight = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0)
    const screenUp = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1)
    const towardCamera = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2)
    const rightSlope = HALF_VERTICAL_TANGENT * aspectRatio() * (1 - rightBand * 2)
    const leftSlope = HALF_VERTICAL_TANGENT * aspectRatio() * (1 - leftBand * 2)
    const topSlope = HALF_VERTICAL_TANGENT * (1 - topBand * 2)
    const bottomSlope = HALF_VERTICAL_TANGENT * (1 - bottomBand * 2)
    const reach = { right: -Infinity, left: -Infinity, top: -Infinity, bottom: -Infinity }
    let depthSum = 0
    for (const point of points) {
      const across = point.dot(screenRight)
      const above = point.dot(screenUp)
      const depth = point.dot(towardCamera)
      reach.right = Math.max(reach.right, across + rightSlope * depth)
      reach.left = Math.max(reach.left, -across + leftSlope * depth)
      reach.top = Math.max(reach.top, above + topSlope * depth)
      reach.bottom = Math.max(reach.bottom, -above + bottomSlope * depth)
      depthSum += depth
    }
    const middleDepth = depthSum / points.length
    const cameraDepth = Math.max(
      (reach.right + reach.left) / (rightSlope + leftSlope),
      (reach.top + reach.bottom) / (topSlope + bottomSlope),
      middleDepth + SMALLEST_FRAMED_SIZE / 2 / HALF_VERTICAL_TANGENT,
    )
    const cameraAcross = (reach.right - rightSlope * cameraDepth + leftSlope * cameraDepth - reach.left) / 2
    const cameraAbove = (reach.top - topSlope * cameraDepth + bottomSlope * cameraDepth - reach.bottom) / 2
    const height = (cameraDepth - middleDepth) * HALF_VERTICAL_TANGENT * 2
    const target = new THREE.Vector3()
      .addScaledVector(screenRight, cameraAcross)
      .addScaledVector(screenUp, cameraAbove)
      .addScaledVector(towardCamera, middleDepth)
    setView({ target, width: height * safeAspectRatio(), height })
  }

  function currentView() {
    const { target, width, height } = view
    return { target: target.clone(), direction: turnedDirection(), width, height }
  }

  function resetTurning() {
    turning.around = 0
    turning.lift = 0
  }

  function viewDistance() {
    return camera.position.distanceTo(view.target)
  }

  function showTurnedView() {
    if (framing) frameAround(framing.points, framing.direction, framing.bands)
    else applyView()
  }

  function resize() {
    measureSafeBands()
    applyView()
    resizeHandlers.forEach((handler) => handler())
  }

  function handlePointerDown(event) {
    const bounds = canvas.getBoundingClientRect()
    const pointer = new THREE.Vector2(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
    )
    raycaster.setFromCamera(pointer, camera)
    const hits = raycaster.intersectObjects([...tapHandlers.keys()], true)
    if (hits.length === 0) {
      startTurning(event)
      return
    }
    const tapped = findTappableAncestor(hits[0].object)
    tapHandlers.get(tapped)?.(tapped)
  }

  function startTurning(event) {
    if (turning.pointerId !== null) return
    turning.pointerId = event.pointerId
    turning.lastX = event.clientX
    turning.lastY = event.clientY
    turning.travelled = 0
    canvas.setPointerCapture?.(event.pointerId)
  }

  function stopTurning() {
    turning.pointerId = null
  }

  function handlePointerMove(event) {
    if (event.pointerId !== turning.pointerId) return
    const acrossPixels = event.clientX - turning.lastX
    const downPixels = event.clientY - turning.lastY
    turning.lastX = event.clientX
    turning.lastY = event.clientY
    turning.travelled += Math.abs(acrossPixels) + Math.abs(downPixels)
    if (turning.travelled < TURN_START_PIXELS) return
    turning.around -= acrossPixels * TURN_PER_PIXEL
    turning.lift += downPixels * LIFT_PER_PIXEL
    showTurnedView()
  }

  function handlePointerEnd(event) {
    if (event.pointerId === turning.pointerId) stopTurning()
  }

  function findTappableAncestor(object) {
    let current = object
    while (current && !tapHandlers.has(current)) current = current.parent
    return current
  }

  function makeTappable(object, handler, hitArea) {
    if (hitArea) object.add(buildHitSphere(hitArea))
    tapHandlers.set(object, handler)
  }

  function removeTappable(object) {
    tapHandlers.delete(object)
  }

  function onFrame(handler) {
    frameHandlers.add(handler)
  }

  function onResize(handler) {
    resizeHandlers.add(handler)
  }

  function onDispose(handler) {
    disposeHandlers.add(handler)
  }

  function tween({ duration, ease = (progress) => progress, update }) {
    return new Promise((resolve) => {
      tweens.add({ elapsed: 0, duration, ease, update, resolve })
    })
  }

  function wait(seconds) {
    return new Promise((resolve) => {
      timers.add({ remaining: seconds, resolve })
    })
  }

  function update(deltaSeconds) {
    if (disposed) return
    elapsedSeconds += deltaSeconds
    followSafeArea(deltaSeconds)
    for (const timer of timers) {
      timer.remaining -= deltaSeconds
      if (timer.remaining > 0) continue
      timers.delete(timer)
      timer.resolve()
    }
    for (const activeTween of tweens) {
      activeTween.elapsed += deltaSeconds
      const progress = Math.min(activeTween.elapsed / activeTween.duration, 1)
      activeTween.update(activeTween.ease(progress))
      if (progress < 1) continue
      tweens.delete(activeTween)
      activeTween.resolve()
    }
    frameHandlers.forEach((handler) => handler(deltaSeconds, elapsedSeconds))
  }

  function discard(object) {
    object.removeFromParent()
    object.traverse((child) => {
      tapHandlers.delete(child)
      releaseGraphicsMemory(child)
    })
  }

  function dispose() {
    disposed = true
    disposeHandlers.forEach((handler) => handler())
    disposeHandlers.clear()
    for (const [eventName, listener] of Object.entries(pointerListeners)) canvas.removeEventListener(eventName, listener)
    scene.traverse(releaseGraphicsMemory)
    tapHandlers.clear()
    frameHandlers.clear()
    resizeHandlers.clear()
    tweens.clear()
    timers.clear()
    hideCaption()
  }

  return {
    canvas,
    scene,
    camera,
    root,
    visibleSize,
    safeBands,
    isPortrait,
    fitView,
    measureView,
    currentView,
    resetTurning,
    viewDistance,
    frameAround,
    lights: { sky: skyLight, sun: sunLight },
    tintBounceLight,
    stopTurning,
    resize,
    makeTappable,
    removeTappable,
    onFrame,
    onResize,
    onDispose,
    tween,
    wait,
    update,
    discard,
    dispose,
  }
}

export function boxCorners([lowX, lowY, lowZ], [highX, highY, highZ]) {
  return [lowX, highX].flatMap((x) =>
    [lowY, highY].flatMap((y) => [lowZ, highZ].map((z) => new THREE.Vector3(x, y, z))),
  )
}

function buildHitSphere({ radius, height = 0 }) {
  const hitSphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  )
  hitSphere.position.y = height
  return hitSphere
}

function releaseGraphicsMemory(object) {
  object.geometry?.dispose()
  const materials = [object.material].flat().filter(Boolean)
  materials.forEach((material) => {
    material.map?.dispose()
    material.dispose()
  })
}
