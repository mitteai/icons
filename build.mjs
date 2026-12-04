// Reads svg/*.svg and writes icons.js, the list both pages draw from.
// A plain script (not a module), so the pages open straight from disk.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const icons = {}
for (const file of readdirSync('svg').sort()) {
  if (!file.endsWith('.svg')) continue
  const svg = readFileSync(`svg/${file}`, 'utf8')
  // What is inside the <svg> element: every icon shares the same root
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>\s*/, '').replace(/\s*<\/svg>\s*$/, '')
  icons[file.slice(0, -4)] = inner
}

writeFileSync('icons.js', `window.MITTE_ICONS = ${JSON.stringify(icons, null, 2)}\n`)
console.log(`${Object.keys(icons).length} icons`)
