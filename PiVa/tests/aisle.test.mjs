import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, STEP, turnTime, escortTime, vacantTime } from '../src/core/game.ts'
import { Seat } from '../src/core/seat.ts'
import { Neighbor, Visitor, investigate } from '../src/core/neighbors.ts'

function tick(g, seconds) {
  for (let n = 0; n < Math.round(seconds / STEP); n++) g.tick()
}
function until(g, ok, limit = 20) {
  for (let n = 0; n < limit / STEP; n++) {
    if (ok()) return
    g.tick()
  }
  assert.fail('状态超时 ' + g.gameTime)
}
function start() {
  const g = new Game()
  g.take(0)
  return g
}

test('两桌都放，04 被抓时 03 能继续得分，也能重新按下', () => {
  const g = start()
  tick(g, 9.96)
  g.press()
  assert.ok(g.holding && g.neighbor.holding)
  until(g, () => g.turning)
  assert.equal(g.target, 4)
  const before = g.points
  until(g, () => g.looking)
  assert.equal(g.neighbor.out, 'caught')
  assert.ok(g.points > before)
  assert.equal(g.phase, 'playing')
  g.release()
  assert.ok(g.press())
  const frozen = g.neighbor.points
  tick(g, 0.5)
  assert.ok(g.holding)
  assert.equal(g.neighbor.points, frozen)
  assert.equal(g.air.suspicion, 0)
})
test('查 03 时，邻桌照放。目标锁定后气味反超也不换桌', () => {
  const g = start()
  tick(g, 9.74)
  g.report = 3
  g.press()
  until(g, () => g.turning)
  assert.equal(g.target, 3)
  assert.ok(g.neighbor.air.odor > g.air.odor)
  g.release()
  const before = g.neighbor.points
  until(g, () => g.looking)
  assert.equal(g.target, 3)
  assert.ok(g.neighbor.points > before)
  assert.equal(g.neighbor.out, undefined)
  assert.equal(g.phase, 'playing')
  g.press()
  assert.equal(g.phase, 'caught')
})
test('店内气味只驱动群演。残留、累积怀疑和投诉可分别引导选桌', () => {
  const g = start()
  tick(g, 6.6)
  assert.ok(g.roomAir.odor > 0.33)
  assert.equal(g.air.odor, 0)
  assert.equal(investigate(g.tables, g.active), 4)
  g.air.suspicion = 0.92
  assert.equal(investigate(g.tables, g.active), 3)
  assert.equal(investigate(g.tables, g.active, 4), 4)
  assert.equal(investigate(g.tables, [3], 4), 3)
  assert.equal(investigate(g.tables, g.active, undefined, 3), 4)
  g.air.odor = 1
  g.air.suspicion = 1
  tick(g, 12)
  assert.equal(g.phase, 'playing')
})
test('同样的食材、连吃、放气和失控规则适用于两桌', () => {
  const seats = [new Seat(), new Neighbor()]
  for (const s of seats) {
    s.eat(0)
    s.eat(1)
    assert.equal(s.gas, 100)
    assert.equal(s.stuffed, 4)
    s.holding = true
    let reason
    for (let i = 0; i < 180 && !reason; i++) reason = s.advance(STEP, false, false)
    assert.equal(reason, 'oops')
  }
  assert.equal(seats[0].points, seats[1].points)
})
test('电脑食客按反应时间松手，看到预兆前没有提前停止', () => {
  for (const index of [0, 1]) {
    const b = new Neighbor(index)
    b.eat(0)
    b.holding = true
    for (let i = 0; i < 6; i++) b.decide(STEP, false)
    assert.ok(b.holding)
    for (let i = 0; i < Math.floor(turnTime / STEP); i++) b.decide(STEP, true)
    assert.equal(b.holding, index === 0)
  }
})
test('四种过客只对真实气味反应。追查者要再次闻到才报告', () => {
  const g = start()
  for (const kind of ['shy', 'complainer', 'sleuth', 'doubter']) {
    const v = new Visitor(kind)
    v.x = 10
    g.air.odor = 0
    v.step(STEP, g.tables, g.active)
    assert.ok(!v.reacting)
    g.air.odor = 0.48
    const report = v.step(STEP, g.tables, g.active)
    assert.ok(v.reacting)
    assert.equal(v.distracted, kind === 'doubter')
    assert.equal(report, kind === 'complainer' ? 3 : undefined)
    assert.equal(v.step(STEP, g.tables, g.active), undefined)
    g.neighbor.bursts++
    g.neighbor.released = 0.1
    assert.equal(v.step(STEP, g.tables, g.active), kind === 'sleuth' ? 4 : undefined)
    assert.equal(v.step(STEP, g.tables, g.active), undefined)
  }
})
test('投诉缩短走路时间，疑心自己的过客引开注意，预警时长保持不变', () => {
  const walk = (kind) => {
    const g = start()
    tick(g, 4.2)
    g.visitor = new Visitor(kind)
    g.visitor.x = 10
    g.air.odor = 0.4
    until(g, () => g.turning)
    const stop = g.gameTime
    until(g, () => g.looking)
    assert.ok(Math.abs(g.gameTime - stop - turnTime) < STEP)
    return stop
  }
  const ordinary = walk('shy')
  assert.ok(walk('complainer') < ordinary - 0.8)
  assert.ok(walk('doubter') > ordinary + 1.6)
})
test('驱离可暂停，玩家可继续吃放，补位不继承旧食客的分数和怀疑', () => {
  const g = start()
  const old = g.neighbor
  until(g, () => g.carrying)
  assert.equal(old.out, 'caught')
  g.pause()
  const frozen = JSON.stringify(g)
  tick(g, 7)
  assert.equal(JSON.stringify(g), frozen)
  g.resume()
  assert.ok(g.take(3))
  assert.ok(g.press())
  tick(g, 0.8)
  g.release()
  assert.equal(g.score, 8)
  tick(g, escortTime)
  assert.ok(!g.carrying)
  assert.equal(g.neighbor, old)
  tick(g, vacantTime)
  assert.notEqual(g.neighbor, old)
  assert.equal(g.neighbor.score, 0)
  assert.equal(g.neighbor.air.suspicion, 0)
  assert.equal(g.score, 8)
})
test('04 自己失控，不能打断服务员对 03 的检查', () => {
  const g = start()
  until(g, () => g.turning)
  g.neighbor.eat(1)
  g.neighbor.holding = true
  g.neighbor.risk = 0.999
  g.tick()
  assert.equal(g.neighbor.out, 'oops')
  until(g, () => g.looking)
  assert.equal(g.target, 3)
  assert.ok(!g.carrying)
  until(g, () => g.carrying)
  assert.equal(g.phase, 'playing')
})
test('连续两分钟巡查，新的痕迹能使服务员回到两桌，电脑食客不影响玩家分数', () => {
  const g = start()
  const late = new Set(),
    guests = new Set()
  let earned = 0
  for (let i = 0; i < 120 / STEP; i++) {
    if (g.visitor) guests.add(g.visitor.kind)
    if (i > 60 / STEP && g.looking) late.add(g.target)
    if (g.turning || g.looking || i % 195 >= 60) g.release()
    else if (g.gas < 2) {
      g.release()
      const p = g.plates.find((p) => p.food === 0 && !p.taken)
      if (p) g.take(p.id)
    } else if (g.risk < 0.44) g.press()
    g.tick()
    earned += g.released
  }
  assert.equal(g.phase, 'playing')
  assert.equal(guests.size, 4)
  assert.deepEqual(late, new Set([3, 4]))
  assert.ok(earned > 180)
  assert.equal(g.points, earned)
})
