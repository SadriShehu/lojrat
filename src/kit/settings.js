const STORAGE_KEY = 'daba-daba-settings'
const firstSettings = { musicIsOn: true }
let unsavedSettings = {}

export function readSettings() {
  return { ...firstSettings, ...storedSettings(), ...unsavedSettings }
}

export function saveSettings(changes) {
  const settings = { ...readSettings(), ...changes }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    unsavedSettings = {}
  } catch {
    unsavedSettings = settings
  }
  return settings
}

function storedSettings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY))
  } catch {
    return null
  }
}
