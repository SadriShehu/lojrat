const captionElement = document.getElementById('caption')
const iconElement = document.getElementById('caption-icon')
const textElement = document.getElementById('caption-text')
const scoreboardElement = document.getElementById('scoreboard')
const levelElement = document.getElementById('level-badge')
const pointsElement = document.getElementById('points-badge')
const pointsChangeElement = document.getElementById('points-change')

export function showCaption({ text, icon = '', iconColor = '' }) {
  iconElement.textContent = icon
  iconElement.style.color = iconColor
  textElement.textContent = text
  captionElement.hidden = false
  restartAnimation(captionElement, 'caption-pop')
}

export function showLevelBadge(levelNumber) {
  levelElement.textContent = `🏆 ${levelNumber}`
  scoreboardElement.hidden = false
}

export function showPoints(points) {
  pointsElement.textContent = `⭐ ${points}`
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

function restartAnimation(element, animationClass) {
  element.classList.remove(animationClass)
  void element.offsetWidth
  element.classList.add(animationClass)
}
