import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh } from 'three'
import { Game, STEP, escortTime, vacantTime } from '../src/core/game.ts'
import { shirtColor, entrance, seatX, seatZ, rowDepth } from '../src/view/seats.ts'
import { createParticles, burstLife, receiptDelay } from '../src/view/particles.ts'

const tick = (g, n) => {
  for (let i = 0; i < Math.round(n / STEP); i++) g.tick()
}
function visible(group) {
  const shown = []
  group.traverseVisible((o) => {
    if (o instanceof Mesh) shown.push(o)
  })
  return shown
}

test('连续补位不撞色，换色时机在离场之后、入座之前，旧人分数冻结', () => {
  const g = new Game()
  g.take(0)
  const colors = new Set()
  for (let i = 0; i < 8; i++) {
    const old = g.neighbor
    const shirt = shirtColor(g.guestIndex)
    colors.add(shirt)
    old.out = 'caught'
    old.points = 15
    for (let n = 0; n < 600 && !g.carrying; n++) g.tick()
    assert.ok(g.carrying)
    assert.equal(shirtColor(g.guestIndex), shirt)
    tick(g, escortTime + 0.3)
    assert.equal(g.arrival, 0)
    tick(g, 1.35)
    assert.ok(g.arrival > 0 && g.arrival < 1)
    assert.equal(old, g.neighbor)
    assert.equal(g.neighbor.score, 15)
    assert.notEqual(shirtColor(g.guestIndex), shirt)
    assert.equal(g.guestIndex, i + 1)
    const phase = g.arrival
    g.pause()
    tick(g, 6)
    assert.equal(g.arrival, phase)
    g.resume()
    tick(g, vacantTime - 1.65 + 0.12)
    assert.equal(g.arrival, 0)
    assert.equal(g.guestIndex, i + 1)
    assert.notEqual(g.neighbor, old)
    assert.equal(g.neighbor.score, 0)
    assert.equal(g.neighbor.gas, 0)
  }
  assert.equal(colors.size, 6)
})

test('从屏幕右侧行走，绕到座椅旁转身，最后对正 04 号椅', () => {
  let prev = entrance(0)
  assert.ok(prev.x > 17)
  for (let i = 1; i <= 240; i++) {
    const p = entrance(i / 240)
    assert.ok(Math.hypot(p.x - prev.x, p.height - prev.height, p.z - prev.z) < 0.096)
    if (p.z > seatZ + rowDepth + 0.44 && p.z < seatZ + rowDepth + 1.23)
      assert.ok(p.x > seatX + 1.25)
    prev = p
  }
  assert.ok(Math.abs(prev.x - seatX) < 1e-6 && Math.abs(prev.z - seatZ - rowDepth) < 1e-6)
  assert.equal(prev.height, 0.8)
  assert.equal(prev.yaw, -Math.PI)
})

test('短按冒气、松手消散、暂停冻结，粒子不更改规则层也不堆积', () => {
  const g = new Game(),
    room = new Group(),
    hall = new Group(),
    update = createParticles(room, hall)
  update(g, 0)
  assert.equal(visible(room).length, 0)
  g.take(0)
  g.press()
  g.tick()
  g.release()
  update(g, 0)
  assert.ok(visible(room).length > 0)
  g.pause()
  const before = JSON.stringify(g),
    pose = visible(room)[0].position.clone()
  tick(g, 4)
  update(g, 0)
  assert.deepEqual(visible(room)[0].position, pose)
  assert.equal(before, JSON.stringify(g))
  g.resume()
  tick(g, 1)
  update(g, 0)
  assert.equal(visible(room).length, 0)
  tick(g, 4.7)
  update(g, 0)
  assert.ok(visible(hall).length > 0)
  assert.equal(visible(room).length, 0)
})

test('失控时两桌各自爆开，分数立即冻结，结算和重开都不留下粒子', () => {
  const g = new Game(),
    room = new Group(),
    hall = new Group(),
    update = createParticles(room, hall)
  g.take(1)
  g.press()
  tick(g, 3)
  assert.equal(g.phase, 'oops')
  update(g, 0)
  assert.ok(visible(room).length > 0)
  assert.equal(visible(hall).length, 0)
  const locked = JSON.stringify(g)
  tick(g, 10)
  update(g, receiptDelay)
  assert.equal(JSON.stringify(g), locked)
  update(g, burstLife + STEP)
  assert.equal(visible(room).length, 0)
  const other = new Game()
  other.take(0)
  other.neighbor.out = 'oops'
  update(other, 0)
  assert.equal(visible(room).length, 0)
  assert.ok(visible(hall).length > 0)
  update(new Game(), 0)
  assert.equal(visible(hall).length, 0)
})
