import * as THREE from 'three'
import { loadModel, loadedModel } from './models.js'
import { buildPicture } from './pictures.js'

function paint(body, color) {
  body.traverse((piece) => {
    if (!piece.isMesh) return
    piece.material = piece.material.clone()
    piece.material.color.set(color)
    piece.material.emissive.set(color)
  })
}

export function buildFigure({ modelAddress, pictureAddress, height, span, color, anchor = 'ground' }) {
  const figure = new THREE.Group()

  function showBody(model) {
    const { size } = model.userData
    const scale = height ?? span / Math.max(size.x, size.y, size.z)
    const body = model.clone()
    body.scale.setScalar(scale)
    if (anchor === 'center') body.position.y = (-size.y * scale) / 2
    if (color) paint(body, color)
    figure.add(body)
    figure.userData.isSolid = true
  }

  function showPictureUntilLoaded() {
    const picture = buildPicture(pictureAddress, { height, span, color, anchor })
    figure.add(picture)
    loadModel(modelAddress).then((model) => {
      if (!model) return
      figure.remove(picture)
      picture.traverse((piece) => {
        piece.material?.map?.dispose()
        piece.material?.dispose()
      })
      showBody(model)
    })
  }

  figure.userData.isSolid = false
  if (loadedModel(modelAddress)) showBody(loadedModel(modelAddress))
  else showPictureUntilLoaded()
  return figure
}

export function fitSolid(solid, { height, span, anchor = 'ground' } = {}) {
  const figure = new THREE.Group()
  const bounds = new THREE.Box3().setFromObject(solid)
  const size = bounds.getSize(new THREE.Vector3())
  const middle = bounds.getCenter(new THREE.Vector3())
  const scale = height ? height / size.y : (span ?? 1) / Math.max(size.x, size.y, size.z)
  solid.scale.multiplyScalar(scale)
  solid.position.sub(middle).multiplyScalar(scale)
  if (anchor === 'ground') solid.position.y += (size.y * scale) / 2
  figure.add(solid)
  figure.userData.isSolid = true
  return figure
}
