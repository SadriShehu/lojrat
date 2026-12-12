import { digitWords, parentWords } from '../strings.js'
import { languageCode } from './language.js'
import { buildLanguageKey, languageChoices, saveLanguageCode } from './languageChoice.js'
import { readSettings, saveSettings } from './settings.js'

const GATE_DIGIT_COUNT = 3
const MUSIC_NOTE_PICTURE = './ui/musicNote.webp'
const corner = document.getElementById('parent-corner')
let wantedDigits = []
let typedDigits = []
let handlers = { onMusicChange: () => {}, onForget: () => {} }

export function setUpParentCorner({ button, onMusicChange, onForget }) {
  handlers = { onMusicChange, onForget }
  button.addEventListener('click', showGate)
}

function element(tagName, { className = '', text = '', label = '' } = {}, children = []) {
  const created = document.createElement(tagName)
  if (className !== '') created.className = className
  if (text !== '') created.textContent = text
  if (label !== '') created.setAttribute('aria-label', label)
  created.append(...children)
  return created
}

function button(text, className, onPress) {
  const created = element('button', { className, text })
  created.type = 'button'
  created.addEventListener('click', onPress)
  return created
}

function show(sheet) {
  corner.replaceChildren(sheet)
  corner.hidden = false
}

function closeCorner() {
  corner.hidden = true
  corner.replaceChildren()
}

function showGate() {
  wantedDigits = Array.from({ length: GATE_DIGIT_COUNT }, () => Math.floor(Math.random() * digitWords.length))
  typedDigits = []
  const task = element('p', { className: 'gate-task', text: wantedDigits.map((digit) => digitWords[digit]).join(', ') })
  const typed = element('p', { className: 'gate-typed', text: typedMarks() })
  const pad = element(
    'div',
    { className: 'gate-pad' },
    digitWords.map((word, digit) => button(String(digit), 'gate-key', () => typeDigit(digit, typed))),
  )
  show(
    element('section', { className: 'sheet', label: parentWords.gateTitle }, [
      element('h2', { text: parentWords.gateTitle }),
      element('p', { text: parentWords.gateTask }),
      task,
      typed,
      pad,
      button(parentWords.close, 'sheet-button quiet-button', closeCorner),
    ]),
  )
}

function typedMarks() {
  return Array.from({ length: GATE_DIGIT_COUNT }, (_, index) => (index < typedDigits.length ? '●' : '○')).join(' ')
}

function typeDigit(digit, typed) {
  typedDigits.push(digit)
  typed.textContent = typedMarks()
  if (typedDigits.length < GATE_DIGIT_COUNT) return
  const isRight = typedDigits.every((typedDigit, index) => typedDigit === wantedDigits[index])
  if (isRight) showSettings()
  else showGate()
}

function showSettings() {
  const musicSwitch = element('button', { className: 'switch', label: parentWords.music })
  musicSwitch.type = 'button'
  musicSwitch.setAttribute('role', 'switch')
  musicSwitch.setAttribute('aria-checked', String(readSettings().musicIsOn))
  musicSwitch.addEventListener('click', () => {
    const { musicIsOn } = saveSettings({ musicIsOn: !readSettings().musicIsOn })
    musicSwitch.setAttribute('aria-checked', String(musicIsOn))
    handlers.onMusicChange(musicIsOn)
  })
  const notePicture = element('img')
  notePicture.src = MUSIC_NOTE_PICTURE
  notePicture.alt = ''
  show(
    element('section', { className: 'sheet', label: parentWords.settingsTitle }, [
      element('h2', { text: parentWords.settingsTitle }),
      element('div', { className: 'setting-row' }, [notePicture, element('span', { text: parentWords.music }), musicSwitch]),
      element('div', { className: 'setting-row' }, [element('span', { text: parentWords.language }), ...languageKeys()]),
      button(parentWords.about, 'sheet-button', () => showPage(parentWords.about, parentWords.aboutText)),
      button(parentWords.privacy, 'sheet-button', () => showPage(parentWords.privacy, parentWords.privacyText)),
      button(parentWords.forget, 'sheet-button', showForgetQuestion),
      element('p', { className: 'sheet-note', text: `${parentWords.version} ${APP_VERSION}` }),
      button(parentWords.close, 'sheet-button quiet-button', closeCorner),
    ]),
  )
}

function languageKeys() {
  return languageChoices.map((language) => {
    const isChosen = language.code === languageCode
    const className = isChosen ? 'language-key flag-key chosen-language' : 'language-key flag-key'
    const key = buildLanguageKey(language, className, changeLanguage)
    key.setAttribute('aria-pressed', String(isChosen))
    return key
  })
}

function changeLanguage(code) {
  if (code === languageCode) return
  saveLanguageCode(code)
  window.location.reload()
}

function showPage(title, paragraphs) {
  show(
    element('section', { className: 'sheet', label: title }, [
      element('h2', { text: title }),
      element(
        'div',
        { className: 'sheet-text' },
        paragraphs.map((paragraph) => element('p', { text: paragraph })),
      ),
      button(parentWords.back, 'sheet-button quiet-button', showSettings),
    ]),
  )
}

function showForgetQuestion() {
  show(
    element('section', { className: 'sheet', label: parentWords.forget }, [
      element('h2', { text: parentWords.forget }),
      element('p', { text: parentWords.forgetQuestion }),
      button(parentWords.forgetYes, 'sheet-button', forgetProgress),
      button(parentWords.forgetNo, 'sheet-button quiet-button', showSettings),
    ]),
  )
}

function forgetProgress() {
  closeCorner()
  handlers.onForget()
}
