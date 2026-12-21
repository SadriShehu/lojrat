import { voiceLines } from '../strings.js'
import { languageCode } from './language.js'
import { letterVoiceLines } from '../words/letterWords.js'
import { countVoiceLines } from '../words/countWords.js'
import { mazeVoiceLines } from '../words/mazeWords.js'
import { memoryVoiceLines } from '../words/memoryWords.js'
import { puzzleVoiceLines } from '../words/puzzleWords.js'
import { solarVoiceLines } from '../words/solarWords.js'

const allVoiceLines = {
  ...voiceLines,
  ...letterVoiceLines,
  ...countVoiceLines,
  ...mazeVoiceLines,
  ...memoryVoiceLines,
  ...puzzleVoiceLines,
  ...solarVoiceLines,
}

let audioContext = null
let recordedClipKeys = new Set()
let playingClip = null
let latestSpeech = 0
let musicTracks = {}
let wantedMusicName = null
let musicIsOn = true
let playingMusic = null
let musicIsSoftUntil = 0
const decodedMusic = new Map()
const decodedClips = new Map()
const recordedSoundNames = [
  'cow',
  'dog',
  'cat',
  'sheep',
  'pig',
  'duck',
  'horse',
  'goat',
  'rabbit',
  'mouse',
  'bear',
  'lion',
  'elephant',
  'hen',
  'rooster',
  'chick',
  'toot',
  'chug',
]
const recordedSounds = new Map()
const RECORDED_SOUND_VOLUME = 0.8
const SESSION_THAT_IGNORES_THE_SILENT_SWITCH = 'playback'
const MUSIC_FOLDER = './music/'
const CLIP_FOLDER = `./audio/${languageCode}/`
const MUSIC_SHARE_UNDER_VOICE = 0.35
const MUSIC_FADE_SECONDS = 0.6
const MUSIC_SOFTEN_SECONDS = 0.15
const SPOKEN_PAUSE_SECONDS = 0.6
const SPOKEN_LETTER_SECONDS = 0.08

const note = { c5: 523, e5: 659, g5: 784, c6: 1047 }

