// QA only. Real pointer sequences via Chromium's touch emulation, no game hooks.
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { strict as assert } from 'node:assert'
import { layoutFor } from '../src/view/layout.ts'
import { screen } from '../src/view/camera.ts'
import { track } from '../src/view/conveyor.ts'
import { length, belt } from '../src/core/game.ts'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const shots = process.env.SHOTS
if (shots) mkdirSync(shots, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH,
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  })
  const cdp = await p.context().newCDPSession(p)
  const errors = []
  p.on('pageerror', (e) => errors.push(String(e)))
  p.on('request', (req) => {
    if (!/^(file:|data:)/.test(req.url())) errors.push(req.url())
  })
  const begin = Date.UTC(2026, 1, 1)
  await p.clock.install({ time: begin })
  await p.clock.pauseAt(begin + 2000)
  await p.context().setOffline(true)
  p.setDefaultTimeout(5000)
  const state = async () => (await p.locator('canvas').getAttribute('data-state')).split(' ')
  const run = async (ms) => {
    while (ms > 0) {
      const t = Math.min(120, ms)
      await p.clock.fastForward(t)
      ms -= t
    }
  }
  const snap = async (name) => {
    const bytes = await p.screenshot({
      path: shots ? resolve(shots, 'portrait-' + name + '.png') : undefined,
      scale: 'css',
    })
    assert.ok(bytes.length > 18000, 'blank frame ' + name)
  }
  const tap = async (x, y) => {
    await p.touchscreen.tap(x, y)
    await run(35)
  }
  const touch = async (type, x = 245, y = 763) => {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touch' + type,
      touchPoints: type === 'End' || type === 'Cancel' ? [] : [{ x, y, id: 1 }],
    })
    await run(43)
  }
  const resize = async (width, height) => {
    await p.setViewportSize({ width, height })
    const w = width <= height ? width : Math.min(width, (height * 16) / 9)
    const h = width <= height ? height : (w * 9) / 16
    const ratio = Math.min(2, 1920 / Math.max(w, h))
    await run(70)
    await p
      .locator(
        'canvas[width="' + Math.round(w * ratio) + '"][height="' + Math.round(h * ratio) + '"]',
      )
      .waitFor()
    await run(78)
  }
  await p.goto(pathToFileURL(resolve('dist/standalone/Hotpot.html')).href)
  await run(50)
  console.log('Chromium', browser.version(), 'touch, DPR 2')
  await snap('menu')
  await tap(200, 265)
  assert.equal((await state())[0], 'menu')
  await tap(33, 34)
  assert.equal((await state())[5], 'muted')
  await tap(189, 652)
  assert.deepEqual((await state()).slice(17, 19), ['timed', '60'])
  await tap(55, 28)
  assert.equal((await state())[0], 'menu')
  await tap(200, 733)
  assert.equal((await state())[17], 'royale')
  await snap('ready')
  // Independently measured CSS positions from the 390 x 844 screenshot.
  await tap(133, 523)
  await tap(192, 218)
  await tap(64, 640)
  assert.deepEqual((await state()).slice(0, 3), ['ready', '0', '0'])
  await tap(312, 521)
  assert.equal((await state())[2], '50')
  await touch('Start')
  await run(680)
  assert.equal((await state())[3], 'holding')
  await snap('hold')
  await touch('Move', 75, 760)
  assert.equal((await state())[3], 'released')
  await touch('End')
  const score = (await state())[1]
  assert.ok(+score > 0)
  await run(160)
  assert.equal((await state())[1], score)
  await touch('Start')
  await touch('Cancel')
  assert.equal((await state())[3], 'released')
  await touch('Start')
  await run(110)
  const prior = await state()
  await resize(844, 390)
  // Lift the actual finger too, so the next tap is the primary pointer.
  await touch('End')
  const paused = await state()
  assert.equal(paused[0], 'paused')
  assert.equal(paused[3], 'released')
  assert.equal(paused[17], 'royale')
  assert.ok(+paused[1] >= +prior[1])
  await run(1200)
  assert.deepEqual(await state(), paused)
  await resize(390, 844)
  assert.deepEqual(await state(), paused)
  await snap('pause')
  await tap(195, 488)
  assert.equal((await state())[0], 'playing')
  assert.equal((await state())[3], 'released')
  await run(2180)
  assert.equal((await state())[4], 'watch')
  await snap('watch')
  await touch('Start')
  await touch('End')
  assert.equal((await state())[0], 'caught')
  await snap('caught')
  await tap(196, 491)
  assert.equal((await state())[0], 'ready')
  assert.equal((await state())[17], 'royale')
  await tap(49, 27)
  await tap(199, 578)
  assert.equal((await state())[17], 'endless')
  await tap(312, 521)
  await tap(43, 524)
  assert.equal((await state())[16], '3')
  await run(420)
  await snap('full')
  await run(2850)
  assert.equal((await state())[0], 'caught')
  await tap(198, 549)
  assert.equal((await state())[0], 'menu')
  console.log(
    'PASS empty plate / rear belt / touch hold, drag, cancel / rotate, pause / catch, retry / full gas',
  )
  for (const [w, h, top = 0, bottom = 0] of [
    [320, 568],
    [360, 640],
    [412, 915],
    [768, 1024],
    [390, 844, 47, 34],
  ]) {
    if (top)
      await p.addStyleTag({
        content: 'canvas{--safe-top:' + top + 'px;--safe-bottom:' + bottom + 'px}',
      })
    await resize(w, h)
    const l = layoutFor(w, h, top, bottom)
    const s = w / l.width
    const button = async ([x, y, width, height]) => tap((x + width / 2) * s, (y + height / 2) * s)
    const { board, room, areas } = l
    if (top) await snap('safe-menu')
    await tap(w / 2, (board.y + 506 * board.scale) * s)
    assert.equal((await state())[17], 'timed')
    const pos = track((3 * length) / belt.count)
    const { x, y } = screen(pos.x, 3.35, pos.z, l.view)
    await tap((room.x + x * room.scale) * s, (room.y + y * room.scale) * s)
    assert.equal((await state())[2], '50')
    await touch('Start', (areas.vent[0] + 200) * s, (areas.vent[1] + 50) * s)
    await run(360)
    await touch('End')
    assert.equal((await state())[3], 'released')
    assert.ok(+(await state())[1] > 0)
    await snap(top ? 'safe' : String(w))
    await button(areas.pause)
    assert.equal((await state())[0], 'paused')
    await button(areas.menu)
    assert.equal((await state())[0], 'menu')
    console.log('PASS', w, h, 'insets', top, bottom)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
