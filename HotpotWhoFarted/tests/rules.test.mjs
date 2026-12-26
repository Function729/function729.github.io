import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, STEP, arc, belt, length, straight, turnTime, check, meal } from '../src/core/game.ts'
import * as T from 'three'
import { screen, camera } from '../src/view/camera.ts'
import { seatX, backgroundSeats } from '../src/view/seats.ts'
import { glance, turnAngle } from '../src/view/actors.ts'
import {
  backLength,
  backTrack,
  backConveyor,
  track,
  conveyor,
  emptySlots,
} from '../src/view/conveyor.ts'
import { dishAt, inside, areas } from '../src/view/hud.ts'
const advance = (game, seconds) => {
  for (let n = 0; n < Math.round(seconds / STEP); n++) game.tick()
}
test('等候时传送带转动，气量为零不能放，第一口可以是红薯', () => {
  const g = new Game()
  advance(g, 0.5)
  assert.equal(g.phase, 'ready')
  assert.ok(g.plates[0].distance > 0)
  assert.equal(g.press(), false)
  assert.equal(g.take(2), false)
  assert.equal(g.take(0), true)
  assert.equal(g.gas, 50)
  assert.equal(g.take(0), false)
  assert.equal(g.gas, 50)
  g.press()
  advance(g, 1)
  g.release()
  assert.equal(g.score, 10)
  const risk = g.risk
  advance(g, 0.5)
  assert.ok(g.risk < risk && g.risk > 0)
  assert.equal(g.score, 10)
})
test('辣牛肉先失控，红薯持续按则先被抓，结算锁定', () => {
  for (const [id, reason] of [
    [1, 'oops'],
    [0, 'caught'],
  ]) {
    const g = new Game()
    g.take(id)
    g.press()
    advance(g, 5)
    assert.equal(g.phase, reason)
    assert.equal(g.holding, false)
    const points = g.points
    advance(g, 10)
    assert.equal(g.points, points)
    assert.equal(g.take(3), false)
    assert.equal(g.press(), false)
    assert.equal(g.cues.filter((c) => c === reason).length, 1)
  }
})
test('最后一刻放手可以躲过，盯桌时再按会被当场抓获', () => {
  const g = new Game()
  g.take(0)
  g.press()
  advance(g, Math.floor((g.stopAt + turnTime) / STEP) * STEP)
  assert.equal(g.turning, true)
  g.release()
  advance(g, STEP)
  assert.equal(g.phase, 'playing')
  assert.equal(g.looking, true)
  const s = g.score
  g.press()
  assert.equal(g.phase, 'caught')
  assert.equal(g.score, s)
})
test('酸梅汤加快恢复，短暂松手不会清零', () => {
  const run = (drink) => {
    const g = new Game()
    g.take(1)
    g.press()
    advance(g, 1.8)
    g.release()
    if (drink) g.take(2)
    advance(g, 0.5)
    return g.risk
  }
  assert.ok(run(true) > 0 && run(true) < run(false))
})
test('暂停不偷跑，回来时放屁必须重新按', () => {
  const g = new Game()
  g.pause()
  g.resume()
  assert.equal(g.phase, 'ready')
  g.take(0)
  g.press()
  advance(g, 1.5)
  g.pause()
  const frozen = JSON.stringify(g)
  advance(g, 30)
  assert.equal(JSON.stringify(g), frozen)
  g.resume()
  advance(g, 0.5)
  assert.equal(g.score, 15)
  assert.equal(g.holding, false)
})
test('空盘转过弯道才补新菜。去程、弯道和回程相接', () => {
  const g = new Game()
  g.take(0)
  advance(g, (length - 1) / belt.speed)
  assert.equal(g.plates[0].taken, true)
  advance(g, 2)
  assert.equal(g.plates[0].taken, false)
  for (const d of [straight, straight + arc]) {
    const a = track(d - 0.001),
      b = track(d + 0.001)
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.003)
  }
  assert.ok(track(straight + arc / 2).x > track(straight).x)
  assert.ok(track(1).x > track(0).x && track(length - 1).x > track(length).x)
  for (let d = 0; d < length; d += 0.01)
    assert.ok(screen(track(d).x + 0.91, 3.3, track(d).z).x < areas.vent[0])
})
test('实际命中只算椭圆内，按钮热区不跟着抖', () => {
  const hits = [{ id: 2, x: 1000, y: 745, w: 50, h: 45 }]
  assert.equal(dishAt(hits, 1010, 751).id, 2)
  assert.equal(dishAt(hits, 1049, 789), undefined)
  assert.equal(inside(areas.vent, 1216, 725), true)
  assert.equal(inside(areas.vent, 1215, 725), false)
})
test('自然耗尽停止，空放、松手后都不给分', () => {
  const g = new Game()
  g.take(0)
  g.gas = 8
  g.press()
  advance(g, 1)
  assert.equal(g.gas, 0)
  assert.equal(g.score, 8)
  assert.ok(!g.holding)
  assert.ok(!g.press())
  advance(g, 2)
  assert.equal(g.score, 8)
})