const soundRecipes = {
  pop: [
    { type: 'triangle', from: 920, to: 90, duration: 0.14, volume: 0.45 },
    { type: 'square', from: 260, to: 60, duration: 0.09, volume: 0.2, lowpass: 1400 },
    { type: 'sine', from: 1500, to: 2500, duration: 0.16, volume: 0.1, delay: 0.06 },
    { type: 'sine', from: 2000, to: 3100, duration: 0.2, volume: 0.08, delay: 0.14 },
    { type: 'sine', from: 2600, to: 3600, duration: 0.24, volume: 0.06, delay: 0.22 },
  ],
  boing: [{ type: 'sine', from: 230, to: 540, duration: 0.2, volume: 0.25 }],
  nudge: [{ type: 'sine', from: 310, to: 230, duration: 0.16, volume: 0.14 }],
  twinkle: [
    { type: 'sine', from: note.g5, duration: 0.18, volume: 0.2 },
    { type: 'sine', from: note.c6, duration: 0.5, volume: 0.2, delay: 0.09 },
  ],
  rocket: [
    { type: 'sawtooth', from: 45, to: 150, duration: 3.6, volume: 0.3, lowpass: 320, vibratoRate: 23, vibratoDepth: 14 },
    { type: 'square', from: 34, to: 90, duration: 3.6, volume: 0.2, lowpass: 240, vibratoRate: 31, vibratoDepth: 12 },
  ],
  whoosh: [{ type: 'sawtooth', from: 90, to: 260, duration: 0.9, volume: 0.14, lowpass: 500, vibratoRate: 27, vibratoDepth: 20 }],
  chime: [
    { type: 'sine', from: note.c5, duration: 0.22, volume: 0.25 },
    { type: 'sine', from: note.e5, duration: 0.22, volume: 0.25, delay: 0.1 },
    { type: 'sine', from: note.g5, duration: 0.22, volume: 0.25, delay: 0.2 },
    { type: 'sine', from: note.c6, duration: 0.45, volume: 0.25, delay: 0.3 },
  ],
  munch: [
    { type: 'square', from: 180, to: 120, duration: 0.07, volume: 0.18, lowpass: 900 },
    { type: 'square', from: 170, to: 110, duration: 0.07, volume: 0.18, lowpass: 900, delay: 0.13 },
  ],
  toot: [
    { type: 'square', from: 440, duration: 0.3, volume: 0.16, lowpass: 1400 },
    { type: 'square', from: 554, duration: 0.3, volume: 0.12, lowpass: 1400 },
    { type: 'square', from: 440, duration: 0.6, volume: 0.16, lowpass: 1400, delay: 0.38 },
    { type: 'square', from: 554, duration: 0.6, volume: 0.12, lowpass: 1400, delay: 0.38 },
  ],
  chug: [0, 0.22, 0.44, 0.66, 0.88].map((delay) => ({
    type: 'sawtooth',
    from: 90,
    to: 60,
    duration: 0.12,
    volume: 0.16,
    lowpass: 500,
    delay,
  })),
  goat: [
    {
      type: 'sawtooth',
      from: 520,
      to: 460,
      duration: 0.7,
      volume: 0.2,
      lowpass: 1800,
      vibratoRate: 11,
      vibratoDepth: 35,
    },
  ],
  rabbit: [
    { type: 'sine', from: 260, to: 520, duration: 0.14, volume: 0.22 },
    { type: 'sine', from: 260, to: 520, duration: 0.14, volume: 0.22, delay: 0.22 },
  ],
  mouse: [0, 0.16, 0.32].map((delay) => ({
    type: 'sine',
    from: 2100,
    to: 2600,
    duration: 0.08,
    volume: 0.14,
    delay,
  })),
  chick: [0, 0.2, 0.4].map((delay) => ({
    type: 'triangle',
    from: 2400,
    to: 3100,
    duration: 0.09,
    volume: 0.14,
    delay,
  })),
  cow: [{ type: 'sawtooth', from: 150, to: 105, duration: 1.1, volume: 0.3, lowpass: 520 }],
  dog: [
    { type: 'square', from: 430, to: 240, duration: 0.14, volume: 0.22, lowpass: 1300 },
    { type: 'square', from: 430, to: 240, duration: 0.14, volume: 0.22, lowpass: 1300, delay: 0.26 },
  ],
  cat: [
    { type: 'triangle', from: 520, to: 820, duration: 0.25, volume: 0.25 },
    { type: 'triangle', from: 820, to: 430, duration: 0.5, volume: 0.25, delay: 0.24 },
  ],
  sheep: [
    {
      type: 'sawtooth',
      from: 420,
      to: 370,
      duration: 0.85,
      volume: 0.2,
      lowpass: 1500,
      vibratoRate: 9,
      vibratoDepth: 28,
    },
  ],
  pig: [0, 0.2, 0.4].map((delay) => ({
    type: 'sawtooth',
    from: 115,
    to: 80,
    duration: 0.13,
    volume: 0.28,
    lowpass: 700,
    delay,
  })),
  duck: [0, 0.22].map((delay) => ({
    type: 'square',
    from: 620,
    to: 440,
    duration: 0.13,
    volume: 0.16,
    lowpass: 1900,
    delay,
  })),
}

export function unlockAudio() {
  const AudioContextClass = window.AudioContext ?? window.webkitAudioContext
  if (!AudioContextClass) return
  if (!audioContext) {
    if (navigator.audioSession) navigator.audioSession.type = SESSION_THAT_IGNORES_THE_SILENT_SWITCH
    audioContext = new AudioContextClass()
    recordedSoundNames.forEach(loadRecordedSound)
    startWantedMusic()
  }
  resumeAudio()
}

