import * as T from 'three'
import { Game } from '../core/game.ts'
import { group } from './mesh.ts'
import { camera, hallDepth, hallScale } from './camera.ts'
import { createPlayer, createWaiter } from './actors.ts'
import { createParticles, receiptWait } from './particles.ts'
import { createAisle } from './aisle.ts'
import { restaurant } from './restaurant.ts'
import { conveyor } from './conveyor.ts'
import { MainMenu, drawMenu, modeAt, menuSoundAt } from './menu.ts'
import { paint, areas, inside, dishAt, type Hit } from './hud.ts'

export function createView(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.autoClear = false
  const portrait = camera.clone()
  portrait.setViewOffset(1600, 900, 14, 30, 1280, 720)
  const room = new T.Scene()
  const hall = group(room, 8 * (1 - hallScale), 0, hallDepth)
  hall.scale.setScalar(hallScale)
  room.background = new T.Color('#d99557')
  room.add(new T.HemisphereLight(0xfff2e5, 0xffc6ba, 1.47))
  const key = new T.DirectionalLight(0xfff3db, 2.21)
  key.position.set(-4, 8, 6)
  room.add(key)
  const side = new T.DirectionalLight(0xffdaae, 0.45)
  side.position.set(6, 5, -4)
  room.add(side)
  const updateRestaurant = restaurant(room, hall),
    player = createPlayer(room),
    aisle = createAisle(hall),
    server = createWaiter(hall),
    dishes = conveyor(room)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  key.castShadow = true
  key.position.set(-5, 15, 4)
  key.target.position.set(6, 0, -5)
  room.add(key.target)
  Object.assign(key.shadow.camera, {
    left: -19,
    right: 19,
    top: 20,
    bottom: -15,
    near: 0.1,
    far: 65,
  })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.bias = -0.00045
  key.shadow.normalBias = 0.023
  room.traverse((o) => {
    if (o instanceof T.Mesh && o.material.isMeshLambertMaterial) {
      o.castShadow = true
      o.receiveShadow = true
    }
  })
  // Particle meshes are unshadowed and have no input targets.
  const particles = createParticles(room, hall)
  const overlay = new T.Scene(),
    uiCam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
  uiCam.position.z = 2
  // Only the WebGL canvas is visible. This offscreen surface is a texture.
  const buffer = document.createElement('canvas')
  buffer.width = 1600
  buffer.height = 900
  const ctx = buffer.getContext('2d')!
  const hud = new T.CanvasTexture(buffer)
  hud.colorSpace = T.SRGBColorSpace
  hud.generateMipmaps = false
  hud.minFilter = T.LinearFilter
  overlay.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.MeshBasicMaterial({ map: hud, transparent: true, depthWrite: false, depthTest: false }),
    ),
  )
  let hits: Hit[] = []
  const cursor = { x: -1, y: -1 }
  function resize() {
    const rect = canvas.getBoundingClientRect()
    const scale = Math.min(1920 / rect.width, devicePixelRatio || 1.0)
    renderer.setSize(Math.round(rect.width * scale), Math.round(rect.height * scale), false)
  }
  resize()
  return {
    resize,
    cursor,
    dish: (x: number, y: number) => dishAt(hits, x, y),
    draw(game: Game, muted: boolean, best: number, endTime: number, menu?: MainMenu) {
      particles(game, endTime)
      player(game, !!menu)
      server(game)
      aisle(game, endTime)
      updateRestaurant(game, !!menu)
      hits = dishes(game)
      const { x, y } = cursor
      const hover = dishAt(hits, x, y),
        overButton = inside(areas.vent, x, y)
      canvas.style.cursor = (
        menu
          ? modeAt(x, y) || menuSoundAt(x, y)
          : game.phase === 'paused' || game.over
            ? endTime >= receiptWait(game) &&
              (inside(areas.retry, x, y) || inside(areas.menu, x, y))
            : (game.phase === 'ready' && inside(areas.home, x, y)) ||
              hover ||
              overButton ||
              inside(areas.pause, x, y) ||
              inside(areas.sound, x, y)
      )
        ? 'pointer'
        : 'default'
      if (menu) drawMenu(ctx, menu, game.clock, muted)
      else paint(ctx, game, muted, hover, overButton, best, endTime)
      hud.needsUpdate = true
      renderer.clear()
      renderer.render(room, menu ? portrait : camera)
      renderer.clearDepth()
      renderer.render(overlay, uiCam)
    },
  }
}
