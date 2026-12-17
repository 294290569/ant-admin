import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

export const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

function firstExisting(candidates) {
  return candidates.find((candidate) => candidate && existsSync(candidate))
}

export function resolveChromium() {
  const home = homedir()
  return firstExisting([
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    chromium.executablePath(),
    join(
      home,
      'Library/Caches/ms-playwright/chromium-1148/chrome-mac/Chromium.app/Contents/MacOS/Chromium',
    ),
    join(home, 'Library/Caches/ms-playwright/chromium-1148/chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ])
}

export async function launchBrowser() {
  const executablePath = resolveChromium()
  if (!executablePath) {
    throw new Error(
      '未找到 Chromium。请先执行 `yarn playwright install chromium`，或通过 PLAYWRIGHT_CHROMIUM_EXECUTABLE 指定浏览器路径。',
    )
  }
  return chromium.launch({ executablePath, headless: true })
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitForServer(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs
  let lastError
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url)
      if (response.ok) return
      lastError = new Error(`HTTP ${response.status}`)
    } catch (error) {
      lastError = error
    }
    await sleep(350)
  }
  throw new Error(`预览服务器启动超时：${url}（${lastError?.message || 'unknown'}）`)
}

export async function startPreview(port = Number(process.env.SMOKE_PORT || 4317)) {
  const distIndex = join(ROOT, 'dist/index.html')
  if (!existsSync(distIndex)) {
    throw new Error('未找到 dist/index.html，请先执行 `yarn build`。')
  }
  const viteBin = join(ROOT, 'node_modules/vite/bin/vite.js')
  const child = spawn(
    process.execPath,
    [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] },
  )
  let output = ''
  child.stdout.on('data', (chunk) => {
    output += chunk.toString()
  })
  child.stderr.on('data', (chunk) => {
    output += chunk.toString()
  })
  const url = `http://127.0.0.1:${port}`
  try {
    await waitForServer(`${url}/login`)
  } catch (error) {
    child.kill('SIGTERM')
    throw new Error(`${error.message}\n${output}`)
  }
  return {
    url,
    process: child,
    stop: async () => {
      child.kill('SIGTERM')
      await sleep(250)
      if (!child.killed) child.kill('SIGKILL')
    },
  }
}