export function resumeAudio() {
  if (audioContext && audioContext.state !== 'running') audioContext.resume()
}

export function pauseAudio() {
  if (audioContext?.state === 'running') audioContext.suspend()
}

export async function loadMusicList() {
  try {
    const response = await fetch(`${MUSIC_FOLDER}manifest.json`)
    musicTracks = await response.json()
  } catch {
    musicTracks = {}
  }
  startWantedMusic()
}

export function playMusic(name) {
  wantedMusicName = name
  startWantedMusic()
}

export function stopMusic() {
  wantedMusicName = null
  fadeOutMusic()
}

export function setMusicOn(isOn) {
  musicIsOn = isOn
  if (isOn) startWantedMusic()
  else fadeOutMusic()
}

async function startWantedMusic() {
  const name = wantedMusicName
  const track = musicTracks[name]
  if (!audioContext || !musicIsOn || !track || playingMusic?.name === name) return
  if (!decodedMusic.has(name)) decodedMusic.set(name, loadMusic(name, track))
  const music = await decodedMusic.get(name)
  if (!music || !musicIsOn || wantedMusicName !== name || playingMusic?.name === name) return
  fadeOutMusic()
  const source = audioContext.createBufferSource()
  const gain = audioContext.createGain()
  source.buffer = music
  source.loop = true
  source.loopStart = track.loopStart
  source.loopEnd = track.loopStart + track.loopSeconds
  gain.gain.value = 0
  aimMusicLevel(gain, track.volume, MUSIC_FADE_SECONDS / 4)
  source.connect(gain).connect(audioContext.destination)
  source.start(0, track.loopStart)
  playingMusic = { name, source, gain, volume: track.volume }
}

async function loadMusic(name, track) {
  try {
    const response = await fetch(`${MUSIC_FOLDER}${track.file}`)
    return await audioContext.decodeAudioData(await response.arrayBuffer())
  } catch {
    decodedMusic.delete(name)
    return null
  }
}

function fadeOutMusic() {
  if (!playingMusic) return
  const { source, gain } = playingMusic
  const now = audioContext.currentTime
  gain.gain.cancelScheduledValues(now)
  gain.gain.setTargetAtTime(0, now, MUSIC_FADE_SECONDS / 4)
  source.stop(now + MUSIC_FADE_SECONDS)
  playingMusic = null
}

function softenMusicFor(seconds) {
  const now = audioContext.currentTime
  musicIsSoftUntil = Math.max(musicIsSoftUntil, now + seconds)
  if (!playingMusic) return
  playingMusic.gain.gain.cancelScheduledValues(now)
  aimMusicLevel(playingMusic.gain, playingMusic.volume, MUSIC_SOFTEN_SECONDS)
}

function aimMusicLevel(gain, volume, easeSeconds) {
  const now = audioContext.currentTime
  const isSoft = musicIsSoftUntil > now
  gain.gain.setTargetAtTime(isSoft ? volume * MUSIC_SHARE_UNDER_VOICE : volume, now, easeSeconds)
  if (isSoft) gain.gain.setTargetAtTime(volume, musicIsSoftUntil, MUSIC_SOFTEN_SECONDS * 2)
}

export async function loadRecordedClipList() {
  window.speechSynthesis?.getVoices()
  try {
    const response = await fetch(`${CLIP_FOLDER}manifest.json`)
    const manifest = await response.json()
    recordedClipKeys = new Set(manifest.clips)
  } catch {
    recordedClipKeys = new Set()
  }
}

export function playSound(name) {
  if (!audioContext) return
  if (recordedSounds.has(name)) playRecordedSound(recordedSounds.get(name))
  else soundRecipes[name]?.forEach(playTone)
}

