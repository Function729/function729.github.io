import { Game, STEP } from '../core/game.ts'
import { modes, type Mode } from '../core/match.ts'
import { inside } from '../view/layout.ts'
import { MainMenu, modeAt, menuSoundAt } from '../view/menu.ts'
import { createView } from '../view/scene.ts'
import { burstLife, receiptWait } from '../view/particles.ts'
import { Sound } from '../platform/web/sound.ts'

const canvas = document.querySelector('canvas')!
const notice = document.getElementById('notice')!
function start() {
  const view = createView(canvas)
  const sound = new Sound()
  let game = new Game()
  let menu: MainMenu | undefined = new MainMenu()
  const best = { endless: 0, timed: 0, royale: 0 }
  let pointer: number | null = null,
    keyboard = false,
    last = performance.now(),
    lag = 0
  let dirty = true
  let endTime = 0
  function stop() {
    const id = pointer
    pointer = null
    keyboard = false
    game.release()
    if (id !== null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    dirty = true
  }
  function pause() {
    stop()
    if (!menu) game.pause()
    lag = 0
  }
  function resume() {
    stop()
    game.resume()
    last = performance.now()
  }
  function restart(mode: Mode = game.match.mode) {
    stop()
    game = new Game(mode)
    menu = undefined
    endTime = 0
    lag = 0
    last = performance.now()
  }
  function home() {
    restart()
    menu = new MainMenu(game.match.mode)
  }
  function position(e: PointerEvent) {
    const b = canvas.getBoundingClientRect()
    view.cursor.x = ((e.clientX - b.left) * view.layout.width) / b.width
    view.cursor.y = ((e.clientY - b.top) * view.layout.height) / b.height
    return view.cursor
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return
    e.preventDefault()
    sound.unlock()
    const { x, y } = position(e)
    dirty = true
    if (endTime < receiptWait(game)) return
    if (menu) {
      const mode = modeAt(x, y, view.layout)
      if (mode) restart(mode)
      else if (menuSoundAt(x, y, view.layout)) sound.muted = !sound.muted
      return
    }
    if (game.phase === 'ready' && inside(view.layout.areas.home, x, y)) {
      home()
      return
    }
    if (game.over || game.phase === 'paused') {
      if (inside(view.layout.areas.menu, x, y)) home()
      else if (inside(view.layout.areas.retry, x, y)) game.over ? restart() : resume()
      return
    }
    if (inside(view.layout.areas.sound, x, y)) {
      sound.muted = !sound.muted
      return
    }
    if (inside(view.layout.areas.pause, x, y)) {
      pause()
      return
    }
    if (inside(view.layout.areas.vent, x, y)) {
      if (!keyboard && game.press()) {
        pointer = e.pointerId
        canvas.setPointerCapture(e.pointerId)
      }
    } else {
      const hit = view.dish(x, y)
      if (hit) game.take(hit.id)
    }
  })
  window.addEventListener('pointermove', (e) => {
    if (!e.isPrimary) return
    const { x, y } = position(e)
    if (menu) {
      const mode = modeAt(x, y, view.layout)
      if (mode) menu.selected = mode
      return
    }
    if (pointer === e.pointerId && (!(e.buttons & 1) || !inside(view.layout.areas.vent, x, y)))
      stop()
  })
  function end(e: PointerEvent) {
    if (pointer === e.pointerId) stop()
    if (e.pointerType === 'touch' && e.isPrimary) view.cursor.x = -1
  }
  window.addEventListener('pointerup', end, true)
  window.addEventListener('pointercancel', end, true)
  canvas.addEventListener('lostpointercapture', end)
  canvas.addEventListener('pointerleave', (e) => {
    view.cursor.x = -1
    end(e)
  })
  window.addEventListener('mouseout', (e) => {
    if (!e.relatedTarget && pointer !== null) stop()
  })
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return
    if (e.code === 'KeyM') {
      sound.unlock()
      sound.muted = !sound.muted
      dirty = true
      return
    }
    if (menu) {
      if (/^(Digit|Numpad)[123]$/.test(e.code)) {
        sound.unlock()
        restart(modes[Number(e.code.slice(-1)) - 1])
      } else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        e.preventDefault()
        menu.move(e.code === 'ArrowUp' ? -1 : 1)
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault()
        sound.unlock()
        restart(menu.selected)
      }
      return
    }
    if (e.code === 'Escape') {
      if (game.phase === 'ready' || (game.over && endTime >= receiptWait(game))) home()
      else game.phase === 'paused' ? resume() : pause()
      return
    }
    if (e.code === 'Space') {
      e.preventDefault()
      sound.unlock()
      if (pointer === null) keyboard = game.press()
    }
    if (
      e.code === 'Enter' &&
      endTime >= receiptWait(game) &&
      (game.phase === 'paused' || game.over)
    )
      game.over ? restart() : resume()
  })
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && keyboard) stop()
  })
  window.addEventListener('blur', pause)
  window.addEventListener('pagehide', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
    last = performance.now()
  })
  function resize() {
    const wasPortrait = view.layout.portrait
    stop()
    view.resize()
    if (wasPortrait !== view.layout.portrait && game.phase === 'playing') pause()
  }
  window.addEventListener('resize', resize)
  // Mobile browser toolbars may resize 100dvh without a matching window event.
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect()
      const aspect = rect.height / rect.width
      if (Math.abs(aspect * view.layout.width - view.layout.height) > 1) resize()
    }).observe(canvas)
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    pause()
    notice.hidden = false
    notice.innerText = '画面暂时中断，等待恢复或刷新重试'
  })
  canvas.addEventListener('webglcontextrestored', () => {
    notice.hidden = true
    view.resize()
    dirty = true
  })
  function frame(now: number) {
    lag += Math.min(0.2, Math.max(0, now - last) / 1000)
    last = now
    while (lag >= STEP) {
      // Freeze standings at the deadline. Complete only the last visual beat.
      const duration = game.phase === 'oops' ? burstLife : receiptWait(game)
      if (game.over && endTime < duration) {
        endTime = Math.min(duration, endTime + STEP)
        dirty = true
      }
      const wasPlaying = game.phase === 'playing'
      if (menu) game.animateRoom()
      else game.tick()
      if (wasPlaying && game.over) dirty = true
      lag -= STEP
    }
    if (!game.holding && (keyboard || pointer !== null)) stop()
    const mode = game.match.mode
    best[mode] = Math.max(best[mode], game.score)
    if (dirty || (!game.over && game.phase !== 'paused') || game.cues.length) {
      view.draw(game, sound.muted, best[mode], endTime, menu)
      canvas.setAttribute(
        'data-state',
        [
          menu ? 'menu' : game.phase,
          game.score,
          game.gasDisplay,
          game.holding ? 'holding' : 'released',
          game.looking ? 'watch' : game.turning ? 'turn' : 'walk',
          sound.muted ? 'muted' : 'sound',
          game.face,
          game.inspectorAir.mood,
          game.stuffed > 0 ? 'stuffed' : 'ok',
          game.turning || game.looking ? '0' + game.target : '-',
          game.carrying
            ? 'escort'
            : game.arrival > 0
              ? 'arriving'
              : game.departure >= 0
                ? 'empty'
                : game.neighbor.out || (game.neighbor.holding ? 'vent' : 'seated'),
          game.visitor?.kind || '-',
          game.visitor?.reacting ? 'react' : '-',
          game.neighbor.score,
          game.guestIndex,
          endTime < receiptWait(game)
            ? game.phase === 'won'
              ? 'finale'
              : 'burst'
            : game.over
              ? 'receipt'
              : '-',
          game.automatic ? 'auto' : game.countdown || '-',
          menu?.selected ?? mode,
          mode === 'endless' ? '-' : game.match.seconds(game.gameTime),
          game.match.playoff ? 'extra' : game.match.round,
          mode === 'royale' ? game.rivals[5].out || game.rivals[5].score : '-',
          game.neighbor.out || '-',
          best[mode],
        ].join(' '),
      )
      dirty = false
    }
    sound.play(game.cues, game.holding && game.phase === 'playing')
    game.cues.length = 0
    requestAnimationFrame(frame)
  }
  frame(last)
  notice.hidden = true
}
try {
  start()
} catch (e) {
  console.error(e)
  notice.innerText = '火锅没点着。请在支持 WebGL 的浏览器启用硬件加速，刷新重试。'
}
