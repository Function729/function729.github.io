import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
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
