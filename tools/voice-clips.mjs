// Records the phrases that have no clip with a voice that runs on this Mac,
// local-voice (https://github.com/sadrishehu/local-voice), and adds them to
// the manifest of the language.
//
//   node tools/voice-clips.mjs sq --voice agon --only solar-
//   node tools/voice-clips.mjs sq --list          # only show what has no clip
//
// --voice    the voice; "voice voices -lang sq" lists them
// --only     only the keys that start with this text, such as solar-
// --speed    0.9 speaks a little slower (the Albanian voice only)
// --force    record the phrases that have a clip again
// --list     show the phrases without a clip, and record nothing
//
// A phrase that must be said otherwise than it is written, such as a name from
// another language, gets its spoken text in tools/spoken.<language>.json:
// {"solar-name-hubble": "Teleskopi Habëll!"}. The caption does not change.
//
// Albanian needs "./setup.sh --shqip" in local-voice. Listen to every new clip
// before it goes into the game: see "Recorded voice" in README.md.

import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    voice: { type: 'string' },
    only: { type: 'string', default: '' },
    speed: { type: 'string' },
    force: { type: 'boolean', default: false },
    list: { type: 'boolean', default: false },
  },
})
const [lang] = positionals
const languages = ['sq', 'en', 'de']
if (!languages.includes(lang)) {
  console.error(`Usage: node tools/voice-clips.mjs <${languages.join('|')}> [--voice NAME] [--only PREFIX] [--speed N] [--force] [--list]`)
  process.exit(2)
}

const folder = join(root, 'public', 'audio', lang)
const manifestPath = join(folder, 'manifest.json')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const lines = await voiceLines(lang)
const spokenPath = join(root, 'tools', `spoken.${lang}.json`)
const spoken = existsSync(spokenPath) ? JSON.parse(readFileSync(spokenPath, 'utf8')) : {}
for (const key of Object.keys(spoken)) {
  if (!(key in lines)) {
    console.error(`${spokenPath}: ${key} is not a phrase of the game`)
    process.exit(1)
  }
}
const wanted = Object.entries(lines).filter(
  ([key]) => key.startsWith(values.only) && (values.force || !manifest.clips.includes(key)),
)
if (wanted.length === 0) {
  console.log(`every phrase${values.only ? ` that starts with ${values.only}` : ''} has a clip in ${lang}`)
  process.exit(0)
}
if (values.list) {
  for (const [key, text] of wanted) console.log(`${key}\t${spoken[key] ?? text}`)
  process.exit(0)
}

const work = mkdtempSync(join(tmpdir(), 'voice-clips-'))
try {
  const script = join(work, 'lines.json')
  writeFileSync(script, JSON.stringify(Object.fromEntries(wanted.map(([key, text]) => [key, spoken[key] ?? text])), null, 2))
  const args = ['clips', '-lang', lang, '-o', folder, '-format', 'mp3', '-rate', '44100', '-bitrate', '64k', '-loudness', '-17']
  if (values.voice) args.push('-voice', values.voice)
  if (values.speed) args.push('-speed', values.speed)
  if (values.force) args.push('-force')
  args.push(script)
  const run = spawnSync('voice', args, { stdio: 'inherit' })
  if (run.error?.code === 'ENOENT') {
    console.error('voice is not installed: see https://github.com/sadrishehu/local-voice')
    process.exit(1)
  }
  // The clips that were written count even if the run stopped part way.
  const recorded = wanted.map(([key]) => key).filter((key) => existsSync(join(folder, `${key}.mp3`)))
  manifest.clips = [...new Set([...manifest.clips, ...recorded])].sort()
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(`${manifestPath}: ${manifest.clips.length} clips`)
  process.exit(run.status ?? 1)
} finally {
  rmSync(work, { recursive: true, force: true })
}

// voiceLines loads the game's phrases for a language, as src/kit/audio.js
// gathers them, with the language saved where the game reads it.
async function voiceLines(code) {
  const store = new Map()
  globalThis.localStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  }
  const load = (path) => import(pathToFileURL(join(root, path)).href)
  const { saveSettings } = await load('src/kit/settings.js')
  saveSettings({ language: code })
  const [strings, letters, counts, maze, memory, puzzle, solar] = await Promise.all([
    load('src/strings.js'),
    load('src/words/letterWords.js'),
    load('src/words/countWords.js'),
    load('src/words/mazeWords.js'),
    load('src/words/memoryWords.js'),
    load('src/words/puzzleWords.js'),
    load('src/words/solarWords.js'),
  ])
  return {
    ...strings.voiceLines,
    ...letters.letterVoiceLines,
    ...counts.countVoiceLines,
    ...maze.mazeVoiceLines,
    ...memory.memoryVoiceLines,
    ...puzzle.puzzleVoiceLines,
    ...solar.solarVoiceLines,
  }
}