async function loadRecordedSound(name) {
  try {
    const response = await fetch(`./sounds/${name}.mp3`)
    recordedSounds.set(name, await audioContext.decodeAudioData(await response.arrayBuffer()))
  } catch {
    recordedSounds.delete(name)
  }
}

function playRecordedSound(recording) {
  const source = audioContext.createBufferSource()
  const gain = audioContext.createGain()
  source.buffer = recording
  gain.gain.value = RECORDED_SOUND_VOLUME
  source.connect(gain).connect(audioContext.destination)
  source.start()
  softenMusicFor(recording.duration)
}

export function say(voiceKey) {
  latestSpeech += 1
  if (recordedClipKeys.has(voiceKey)) {
    playRecordedClip(voiceKey, latestSpeech)
    return
  }
  silenceVoice()
  speakWithBrowserVoice(allVoiceLines[voiceKey])
}

function playTone({
  type,
  from,
  to = from,
  duration,
  volume,
  delay = 0,
  lowpass = 0,
  vibratoRate = 0,
  vibratoDepth = 0,
}) {
  const startTime = audioContext.currentTime + delay
  const endTime = startTime + duration
  const oscillator = audioContext.createOscillator()
  const gain = audioContext.createGain()

  oscillator.type = type
  oscillator.frequency.setValueAtTime(from, startTime)
  oscillator.frequency.exponentialRampToValueAtTime(to, endTime)

  gain.gain.setValueAtTime(0.0001, startTime)
  gain.gain.exponentialRampToValueAtTime(volume, startTime + Math.min(0.03, duration / 4))
  gain.gain.exponentialRampToValueAtTime(0.0001, endTime)

  if (vibratoRate > 0) {
    const vibrato = audioContext.createOscillator()
    const vibratoGain = audioContext.createGain()
    vibrato.frequency.value = vibratoRate
    vibratoGain.gain.value = vibratoDepth
    vibrato.connect(vibratoGain).connect(oscillator.frequency)
    vibrato.start(startTime)
    vibrato.stop(endTime + 0.05)
  }

  let output = oscillator
  if (lowpass > 0) {
    const filter = audioContext.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = lowpass
    output = oscillator.connect(filter)
  }
  output.connect(gain).connect(audioContext.destination)

  oscillator.start(startTime)
  oscillator.stop(endTime + 0.05)
}

async function playRecordedClip(voiceKey, speech) {
  if (!audioContext) return
  if (!decodedClips.has(voiceKey)) decodedClips.set(voiceKey, loadClip(voiceKey))
  const clip = await decodedClips.get(voiceKey)
  if (speech !== latestSpeech) return
  silenceVoice()
  if (!clip) {
    speakWithBrowserVoice(allVoiceLines[voiceKey])
    return
  }
  playingClip = audioContext.createBufferSource()
  playingClip.buffer = clip
  playingClip.connect(audioContext.destination)
  playingClip.start()
  softenMusicFor(clip.duration)
}

async function loadClip(voiceKey) {
  try {
    const response = await fetch(`${CLIP_FOLDER}${voiceKey}.mp3`)
    return await audioContext.decodeAudioData(await response.arrayBuffer())
  } catch {
    decodedClips.delete(voiceKey)
    return null
  }
}

export function stopSpeech() {
  latestSpeech += 1
  musicIsSoftUntil = 0
  silenceVoice()
}

function silenceVoice() {
  playingClip?.stop()
  playingClip = null
  window.speechSynthesis?.cancel()
}

function speakWithBrowserVoice(text) {
  if (!('speechSynthesis' in window)) return
  const languageVoice = window.speechSynthesis
    .getVoices()
    .find((voice) => voice.lang.toLowerCase().startsWith(languageCode))
  if (!languageVoice) return
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.voice = languageVoice
  utterance.lang = languageVoice.lang
  utterance.rate = 0.85
  if (audioContext) softenMusicFor(SPOKEN_PAUSE_SECONDS + text.length * SPOKEN_LETTER_SECONDS)
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
}
