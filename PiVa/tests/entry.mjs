// Run after npm run build. A working development server can hide a broken file:// entry.
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
import { createServer, preview } from 'vite'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH,
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
async function verify(url, kind) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  try {
    page.setDefaultTimeout(10000)
    const errors = [],
      scripts = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.location().url + ' ' + msg.text())
    })
    page.on('pageerror', (err) => errors.push(String(err)))
    page.on('requestfailed', (req) => errors.push(req.url() + ' ' + req.failure()?.errorText))
    page.on('request', (req) => {
      if (req.resourceType() === 'script') scripts.push(req.url().split('?')[0])
      if (!/^(file:|data:|http:\/\/127\.0\.0\.1:)/.test(req.url())) errors.push(req.url())
    })
    if (url.startsWith('file:')) await page.context().setOffline(true)
    await page.goto(url)
    assert.deepEqual(errors, [])
    await page.locator('canvas[data-state^="menu "]').waitFor()
    assert.equal(await page.locator('#notice').isVisible(), false)
    if (kind === 'dev') {
      assert.ok(scripts.some((s) => s.endsWith('/src/entry/main.ts')))
      assert.ok(!scripts.some((s) => s.endsWith('/game.js')))
    } else {
      assert.deepEqual(
        scripts,
        kind === 'single'
          ? []
          : [new URL(kind === 'root' ? './dist/web/game.js' : './game.js', url).href],
      )
    }
    await page.mouse.click(911, 280)
    await page.locator('canvas[data-state^="ready "]').waitFor()
    await page.mouse.click(773, 620)
    await page.locator('canvas[data-state^="playing "]').waitFor()
    assert.deepEqual(errors, [])
    console.log('PASS', browser.version(), kind, url)
  } finally {
    await page.close()
  }
}
try {
  for (const [file, kind] of [
    ['index.html', 'root'],
    ['dist/web/index.html', 'web'],
    ['dist/standalone/Hotpot.html', 'single'],
  ]) {
    await verify(pathToFileURL(resolve(file)).href, kind)
  }
  const options = { host: '127.0.0.1', port: 0, open: false }
  const dev = await createServer({ server: options })
  try {
    await dev.listen()
    await verify(dev.resolvedUrls.local[0], 'dev')
  } finally {
    await dev.close()
  }
  const web = await preview({ preview: options })
  try {
    await verify(web.resolvedUrls.local[0], 'preview')
  } finally {
    await web.close()
  }
} finally {
  await browser.close()
}