test('三秒内连吃两盘实物会撑。满气时菜保留，饮料可取', () => {
  const g = new Game()
  g.take(0)
  advance(g, 0.9)
  assert.ok(g.take(1))
  assert.equal(g.gas, 100)
  assert.equal(g.stuffed, meal.duration)
  assert.equal(g.face, 'dismayed')
  assert.equal(g.take(3), false)
  assert.equal(g.plates[3].taken, false)
  assert.ok(g.take(2))
  assert.equal(g.spice, 0)
  assert.ok(g.stuffed > 0)
  g.press()
  advance(g, 0.6)
  assert.ok(g.risk > 0.2 + 0.6 / 4)
  g.release()
  advance(g, 5)
  assert.equal(g.stuffed, 0)
  assert.equal(g.face, 'normal')
})
test('慢吃不惩罚，喝汤不会重置上次吃菜的时间，夹菜本身不出局', () => {
  const g = new Game()
  g.take(0)
  advance(g, meal.interval + 0.1)
  g.take(2)
  g.take(3)
  assert.equal(g.stuffed, 0)
  g.gas = 80
  g.risk = 0.985
  g.take(6)
  assert.ok(g.take(1))
  assert.equal(g.stuffed, 4)
  assert.equal(g.risk, 0.985)
  assert.equal(g.phase, 'playing')
})
test('刹步预告、加速转向和盯桌时间与规则一致', () => {
  assert.ok(Math.abs(turnTime - 0.62) < 1e-8)
  assert.equal(check.watch, 0.8)
  assert.equal(turnAngle(check.brake), 0)
  assert.ok(Math.abs(turnAngle(check.brake + check.snap * 0.5) - 0.25) < 1e-6)
  assert.ok(turnAngle(turnTime) > 0.99)
  const g = new Game()
  g.take(0)
  advance(g, g.stopAt + turnTime + 0.02)
  assert.equal(g.looking, true)
  advance(g, check.watch)
  assert.equal(g.looking, false)
})
test('放气改变表情和气味，停止后残留会淡去。怀疑不会直接淘汰', () => {
  const g = new Game()
  g.take(0)
  g.press()
  advance(g, 1)
  assert.equal(g.face, 'squeeze')
  advance(g, 2.02)
  assert.equal(g.face, 'dismayed')
  g.release()
  const peak = g.air.odor
  assert.ok(peak > 0.8)
  advance(g, 0.7)
  assert.equal(g.air.mood, 'stern')
  assert.ok(g.air.odor < peak)
  assert.equal(g.phase, 'playing')
  const before = JSON.stringify(g.air)
  g.pause()
  advance(g, 15)
  assert.equal(JSON.stringify(g.air), before)
  g.resume()
  advance(g, 50)
  assert.equal(g.air.odor, 0)
  assert.equal(g.air.mood, 'calm')
  assert.equal(g.phase, 'playing')
})
test('空盘与食材保持间隔，开局和绕回的空盘没有可选热区', () => {
  const game = new Game()
  const view = conveyor(new T.Group())
  for (let i = 0; i < 200; i++) {
    const hits = view(game)
    assert.equal(hits.filter((h) => h.id >= 0).length, game.plates.length)
    for (const h of hits.filter((h) => h.id >= 0)) assert.equal(dishAt(hits, h.x, h.y)?.id, h.id)
    for (const slot of emptySlots) {
      const { x, z } = track((game.plates[0].distance + (slot * length) / belt.count) % length)
      const center = new T.Vector3(x, 3.027 + 0.22, z).project(camera)
      assert.equal(dishAt(hits, (1 + center.x) * 800, (1 - center.y) * 450), undefined)
    }
    advance(game, 0.16)
  }
})

