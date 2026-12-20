import { playSound, say } from './audio.js'
import { celebrateLevel } from './bursts.js'
import { flashPointGain, showCaption, showLevelBadge, showPoints } from './caption.js'
import { showGuide } from './mascot.js'
import { objectPictureAddress } from './objects.js'
import { growScenery } from './props.js'
import { burstStars } from './stars.js'
import { levelWord } from '../strings.js'

const LEVEL_CHEER_SECONDS = 3.2

function levelAfter(points, highestLevel, pointsPerLevel) {
  let level = 1
  let pointsLeft = points
  while (level < highestLevel) {
    pointsLeft -= Array.isArray(pointsPerLevel) ? pointsPerLevel[level - 1] : pointsPerLevel
    if (pointsLeft < 0) break
    level += 1
  }
  return level
}

export function createProgress({ highestLevel, pointsPerLevel }) {
  let points = 0
  let earnedLevel = 1
  let announcedLevel = 1

  showLevelBadge(announcedLevel)
  showPoints(points)

  function reward() {
    points += 1
    earnedLevel = Math.max(earnedLevel, levelAfter(points, highestLevel, pointsPerLevel))
    showPoints(points)
    flashPointGain(1)
  }

  function takeLevelUp() {
    if (earnedLevel === announcedLevel) return null
    announcedLevel = earnedLevel
    showLevelBadge(announcedLevel)
    return announcedLevel
  }

  return {
    reward,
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
  celebrateLevel(stage, starsPosition, levelNumber)
  showGuide(stage, 'cheer', LEVEL_CHEER_SECONDS)
  await stage.wait(LEVEL_CHEER_SECONDS)
  await growScenery(stage, levelNumber)
}
