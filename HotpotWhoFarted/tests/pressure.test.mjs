import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, STEP } from '../src/core/game.ts'
import { Seat } from '../src/core/seat.ts'
import { Neighbor } from '../src/core/neighbors.ts'
import { bubblePose } from '../src/view/bubble.ts'
import { areas } from '../src/view/hud.ts'

function run(g, seconds) {
  for (let i = 0; i < Math.round(seconds / STEP); i++) g.tick()
}
function full() {
  const g = new Game()
  g.stopAt = 200
  g.take(0)
  g.take(3)
  assert.equal(g.countdown, 3)
  return g
}

test('不吃菜也能攒气开局，等待页面不会自动出局，恢复后巡查照常', () => {
  const g = new Game()
  run(g, 2.5)
  assert.equal(g.gas, 2)
  run(g, 118)
  assert.equal(g.phase, 'ready')
  assert.equal(g.gas, 10)
  assert.ok(g.press())
  run(g, 1)
  assert.equal(g.score, 10)
  assert.equal(g.gas, 0)
  assert.ok(!g.holding)
  g.pause()
  g.resume()
  assert.equal(g.phase, 'playing')
  run(g, 2.15)
  assert.equal(g.gas, 2)
  assert.ok(g.looking)
  assert.equal(g.lastMeal, -1)
})

test('自然涨满与吃满使用相同倒数。满气前不显示 100', () => {
  const g = new Game()
  g.take(0)
  g.stopAt = 200
  run(g, 49)
  assert.equal(g.gas, 99)
  g.gas += 0.35
  assert.equal(g.gasDisplay, 99)
  assert.equal(g.countdown, 0)
  run(g, 1)
  assert.equal(g.gas, 100)
  assert.equal(g.countdown, 3)
  run(g, 3 - STEP)
  assert.equal(g.countdown, 1)
  assert.equal(g.bursts, 0)
  run(g, STEP)
  assert.ok(g.automatic)
})

test('倒数时主动放气可解除警报，放掉的部分会再慢慢涨满', () => {
  const g = full()
  run(g, 2.8)
  assert.equal(g.countdown, 1)
  g.press()
  run(g, 0.5)
  g.release()
  assert.equal(g.score, 5)
  assert.equal(g.countdown, 0)
  run(g, 4)
  assert.equal(g.gasDisplay, 99)
  assert.ok(!g.automatic)
  run(g, 1)
  assert.equal(g.countdown, 3)
})

test('喝汤和没有释放的轻触不重置倒数。暂停冻结倒数与自动放气', () => {
  const g = full()
  run(g, 1.4)
  assert.ok(g.take(2))
  g.press()
  g.release()
  assert.equal(g.countdown, 2)
  g.pause()
  run(g, 60)
  g.resume()
  run(g, 1.8)
  assert.ok(g.automatic && g.holding)
  const amount = g.gas
  g.pause()
  run(g, 80)
  assert.equal(g.gas, amount)
  g.resume()
  assert.equal(g.press(), false)
  g.release()
  assert.ok(g.automatic && g.holding)
  run(g, 0.8)
  assert.ok(!g.automatic && !g.holding)
  assert.equal(g.gasDisplay, 90)
  assert.equal(g.points, 0)
  assert.ok(g.risk > 0 && g.air.odor > 0 && g.roomAir.odor > 0)
  assert.equal(g.bursts, 1)
  assert.ok(g.press())
  run(g, 0.5)
  assert.equal(g.score, 5)
})

test('自动放气遇上查桌会被抓，结算锁定。新局清空倒数和气量', () => {
  const g = new Game()
  g.take(0)
  g.take(1)
  run(g, 3.2)
  assert.equal(g.phase, 'caught')
  assert.ok(g.caughtOnAuto)
  assert.ok(!g.holding && !g.automatic)
  assert.equal(g.score, 0)
  const frozen = JSON.stringify(g)
  run(g, 5)
  assert.equal(JSON.stringify(g), frozen)
  const next = new Game()
  assert.ok(!next.automatic && !next.caughtOnAuto)
  assert.equal(next.countdown, 0)
  assert.equal(next.gas, 0)
})

test('同桌规则也适用于电脑。满气后自动放气不能主动打断，两桌都不白得分', () => {
  for (const seat of [new Seat(), new Neighbor()]) {
    seat.eat(0)
    seat.eat(1)
    for (let i = 0; i < 239; i++) {
      if (seat instanceof Neighbor && seat.automatic) seat.decide(STEP, true)
      assert.equal(seat.advance(STEP, false, false), undefined)
    }
    assert.equal(seat.gasDisplay, 90)
    assert.equal(seat.bursts, 1)
    assert.equal(seat.score, 0)
    assert.ok(!seat.holding && !seat.automatic)
    assert.ok(seat.risk > 0.25)
  }
})

test('气泡随气量变大，倒数越急横向抖动越强，不盖按钮和转盘', () => {
  const g = full()
  const peak = [0, 0, 0]
  assert.ok(bubblePose(g).radius > bubblePose(new Game()).radius)
  for (let i = 0; i < 180; i++) {
    const pose = bubblePose(g)
    const k = 3 - g.countdown
    peak[k] = Math.max(peak[k], Math.abs(pose.x - 1389))
    assert.ok(pose.y + pose.radius + 11 < areas.vent[1])
    assert.ok(pose.x - pose.radius - 57 > areas.vent[0])
    g.tick()
  }
  assert.ok(peak[2] > peak[1] && peak[1] > peak[0] && peak[0] > 3)
  assert.equal(Math.abs(bubblePose(g).tilt), 0)
})
