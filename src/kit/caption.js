import { objectPictureAddress } from './objects.js'

const captionElement = document.getElementById('caption')
const pictureElement = document.getElementById('caption-picture')
const iconElement = document.getElementById('caption-icon')
const textElement = document.getElementById('caption-text')
const scoreboardElement = document.getElementById('scoreboard')
const levelElement = document.getElementById('level-badge')
const pointsElement = document.getElementById('points-badge')
const pointsChangeElement = document.getElementById('points-change')

export function showCaption({ text, icon = '', iconColor = '', picture = '' }) {
  pictureElement.hidden = picture === ''
  if (picture !== '') pictureElement.src = picture
  iconElement.textContent = picture === '' ? icon : ''
  iconElement.style.color = iconColor
  textElement.textContent = text
  captionElement.hidden = false
  restartAnimation(captionElement, 'caption-pop')
}

export function showLevelBadge(levelNumber) {
  showBadge(levelElement, 'trophy', levelNumber)
  scoreboardElement.hidden = false
}

export function showPoints(points) {
  showBadge(pointsElement, 'star', points)
  pointsElement.hidden = false
  scoreboardElement.hidden = false
}

export function flashPointChange(change) {
  pointsChangeElement.textContent = change > 0 ? `+${change}` : `−${-change}`
  pointsChangeElement.classList.remove('points-gained', 'points-lost')
  restartAnimation(pointsChangeElement, change > 0 ? 'points-gained' : 'points-lost')
}

export function hideCaption() {
  captionElement.hidden = true
  scoreboardElement.hidden = true
  pointsElement.hidden = true
}

function showBadge(badgeElement, objectId, number) {
  const picture = document.createElement('img')
  picture.src = objectPictureAddress(objectId)
  picture.alt = ''
  badgeElement.replaceChildren(picture, String(number))
}

function restartAnimation(element, animationClass) {
  element.classList.remove(animationClass)
  void element.offsetWidth
  element.classList.add(animationClass)
}
