// The checked-in root page is also a playable file:// entry. Vite dev and
// both production formats replace that single tag, never run two games.
export function withEntry(html, script) {
  const entry = /<script src="\.\/dist\/web\/game\.js"[^>]*><\/script>/g
  if (html.match(entry)?.length !== 1) throw Error('根目录 index.html 需要一个游戏入口')
  return html.replace(entry, () => script)
}
