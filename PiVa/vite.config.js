import { defineConfig } from 'vite'
import { withEntry } from './scripts/entry.mjs'
export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'hotpot-dev-entry',
      apply: 'serve',
      // The upload ZIP omits data: URLs. Handle the browser's optional
      // site-root icon request on our local preview server.
      configurePreviewServer(server) {
        server.middlewares.use('/favicon.ico', (_req, res) => {
          res.statusCode = 204
          res.end()
        })
      },
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          return withEntry(html, '<script type="module" src="./src/entry/main.ts"></script>')
        },
      },
    },
  ],
  build: {
    outDir: 'dist/web',
    target: ['es2017', 'chrome61'],
    lib: {
      entry: 'src/entry/main.ts',
      formats: ['iife'],
      name: 'Hotpot',
      fileName: () => 'game.js',
    },
  },
})
