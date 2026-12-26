import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs'
const html = read('index.html', 'utf8').replace(
  'type="module" src="./src/entry/main.ts"',
  'src="./game.js"',
)
const license = read('node_modules/three/LICENSE', 'utf8')
const js = '/*!\n' + license + '\n*/\n' + read('dist/web/game.js', 'utf8')
write('dist/web/game.js', js)
write('dist/web/index.html', html.replace('<link rel="icon" href="data:,">', ''))
mkdirSync('dist/standalone', { recursive: true })
write(
  'dist/standalone/Hotpot.html',
  html.replace(
    '<script src="./game.js"></script>',
    () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
  ),
)
