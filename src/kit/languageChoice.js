import { readSettings, saveSettings } from './settings.js'

const CHOICE_TITLE = 'Language · Sprache · Gjuha'
const FLAG_FOLDER = './ui/flags/'

export const languageChoices = [
  { code: 'en', name: 'English' },
  { code: 'de', name: 'Deutsch' },
  { code: 'sq', name: 'Shqip' },
]

export function savedLanguageCode() {
  const { language } = readSettings()
  return languageChoices.some((choice) => choice.code === language) ? language : null
}

export function saveLanguageCode(languageCode) {
  saveSettings({ language: languageCode })
}

export function buildLanguageKey({ code, name }, className, onChoose) {
  const key = document.createElement('button')
  const flag = document.createElement('img')
  key.type = 'button'
  key.className = className
  key.lang = code
  flag.src = `${FLAG_FOLDER}${code}.svg`
  flag.alt = ''
  key.append(flag, name)
  key.addEventListener('click', () => onChoose(code))
  return key
}

export function askLanguage(place) {
  return new Promise((resolve) => {
    const choice = document.createElement('div')
    const title = document.createElement('p')
    choice.id = 'language-choice'
    title.textContent = CHOICE_TITLE
    choice.append(title)
    for (const language of languageChoices) {
      choice.append(buildLanguageKey(language, 'sheet-button flag-key', chooseLanguage))
    }
    place.append(choice)

    function chooseLanguage(languageCode) {
      saveLanguageCode(languageCode)
      choice.remove()
      resolve(languageCode)
    }
  })
}
