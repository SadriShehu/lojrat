import * as THREE from 'three'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const UNPACKER_FOLDER = './draco/'
const MODEL_GLOW_COLOR = '#ffffff'
const MODEL_GLOW = 0.38
const BRIGHTEST_LEVEL = 255
const MIST_COLOR = '#d9f1ff'
const repaintsByModel = {
  lampPost: { lift: 0.6 },
  signal: { lift: 0.5 },
  mountain: { mist: 0.3 },
}

const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(UNPACKER_FOLDER))
const loading = new Map()
const loadedModels = new Map()
const mistLevels = [1, 3, 5].map((start) => parseInt(MIST_COLOR.slice(start, start + 2), 16))

function modelIdOf(address) {
  return address.split('/').pop().replace('.glb', '')
}

function repaint(texture, { lift = 1, mist = 0 }) {
  const { image } = texture
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  const context = canvas.getContext('2d')
  context.drawImage(image, 0, 0)
  const picture = context.getImageData(0, 0, canvas.width, canvas.height)
  const liftedLevels = Array.from(
    { length: BRIGHTEST_LEVEL + 1 },
    (_, level) => BRIGHTEST_LEVEL * (level / BRIGHTEST_LEVEL) ** lift,
  )
  for (let index = 0; index < picture.data.length; index++) {
    const channel = index % 4
    if (channel === 3) continue
    const lifted = liftedLevels[picture.data[index]]
    picture.data[index] = lifted + (mistLevels[channel] - lifted) * mist
  }
  context.putImageData(picture, 0, 0)
  texture.image = canvas
  texture.needsUpdate = true
}

function brighten(model, address) {
  const repaintPlan = repaintsByModel[modelIdOf(address)]
  model.traverse((piece) => {
    if (!piece.isMesh) return
    if (repaintPlan && piece.material.map) repaint(piece.material.map, repaintPlan)
    if (piece.material.map) piece.material.emissive.set(MODEL_GLOW_COLOR)
    else piece.material.emissive.copy(piece.material.color)
    piece.material.emissiveMap = piece.material.map
    piece.material.emissiveIntensity = MODEL_GLOW
  })
  model.userData.size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3())
  return model
}

export function loadModel(address) {
  if (!loading.has(address)) {
    const loaded = new Promise((resolve) => {
      loader.load(
        address,
        (file) => {
          loadedModels.set(address, brighten(file.scene, address))
          resolve(file.scene)
        },
        undefined,
        () => {
          loading.delete(address)
          resolve(null)
        },
      )
    })
    loading.set(address, loaded)
  }
  return loading.get(address)
}

export function loadedModel(address) {
  return loadedModels.get(address) ?? null
}
