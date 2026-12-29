import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const tasks = [
  'suite',
  'mobile',
  'fleet',
  'climb',
  'soak',
  'race',
  'expansion',
  'hangar',
  'dispatch',
  'rollover',
  'junction',
]
const args = process.argv.slice(2)
const selection = args.length ? args : tasks
for (const task of selection) assert.ok(tasks.includes(task), 'Available checks ' + tasks.join(', '))
const folder = new URL('../browser-results/', import.meta.url)
await mkdir(folder, { recursive: true })
const launch = process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH }
  : { channel: 'chrome' }
const browser = await chromium.launch({
  ...launch,
  headless: true,
  args: ['--enable-webgl', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
})
try {
  for (const task of selection) {
    console.log('Checking', task)
    const { default: check } = await import('./browser/' + task + '.cjs')
    const mobile = task === 'mobile',
      errors = []
    const page = await browser.newPage({
      viewport: mobile ? { width: 844, height: 390 } : { width: 1366, height: 768 },
      hasTouch: mobile,
    })
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (line) => {
      if (line.type() === 'error') errors.push(line.text().slice(0, 500))
    })
    await page.goto(new URL('../dist/Play.html', import.meta.url).href)
    await page.waitForFunction(() => window.game !== undefined, null, { timeout: 80000 })
    const snapshot = async (name) =>
      page.screenshot({ path: fileURLToPath(new URL(name + '.jpg', folder)), quality: 94 })
    await check(page, snapshot, (ms) => page.waitForTimeout(ms))
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
}
