import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PORT = Number(process.env.SHOTS_PORT ?? 9377)
const PROFILE = path.join(os.tmpdir(), `daba-daba-chrome-${PORT}`)
const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${PROFILE}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--mute-audio',
    '--hide-scrollbars',
    '--allow-file-access-from-files',
    '--disable-background-timer-throttling',
    'about:blank',
  ],
  { stdio: 'ignore' },
)

const sleep = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000))

async function pageSocketAddress() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
      const page = targets.find((target) => target.type === 'page')
      if (page) return page.webSocketDebuggerUrl
    } catch {
      await sleep(0.25)
    }
    await sleep(0.25)
  }
  throw new Error('Chrome did not start')
}

const socket = new WebSocket(await pageSocketAddress())
await new Promise((resolve) => socket.addEventListener('open', resolve))
const waiting = new Map()
let lastId = 0
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data)
  if (!waiting.has(message.id)) return
  const { resolve, reject } = waiting.get(message.id)
  waiting.delete(message.id)
  if (message.error) reject(new Error(message.error.message))
  else resolve(message.result)
})

function send(method, params = {}) {
  const id = ++lastId
  socket.send(JSON.stringify({ id, method, params }))
  return new Promise((resolve, reject) => waiting.set(id, { resolve, reject }))
}

async function evaluate(expression) {
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
  return result.value
}

async function until(expression, seconds = 30) {
  for (let waited = 0; waited < seconds; waited += 0.25) {
    if (await evaluate(expression).catch(() => false)) return
    await sleep(0.25)
  }
  throw new Error(`never true: ${expression}`)
}

await send('Page.enable')
await send('Runtime.enable')
let failures = 0
for (const job of jobs) {
  try {
    await send('Emulation.setDeviceMetricsOverride', { width: job.width, height: job.height, deviceScaleFactor: job.scale, mobile: false })
    const storage = Object.entries(job.storage ?? {})
      .map(([key, value]) => `localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify(value))})`)
      .join(';')
    const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: storage })
    await send('Page.navigate', { url: job.url })
    await until('document.readyState === "complete"')
    for (const step of job.steps ?? []) {
      if (step.wait) await sleep(step.wait)
      if (step.run) await evaluate(step.run)
      if (step.until) await until(step.until)
    }
    const { data } = await send('Page.captureScreenshot', { format: 'png' })
    fs.mkdirSync(path.dirname(job.file), { recursive: true })
    fs.writeFileSync(job.file, Buffer.from(data, 'base64'))
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier })
    console.log('saved', job.file)
  } catch (problem) {
    failures++
    console.log('FAILED', job.file, problem.message)
  }
}
socket.close()
chrome.kill()
process.exit(failures > 0 ? 1 : 0)
