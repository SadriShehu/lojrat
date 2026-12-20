import { onCaptionTap } from './caption.js'
import { showGuide } from './mascot.js'

const REPEAT_AFTER_SECONDS = 15
const HINT_AFTER_SECONDS = 30
const HINT_EVERY_SECONDS = 10
const MISSES_BEFORE_HINT = 2
const GUIDE_SECONDS = 1.8

export function createHelper(stage) {
  let question = null

  function giveHint({ afterMiss = false } = {}) {
    showGuide(stage, 'point', GUIDE_SECONDS)
    question.showHint({ afterMiss })
  }

  function startWaiting() {
    question.waited = 0
    question.wasRepeated = false
    question.nextHint = HINT_AFTER_SECONDS
  }

  stage.onFrame((deltaSeconds) => {
    if (!question) return
    question.waited += deltaSeconds
    if (!question.wasRepeated && question.waited >= REPEAT_AFTER_SECONDS) {
      question.wasRepeated = true
      question.repeat()
    }
    if (question.waited < question.nextHint) return
    question.nextHint = question.waited + HINT_EVERY_SECONDS
    giveHint()
  })
  stage.onDispose(() => onCaptionTap(null))

  return {
    ask({ repeat, showHint = () => {} }) {
      question = { repeat, showHint, misses: 0 }
      startWaiting()
      onCaptionTap(() => {
        startWaiting()
        repeat()
      })
    },
    hit() {
      if (!question) return
      question.misses = 0
      startWaiting()
    },
    miss() {
      if (!question) return
      question.misses += 1
      startWaiting()
      if (question.misses >= MISSES_BEFORE_HINT) giveHint({ afterMiss: true })
    },
    done() {
      question = null
      onCaptionTap(null)
    },
  }
}
