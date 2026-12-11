import * as THREE from 'three'

const PICTURE_MARGIN_PIXELS = 12

const pictures = new Map()

function pictureAt(address) {
  if (!pictures.has(address)) {
    const image = new Image()
    const loaded = new Promise((resolve) => image.addEventListener('load', () => resolve(image)))
    image.src = address
    pictures.set(address, { image, loaded })
  }
  return pictures.get(address)
}

export function loadPicture(address) {
  return pictureAt(address).loaded
}

export function createPictureTexture(address) {
  const { image, loaded } = pictureAt(address)
  const texture = new THREE.Texture(image)
  texture.colorSpace = THREE.SRGBColorSpace
  loaded.then(() => {
    texture.needsUpdate = true
  })
  return texture
}

export function paintTintedPicture(canvas, image, color) {
  const context = canvas.getContext('2d')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  context.drawImage(image, 0, 0)
  context.globalCompositeOperation = 'multiply'
  context.fillStyle = color
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.globalCompositeOperation = 'destination-in'
  context.drawImage(image, 0, 0)
}

export function pictureSizeInPixels(address) {
  const { image } = pictureAt(address)
  if (image.naturalHeight === 0) return null
  return {
    width: image.naturalWidth,
    height: image.naturalHeight,
    contentWidth: image.naturalWidth - PICTURE_MARGIN_PIXELS * 2,
    contentHeight: image.naturalHeight - PICTURE_MARGIN_PIXELS * 2,
  }
}

export function buildPicture(address, { height, span, color = '#ffffff', anchor = 'ground', upright = false } = {}) {
  const figure = new THREE.Group()
  const map = createPictureTexture(address)
  const picture = upright
    ? new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map, color, transparent: true, alphaTest: 0.02 }),
      )
    : new THREE.Sprite(new THREE.SpriteMaterial({ map, color, alphaTest: 0.02 }))

  function fit(size) {
    const unitsPerPixel = height
      ? height / size.contentHeight
      : span / Math.max(size.contentWidth, size.contentHeight)
    picture.scale.set(size.width * unitsPerPixel, size.height * unitsPerPixel, 1)
    picture.position.y = anchor === 'ground' ? (size.contentHeight * unitsPerPixel) / 2 : 0
  }

  fit(pictureSizeInPixels(address) ?? { width: 1, height: 1, contentWidth: 1, contentHeight: 1 })
  loadPicture(address).then(() => fit(pictureSizeInPixels(address)))
  if (!upright) {
    picture.onBeforeRender = () => {
      picture.material.rotation = figure.rotation.z
    }
  }
  figure.add(picture)
  return figure
}
