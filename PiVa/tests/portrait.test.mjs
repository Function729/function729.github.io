import test from 'node:test'
import { strict as assert } from 'node:assert'
import { Group, Vector3 } from 'three'
import { Game } from '../src/core/game.ts'
import { local, inside, layoutFor } from '../src/view/layout.ts'
import { menuSoundAt, modeAt } from '../src/view/menu.ts'
import { conveyor, track } from '../src/view/conveyor.ts'
import { dishAt } from '../src/view/hud.ts'
import { hallScreen } from '../src/view/camera.ts'

const screens = [
  [320, 568],
  [360, 640],
  [390, 844],
  [390, 844, 47, 34],
  [412, 915],
  [768, 1024],
  [500, 500],
]
test('竖屏菜单、暂停小票和底部操作都留出安全区；横屏恢复原坐标', () => {
  for (const size of screens) {
    const l = layoutFor(...size)
    const { board, areas, receipt } = l
    assert.ok(l.portrait)
    assert.ok(
      board.y + 59 * board.scale > l.top && board.y + 844 * board.scale < l.height - l.bottom,
    )
    assert.deepEqual(
      [350, 506, 662].map((y) => modeAt(l.width / 2, board.y + y * board.scale, l)),
      ['endless', 'timed', 'royale'],
    )
    assert.equal(modeAt(l.width / 2, board.y + 428 * board.scale, l), undefined)
    assert.equal(menuSoundAt(l.sound.x, l.sound.y, l), true)
    for (const [x, y, w, h] of Object.values(areas)) {
      assert.ok(x >= 0 && x + w <= l.width && y >= l.top && y + h <= l.height - l.bottom)
    }
    assert.ok(areas.vent[1] > l.shelf + 82)
    assert.ok(inside(areas.retry, 400, receipt.y + 601 * receipt.scale))
    assert.ok(inside(areas.menu, 400, receipt.y + 704 * receipt.scale))
    assert.ok(!inside(areas.menu, 400, receipt.y + 601 * receipt.scale))
  }
  const l = layoutFor(1280, 720)
  assert.ok(!l.portrait && inside(l.areas.vent, 1388, 780))
  assert.equal(modeAt(1140, 506, l), 'timed')
})

test('竖屏查桌时服务员的脸、对面桌牌和转弯处都在可见范围内', () => {
  for (const size of screens) {
    const { room, view, header, shelf, width } = layoutFor(...size)
    for (const [x, y, z] of [
      [10.95, 4.4, -9.24],
      [6.78, 1.255, -11.14],
      [9.874, 1.255, -11.14],
    ]) {
      const p = hallScreen(x, y, z, view)
      assert.ok(room.x + p.x * room.scale > 0 && room.x + p.x * room.scale < width)
      assert.ok(room.y + p.y * room.scale > header && room.y + p.y * room.scale < shelf)
    }
    const p = new Vector3(11.08, 3.027, 3.53).project(view)
    assert.ok(room.x + (1 + p.x) * 800 * room.scale < width)
  }
})
test('七种竖屏视口各采样 200 帧，按实际相机投影取菜，空盘与回转弯道正确命中', () => {
  const draw = conveyor(new Group())
  for (const size of screens) {
    const g = new Game()
    const { room, view, width, height, header, shelf } = layoutFor(...size)
    const { x, y, scale } = room
    const cam = view.clone()
    cam.setViewOffset(1600, 900, -x / scale, -y / scale, width / scale, height / scale)
    for (let i = 0; i < 200; i++) {
      const hits = draw(g, view, true)
      let visible = 0
      for (const plate of g.plates) {
        const { x, z } = track(plate.distance)
        const point = new Vector3(x, 3.027 + 0.25, z).project(cam)
        const u = ((1 + point.x) * width) / 2,
          v = ((1 - point.y) * height) / 2
        if (u < 0 || u > width) continue
        assert.ok(v > header && v < shelf)
        const pos = local(room, u, v)
        assert.equal(dishAt(hits, pos.x, pos.y)?.id, plate.id)
        if (plate.food !== 2) visible++
      }
      assert.ok(visible >= 1)
      for (const hit of hits.filter((h) => h.id < 0))
        assert.equal(dishAt(hits, hit.x, hit.y), undefined)
      g.tick(0.16)
    }
  }
})
