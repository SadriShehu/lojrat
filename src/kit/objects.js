import { buildPicture, loadPicture } from './pictures.js'

const PICTURE_FOLDER = './objects'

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
  'egg',
  'fish',
  'grass',
  'heart',
  'honey',
  'house',
  'iceCream',
  'moon',
  'puzzle',
  'star',
  'sun',
  'train',
  'tree',
  'trophy',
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

export function objectPictureAddress(objectId) {
  return `${PICTURE_FOLDER}/${objectId}.webp`
}

export function buildObject(objectId, options) {
  return buildPicture(objectPictureAddress(objectId), options)
}
