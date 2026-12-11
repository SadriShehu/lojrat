import { playSound, say } from './audio.js'
import { flashPointChange, showCaption, showLevelBadge, showPoints } from './caption.js'
import { objectPictureAddress } from './objects.js'
import { burstStars } from './stars.js'
import { levelWord } from '../strings.js'

const LEVEL_CHEER_SECONDS = 3.2

export function createProgress({ highestLevel, pointsPerLevel }) {
  let points = 0
  let earnedLevel = 1
  let announcedLevel = 1

  showLevelBadge(announcedLevel)
  showPoints(points)

  function reward() {
    points += 1
    earnedLevel = Math.max(earnedLevel, Math.min(highestLevel, 1 + Math.floor(points / pointsPerLevel)))
    showPoints(points)
    flashPointChange(1)
  }

  function penalize() {
    if (points === 0) return
    points -= 1
    showPoints(points)
    flashPointChange(-1)
  }

  function takeLevelUp() {
    if (earnedLevel === announcedLevel) return null
    announcedLevel = earnedLevel
    showLevelBadge(announcedLevel)
    return announcedLevel
  }

  return {
    reward,
    penalize,
    takeLevelUp,
    get level() {
      return announcedLevel
    },
    get points() {
      return points
    },
  }
}

export async function announceLevel(stage, levelNumber, starsPosition) {
  playSound('chime')
  say(`level-${levelNumber}`)
  showCaption({ picture: objectPictureAddress('trophy'), text: `${levelWord} ${levelNumber}!` })
  burstStars(stage, starsPosition, 20)
  await stage.wait(LEVEL_CHEER_SECONDS)
}
