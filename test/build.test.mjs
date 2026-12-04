import { test } from 'node:test'
import assert from 'node:assert/strict'
import { check, exportName, load, parse } from '../build.mjs'

const META = { family: 'transport' }
const LINE = 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"'
const icon = (body, root = 'viewBox="0 0 24 24" fill="currentColor"') =>
  `<svg xmlns="http://www.w3.org/2000/svg" ${root}>\n${body}\n</svg>\n`

// One broken source per rule, and the words the build says about it
const BROKEN = [
  ['a wrong box', icon('<path d="M0 0"/>', 'viewBox="0 0 16 16" fill="currentColor"'), /viewBox/],
  ['a width on the root', icon('<path d="M0 0"/>', 'viewBox="0 0 24 24" fill="currentColor" width="24"'), /no width/],
  ['a root that is not currentColor', icon('<path d="M0 0"/>', 'viewBox="0 0 24 24" fill="none"'), /root's fill/],
  ['a color', icon('<path d="M0 0" fill="#fff"/>'), /"currentColor" or "none"/],
  ['a stroke color', icon(`<path d="M0 0" ${LINE.replace('stroke="currentColor"', 'stroke="red"')}/>`), /"currentColor" or "none"/],
  ['a wrong weight', icon(`<path d="M0 0" ${LINE.replace('1.5', '2')}/>`), /1\.5 units wide/],
  ['a butt end', icon(`<path d="M0 0" ${LINE.replace('stroke-linecap="round" ', '')}/>`), /round ends/],
  ['a mitre join', icon(`<path d="M0 0" ${LINE.replace(' stroke-linejoin="round"', '')}/>`), /round joins/],
  ['a transform', icon('<path d="M0 0" transform="scale(-1 1)"/>'), /transform is not allowed/],
  ['an opacity', icon('<path d="M0 0" opacity="0.5"/>'), /opacity is not allowed/],
  ['a class', icon('<path d="M0 0" class="a"/>'), /class is not allowed/],
  ['text', icon('<text>a</text>'), /only shapes/],
  ['a gradient', icon('<defs><linearGradient/></defs>'), /only shapes/],
  ['a script', icon('<script>1</script>'), /only shapes/],
  ['an event', icon('<path d="M0 0" onclick="x()"/>'), /event attributes/],
  ['an unknown element', icon('<foreignObject/>'), /not a shape/],
  ['too many bytes', icon(`<path d="${'M0 0'.repeat(500)}"/>`), /over 1500 bytes/],
]

for (const [what, svg, message] of BROKEN) {
  test(`the build rejects ${what}`, () => {
    const problems = check('play', svg, META).join('\n')
    assert.match(problems, message)
  })
}

test('the build rejects a name that is not kebab-case, and an icon with no family', () => {
  const good = icon('<path d="M0 0"/>')
  assert.match(check('PlayIcon', good, META).join('\n'), /kebab-case/)
  assert.match(check('play_2', good, META).join('\n'), /kebab-case/)
  assert.match(check('play', good, undefined).join('\n'), /no entry in meta\.json/)
  assert.match(check('play', good, {}).join('\n'), /no family/)
})

test('a source in the grammar has nothing said about it', () => {
  const good = icon(`<path d="M4 4h16" ${LINE}/>\n<rect x="7" y="7" width="5" height="9" rx="0.75"/>`)
  assert.deepEqual(check('sidebar-open', good, META), [])
})

test('every icon in svg/ is in the grammar, and each has its meta entry', () => {
  const icons = load()
  assert.ok(icons.length >= 9)
  for (const item of icons) assert.ok(item.meta.family, item.name)
})

test('a name is exported as its PascalCase, and no two icons share one', () => {
  assert.equal(exportName('play'), 'Play')
  assert.equal(exportName('sidebar-right-open'), 'SidebarRightOpen')
  assert.equal(exportName('volume-2'), 'Volume2')
  const exported = load().map((item) => exportName(item.name))
  assert.equal(new Set(exported).size, exported.length)
})

test('a source reads as a tree of shapes', () => {
  const [root] = parse(icon('<g><path d="M1 1"/></g>\n<rect x="1" y="2" width="3" height="4"/>'))
  assert.equal(root.tag, 'svg')
  assert.deepEqual(root.children.map((node) => node.tag), ['g', 'rect'])
  assert.equal(root.children[0].children[0].attrs.d, 'M1 1')
})
