import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs'
import { withEntry } from './entry.mjs'
const html = read('index.html', 'utf8')
const license = read('node_modules/three/LICENSE', 'utf8')
const js = '/*!\n' + license + '\n*/\n' + read('dist/web/game.js', 'utf8')
write('dist/web/game.js', js)
const web = withEntry(html, '<script src="./game.js"></script>')
write('dist/web/index.html', web.replace('<link rel="icon" href="data:,">', ''))
mkdirSync('dist/standalone', { recursive: true })
write(
  'dist/standalone/Hotpot.html',
  withEntry(html, '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>'),
)
