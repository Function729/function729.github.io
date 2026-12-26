import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, STEP, escortTime } from '../src/core/game.ts'
import { Match, limits } from '../src/core/match.ts'
import { investigate, Visitor } from '../src/core/neighbors.ts'
import { exitAge, receiptWait } from '../src/view/particles.ts'
import { MainMenu, modeAt, menuSoundAt } from '../src/view/menu.ts'

function tick(g, seconds) {
  for (let n = 0; n < Math.round(seconds / STEP); n++) g.tick()
}
function match() {
  const g = new Game('royale')
  g.take(0)
  return g
}
test('开局可切换三种模式，选局、走菜和暂停均不消耗限时', () => {
  assert.deepEqual(
    [350, 506, 662].map((y) => modeAt(1140, y)),
    ['endless', 'timed', 'royale'],
  )
  assert.equal(modeAt(700, 57), undefined)
  const g = new Game('timed')
  tick(g, 72)
  assert.equal(g.gameTime, 0)
  assert.equal(g.match.seconds(g.gameTime), 60)
  g.press()
  tick(g, 1)
  g.pause()
  tick(g, 20)
  assert.equal(g.match.seconds(g.gameTime), 59)
  g.resume()
  tick(g, 59 - STEP)
  assert.equal(g.phase, 'playing')
  assert.equal(g.match.seconds(g.gameTime), 1)
  g.tick()
  assert.equal(g.phase, 'time')
  assert.equal(g.score, 10)
  assert.equal(g.match.seconds(g.gameTime), 0)
  const frozen = JSON.stringify(g)
  tick(g, 30)
  assert.equal(JSON.stringify(g), frozen)
})
test('限时最后一帧算分，同刻被抓或失控优先结算', () => {
  for (const phase of ['time', 'caught', 'oops']) {
    const g = new Game('timed')
    g.take(0)
    g.gameTime = limits.timed - STEP
    g.points = 9.95
    g.press()
    if (phase === 'caught') g.patrol = g.stopAt + 0.65
    if (phase === 'oops') g.risk = 0.999
    g.tick()
    assert.equal(g.phase, phase)
    assert.equal(g.score, phase === 'time' ? 10 : 9)
    assert.ok(!g.holding)
  }
})
test('三桌共享气味。05 可被投诉、选中与抓获，离场后不补位', () => {
  const g = match(),
    fifth = g.rivals[5]
  fifth.air.odor = 0.8
  assert.equal(investigate(g.tables, g.active), 5)
  const v = new Visitor('complainer')
  v.x = 9
  assert.equal(v.step(STEP, g.tables, g.active), 5)
  g.round = 1
  g.patrol = g.stopAt - STEP / 2
  g.report = 5
  g.tick()
  assert.equal(g.target, 5)
  g.patrol = g.stopAt + 0.61
  fifth.eat(0)
  fifth.holding = true
  g.press()
  g.tick()
  assert.equal(fifth.out, 'caught')
  assert.ok(g.holding)
  g.release()
  assert.deepEqual(g.active, [3, 4])
  assert.notEqual(investigate(g.tables, g.active, 5), 5)
  tick(g, 11)
  assert.equal(g.rivals[5], fifth)
  assert.ok(fifth.departure >= escortTime)
  assert.equal(g.arrival, 0)
})
test('大逃杀自然涨气加快，跨轮长按不断，首轮小数余量不会计两次', () => {
  const g = match()
  tick(g, 1)
  assert.equal(g.gas, 53)
  g.gameTime = limits.round - STEP
  g.points = 49.95
  g.rivals[4].points = 60
  g.rivals[5].points = 12
  g.press()
  g.tick()
  assert.equal(g.match.round, 2)
  assert.ok(g.holding)
  assert.equal(g.score, 50)
  assert.equal(g.match.value(3, g.tables), 150)
  assert.equal(g.rivals[5].out, 'bottom')
  tick(g, 1)
  assert.equal(g.score, 60)
  assert.equal(g.match.value(3, g.tables), 250)
  assert.equal(g.bursts, 1)
  g.release()
  const gas = g.gas
  tick(g, 1)
  assert.ok(Math.abs(g.gas - gas - 4) < 1e-6)
})
test('混合分以本轮七成、全局三成决定末位，末位总分可以高于冠军', () => {
  const g = match(),
    m = g.match
  g.points = 50
  g.rivals[4].points = 100
  assert.equal(m.resolve(20, g.tables), undefined)
  assert.equal(m.seconds(20), 20)
  g.points += 60
  g.rivals[4].points += 40
  assert.equal(m.value(3, g.tables), 750)
  assert.equal(m.value(4, g.tables), 700)
  assert.equal(m.resolve(40, g.tables), 'won')
  assert.equal(g.rivals[4].out, 'bottom')
})
test('末位同分加赛 5 秒，仅比较同分者的新得分，优胜者保留资格', () => {
  const g = match(),
    m = g.match
  g.points = 20
  g.rivals[4].points = 20
  g.rivals[5].points = 50
  m.resolve(20, g.tables)
  assert.deepEqual(m.playoff, [3, 4])
  assert.equal(m.seconds(20), 5)
  g.points += 3
  g.rivals[4].points += 2
  assert.equal(m.resolve(25 - STEP, g.tables), undefined)
  assert.equal(m.resolve(25, g.tables), undefined)
  assert.equal(g.rivals[4].out, 'bottom')
  assert.equal(g.rivals[5].out, undefined)
  assert.equal(m.playoff, undefined)
  assert.equal(m.round, 2)
  assert.equal(m.seconds(25), 20)
})
test('加赛仍同分，全部打平则平局，部分同分者一起淘汰', () => {
  for (const lead of [0, 5]) {
    const g = match()
    g.points = lead
    g.match.resolve(20, g.tables)
    assert.equal(g.match.resolve(25, g.tables), lead ? 'won' : 'draw')
  }
})
test('同一帧多桌失控同时处理，最后一桌获胜，全灭判平局', () => {
  for (const player of [false, true]) {
    const g = match()
    for (const id of player ? [3, 4, 5] : [4, 5]) {
      const s = g.tables[id]
      s.gas = 50
      s.holding = true
      s.risk = 0.999
    }
    g.tick()
    assert.equal(g.phase, player ? 'draw' : 'won')
    assert.equal(g.rivals[4].out, 'oops')
    assert.equal(g.rivals[5].out, 'oops')
    if (!player) {
      assert.equal(receiptWait(g), 2 * escortTime)
      assert.equal(exitAge(g, 5, 0.5), -1)
      assert.ok(exitAge(g, 5, escortTime + 0.2) > 0)
    }
  }
})
test('上一桌尚未离场时获胜，按剩余时间串行演出，分数与气量冻结', () => {
  const g = match()
  g.rivals[4].eliminate('caught')
  g.rivals[4].departure = 2
  g.gameTime = 20 - STEP
  g.points = 48
  g.tick()
  assert.equal(g.phase, 'won')
  assert.ok(Math.abs(receiptWait(g) - (2 * escortTime - 2 - STEP)) < 1e-6)
  assert.equal(exitAge(g, 5, 0.8), -1)
  assert.ok(exitAge(g, 5, 2) > 0)
  const frozen = JSON.stringify(g)
  tick(g, 15)
  assert.equal(JSON.stringify(g), frozen)
})
test('无尽和限时沿用补位，三桌对局不补位', () => {
  assert.deepEqual(new Match('endless').rivals, [4])
  assert.deepEqual(new Match('timed').rivals, [4])
  for (const mode of ['endless', 'timed', 'royale']) {
    const g = new Game(mode)
    g.take(0)
    const old = g.neighbor
    old.eliminate('caught')
    tick(g, 10)
    assert.equal(g.neighbor === old, mode === 'royale')
  }
})
test('主菜单键盘切换可循环，选项空隙、底部操作提示和其他位置不误触', () => {
  const menu = new MainMenu()
  assert.equal(menu.selected, 'endless')
  menu.move(-1)
  assert.equal(menu.selected, 'royale')
  menu.move(1)
  menu.move(1)
  assert.equal(menu.selected, 'timed')
  assert.ok(menuSoundAt(75, 72) && !menuSoundAt(126, 72))
  for (const [x, y] of [
    [1150, 428],
    [1300, 585],
    [900, 772],
    [355, 350],
    [1480, 662],
    [75, 72],
  ])
    assert.equal(modeAt(x, y), undefined)
})
test('主菜单运行两分钟，没有积气、计时、抓人、得分或电脑进食', () => {
  const fresh = new Game('royale')
  for (let i = 0; i < 7200; i++) fresh.animateRoom()
  assert.ok(fresh.clock > 119 && fresh.plates[0].distance > 0)
  assert.equal(fresh.gas, 0)
  assert.equal(fresh.patrol, 0)
  assert.equal(fresh.gameTime, 0)
  assert.equal(fresh.score, 0)
  assert.equal(fresh.match.seconds(fresh.gameTime), 20)
  for (const id of fresh.match.rivals) assert.equal(fresh.rivals[id].lastMeal, -1)
})