test('后排去回程相反，经过两端弯道整圈闭合，餐盘随场景时钟暂停', () => {
  const front = backTrack(1),
    back = backTrack(backLength / 2 + 1)
  assert.ok(backTrack(2).x > front.x && backTrack(backLength / 2 + 2).x < back.x)
  assert.ok(front.z > back.z)
  const n = 1600,
    delta = backLength / n
  for (let i = 0; i < n; i++) {
    const a = backTrack(i * delta),
      b = backTrack((i + 1) * delta)
    assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - delta) < 1e-5)
    assert.ok(Math.cos(a.a - b.a) > 0.999)
  }
  const game = new Game(),
    scene = new T.Group(),
    update = backConveyor(scene)
  const poses = () => {
    update(game.clock)
    return scene.children[0].children.slice(1).map((plate) => plate.position.toArray())
  }
  const start = poses()
  advance(game, 1)
  const before = poses()
  assert.equal(before.length, 17)
  assert.ok(before.every((p, i) => p.some((v, j) => v !== start[i][j])))
  game.pause()
  advance(game, 3)
  assert.deepEqual(poses(), before)
  game.resume()
  advance(game, 1)
  assert.notDeepEqual(poses(), before)
  assert.equal(game.phase, 'ready')
})
test('后排五位食客两侧都能转头，浓味时仍会回正，转动时间错开', () => {
  const seats = [...backgroundSeats, seatX]
  for (const odor of [0, 1]) {
    const poses = seats.map((x) => Array.from({ length: 600 }, (_, i) => glance(i * STEP, x, odor)))
    for (const row of poses) {
      const yaw = row.map((p) => p.head + p.shoulders)
      assert.ok(Math.min(...yaw) < -1.26 && Math.max(...yaw) > 1.26)
      assert.ok(yaw.some((a) => Math.abs(a) < 0.25))
      assert.ok(row.every((p) => Math.abs(p.head) < 1.405))
      for (let i = 1; i < yaw.length; i++) assert.ok(Math.abs(yaw[i] - yaw[i - 1]) < 0.205)
    }
    assert.ok(
      poses[0].some(
        (_, i) =>
          poses.some((row) => row[i].head > 0.86) && poses.some((row) => row[i].head < -0.86),
      ),
    )
  }
})
test('同一台透视相机投影两排餐桌，前景盘子点击中心随深度变化', () => {
  const span = (z) => screen(8.5, 3, z).x - screen(7.5, 3, z).x
  assert.ok(camera.isPerspectiveCamera && span(5) > span(1) && span(1) > span(-16))
  const game = new Game()
  const draw = conveyor(new T.Group())
  for (let n = 0; n < 150; n++) {
    const hits = draw(game)
    for (const plate of game.plates) {
      const { x, z } = track(plate.distance)
      const center = new T.Vector3(x, 3.027 + 0.25, z).project(camera)
      assert.equal(dishAt(hits, 800 * (1 + center.x), 450 * (1 - center.y))?.id, plate.id)
    }
    advance(game, 0.2)
  }
})
