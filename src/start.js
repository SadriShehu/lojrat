import './styles.css'
import { askLanguage, savedLanguageCode } from './kit/languageChoice.js'

const welcome = document.getElementById('welcome')
const title = welcome.querySelector('img')

showTitleThenStart()

async function showTitleThenStart() {
  await title.decode().catch(() => {})
  await nextFrame()
  await nextFrame()
  if (!savedLanguageCode()) await askLanguage(welcome)
  import('./main.js')
}

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(resolve))
}
