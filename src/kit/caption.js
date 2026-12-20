import { objectPictureAddress } from './objects.js'

const captionElement = document.getElementById('caption')
const pictureElement = document.getElementById('caption-picture')
const iconElement = document.getElementById('caption-icon')
const textElement = document.getElementById('caption-text')
const scoreboardElement = document.getElementById('scoreboard')
const levelElement = document.getElementById('level-badge')
const pointsElement = document.getElementById('points-badge')
const pointsChangeElement = document.getElementById('points-change')
const stickerElement = document.getElementById('new-sticker')
const FLYING_STAR = { count: 5, milliseconds: 750, gapMilliseconds: 70, lift: 110 }
let captionTapHandler = null
let lastTouchPlace = { x: window.innerWidth / 2, y: window.innerHeight / 2 }

document.addEventListener(
  'pointerdown',
  (event) => {
    lastTouchPlace = { x: event.clientX, y: event.clientY }
  },
  true,
)

captionElement.addEventListener('pointerdown', () => captionTapHandler?.())

export function onCaptionTap(handler) {
  captionTapHandler = handler
  captionElement.classList.toggle('caption-speaks', handler !== null)
}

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

export function flashPointGain(gain) {
  pointsChangeElement.textContent = `+${gain}`
  restartAnimation(pointsChangeElement, 'points-gained')
  sendStarsToBadge()
}

function sendStarsToBadge() {
  const badge = pointsElement.getBoundingClientRect()
  const start = lastTouchPlace
  const goal = { x: badge.left + badge.width / 2, y: badge.top + badge.height / 2 }
  const bend = { x: (start.x + goal.x) / 2, y: Math.min(start.y, goal.y) - FLYING_STAR.lift }
  const placed = ({ x, y }, size) => `translate(${x}px, ${y}px) scale(${size})`
  for (let index = 0; index < FLYING_STAR.count; index++) {
    const star = document.createElement('img')
    const size = 1 - index * 0.14
    star.src = objectPictureAddress('star')
    star.alt = ''
    star.className = 'flying-star'
    document.body.append(star)
    star
      .animate(
        [
          { transform: placed(start, 0.3 * size), opacity: 0 },
          { transform: placed(start, 1.2 * size), opacity: 1, offset: 0.14 },
          { transform: placed(bend, size), opacity: 1, offset: 0.58 },
          { transform: placed(goal, 0.5 * size), opacity: 1 },
        ],
        {
          duration: FLYING_STAR.milliseconds,
          delay: index * FLYING_STAR.gapMilliseconds,
          easing: 'ease-in-out',
          fill: 'both',
        },
      )
      .finished.then(() => {
        star.remove()
        if (index === 0) restartAnimation(pointsElement, 'badge-bump')
      })
  }
}

export function showNewSticker(pictureAddress) {
  const picture = document.createElement('img')
  picture.src = pictureAddress
  picture.alt = ''
  stickerElement.replaceChildren(picture)
  stickerElement.hidden = false
  restartAnimation(stickerElement, 'sticker-earned')
}

export function hideCaption() {
  stickerElement.hidden = true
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
