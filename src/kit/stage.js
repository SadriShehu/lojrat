import * as THREE from 'three'
import { hideCaption } from './caption.js'

const VERTICAL_FIELD_OF_VIEW = 40
const HALF_VERTICAL_TANGENT = Math.tan(THREE.MathUtils.degToRad(VERTICAL_FIELD_OF_VIEW / 2))
const FRAMING_PASSES = 6
const SMALLEST_FRAMED_SIZE = 1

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
  let view = {
    target: new THREE.Vector3(),
    direction: new THREE.Vector3(0, 0, 1),
    width: 10,
    height: 10,
  }
  let elapsedSeconds = 0
  let disposed = false

  scene.add(root)
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfe8c0, 1.6))
  const sunLight = new THREE.DirectionalLight(0xffffff, 1.7)
  sunLight.position.set(4, 9, 7)
  scene.add(sunLight)

  canvas.addEventListener('pointerdown', handlePointerDown)
  applyView()

  function aspectRatio() {
    return canvas.clientWidth / Math.max(canvas.clientHeight, 1)
  }

  function isPortrait() {
    return aspectRatio() < 1
  }

  function fitView(nextView) {
    view = { ...view, ...nextView }
    applyView()
  }

  function applyView() {
    const aspect = aspectRatio()
    const distanceForHeight = view.height / 2 / HALF_VERTICAL_TANGENT
    const distanceForWidth = view.width / 2 / (HALF_VERTICAL_TANGENT * aspect)
    const distance = Math.max(distanceForHeight, distanceForWidth)
    camera.aspect = aspect
    camera.position
      .copy(view.target)
      .addScaledVector(view.direction.clone().normalize(), distance)
    camera.lookAt(view.target)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    visibleSize.height = 2 * distance * HALF_VERTICAL_TANGENT
    visibleSize.width = visibleSize.height * aspect
  }

  function frameAround(points, direction, { top = 0, bottom = 0, side = 0 } = {}) {
    const target = points.reduce((sum, point) => sum.add(point), new THREE.Vector3()).divideScalar(points.length)
    const sideways = new THREE.Vector3()
    const upward = new THREE.Vector3()
    let size = Math.max(...points.map((point) => point.distanceTo(target) * 2), SMALLEST_FRAMED_SIZE)
    for (let pass = 0; pass < FRAMING_PASSES; pass++) {
      fitView({ target: target.clone(), direction, width: size, height: size })
      const seen = new THREE.Box3().setFromPoints(points.map((point) => point.clone().project(camera)))
      const widthShare = (seen.max.x - seen.min.x) / 2 / (1 - side * 2)
      const heightShare = (seen.max.y - seen.min.y) / 2 / (1 - top - bottom)
      sideways.setFromMatrixColumn(camera.matrixWorld, 0)
      upward.setFromMatrixColumn(camera.matrixWorld, 1)
      target
        .addScaledVector(sideways, ((seen.max.x + seen.min.x) / 2) * (visibleSize.width / 2))
        .addScaledVector(upward, ((seen.max.y + seen.min.y) / 2 + top - bottom) * (visibleSize.height / 2))
      size *= Math.max(widthShare, heightShare)
    }
    fitView({ target, direction, width: size, height: size })
  }

  function resize() {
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
    if (hits.length === 0) return
    const tapped = findTappableAncestor(hits[0].object)
    tapHandlers.get(tapped)?.(tapped)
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
    canvas.removeEventListener('pointerdown', handlePointerDown)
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
    isPortrait,
    fitView,
    frameAround,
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
