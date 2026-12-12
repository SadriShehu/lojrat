import { buildFigure, fitSolid } from './figures.js'
import { loadModel } from './models.js'
import { buildPicture, loadPicture } from './pictures.js'
import { solidBuilders } from './solids.js'

const PICTURE_FOLDER = './objects'
const MODEL_FOLDER = './models'

const modelObjectIds = [
  'apple',
  'banana',
  'barn',
  'bone',
  'bread',
  'butterfly',
  'carrot',
  'cheese',
  'clock',
  'fish',
  'grass',
  'honey',
  'iceCream',
  'train',
  'tree',
  'wagon',
]

export const objectIds = [
  'apple',
  'arrow',
  'ball',
  'balloon',
  'banana',
  'barn',
  'bone',
  'bread',
  'butterfly',
  'car',
  'carrot',
  'cheese',
  'clock',
  'cloud',
  'daisies',
  'egg',
  'fish',
  'gateDoors',
  'grass',
  'grassTuftLow',
  'grassTuftTall',
  'heart',
  'honey',
  'house',
  'iceCream',
  'moon',
  'pinkFlowers',
  'puzzle',
  'shield',
  'star',
  'sun',
  'train',
  'tree',
  'trophy',
  'tulips',
  'wagon',
  'whiteBall',
  'whiteBlock',
  'whiteCircle',
  'whiteDiamond',
  'whiteHeart',
  'whiteMoon',
  'whiteSquare',
  'whiteStar',
  'whiteTriangle',
]

objectIds.forEach((objectId) => loadPicture(objectPictureAddress(objectId)))
modelObjectIds.forEach((objectId) => loadModel(objectModelAddress(objectId)))

export function objectPictureAddress(objectId) {
  return `${PICTURE_FOLDER}/${objectId}.webp`
}

function objectModelAddress(objectId) {
  return `${MODEL_FOLDER}/${objectId}.glb`
}

export function buildObject(objectId, options = {}) {
  if (solidBuilders[objectId]) return fitSolid(solidBuilders[objectId](options.color), options)
  if (!modelObjectIds.includes(objectId)) return buildPicture(objectPictureAddress(objectId), options)
  return buildFigure({
    modelAddress: objectModelAddress(objectId),
    pictureAddress: objectPictureAddress(objectId),
    ...options,
  })
}
