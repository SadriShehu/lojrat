const STORAGE_KEY = 'daba-daba-settings'
const firstSettings = { musicIsOn: true }

export function readSettings() {
  try {
    return { ...firstSettings, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) }
  } catch {
    return { ...firstSettings }
  }
}

export function saveSettings(changes) {
  const settings = { ...readSettings(), ...changes }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    return settings
  }
  return settings
}
