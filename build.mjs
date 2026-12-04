// Checks every icon in svg/ against the set's grammar, then writes the
// React package (dist/) and the list the site's two pages draw from
// (icons.js). Plain Node, no dependency.
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('.', import.meta.url))

// The line weight every stroked part is drawn at, in units of the 24 box
export const WEIGHT = '1.5'
export const VIEW_BOX = '0 0 24 24'
// The largest a source may be, bytes
export const MAX_BYTES = 1500

const SHAPES = ['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'g']
const ROOT_ATTRIBUTES = ['xmlns', 'viewBox', 'fill']
const BANNED_ATTRIBUTES = ['transform', 'opacity', 'fill-opacity', 'stroke-opacity', 'mask', 'clip-path', 'filter', 'style', 'class', 'id']

// One source's markup as a tree: { tag, attrs, children }
export function parse(svg) {
  const root = { tag: '#root', attrs: {}, children: [] }
  const open = [root]
  const tags = /<\/([\w-]+)\s*>|<([\w-]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>|<[^>]*>/g

  for (const match of svg.matchAll(tags)) {
    const [whole, closing, tag, attributes, selfClosing] = match
    if (closing) {
      open.pop()
      continue
    }
    if (!tag) throw new Error(`cannot read ${whole.slice(0, 40)}`)

    const node = { tag, attrs: {}, children: [] }
    for (const attribute of attributes.matchAll(/([\w:-]+)="([^"]*)"/g)) {
      node.attrs[attribute[1]] = attribute[2]
    }
    open[open.length - 1].children.push(node)
    if (!selfClosing) open.push(node)
  }

  return root.children
}

// Why a source is not in the grammar; empty when it is
export function check(name, svg, meta) {
  const problems = []
  const say = (problem) => problems.push(problem)

  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) say('the file name is not kebab-case')
  if (Buffer.byteLength(svg) > MAX_BYTES) say(`the source is over ${MAX_BYTES} bytes`)
  if (/<(text|image|style|script|defs|linearGradient|radialGradient|mask|clipPath|filter|use)\b/.test(svg)) {
    say('only shapes are allowed: no text, image, style, script, gradient, mask, filter or use')
  }
  if (/\son[a-z]+="/.test(svg)) say('event attributes are not allowed')

  let nodes = []
  try {
    nodes = parse(svg)
  } catch (error) {
    say(error.message)
  }

  const root = nodes[0]
  if (nodes.length !== 1 || root?.tag !== 'svg') {
    say('the file is one <svg> element')
    return problems
  }
  if (root.attrs.viewBox !== VIEW_BOX) say(`the root's viewBox is "${VIEW_BOX}"`)
  if (root.attrs.fill !== 'currentColor') say('the root\'s fill is "currentColor"')
  for (const attribute of Object.keys(root.attrs)) {
    if (!ROOT_ATTRIBUTES.includes(attribute)) say(`the root has no ${attribute}`)
  }

  walk(root.children, (node) => {
    if (!SHAPES.includes(node.tag)) say(`<${node.tag}> is not a shape the set draws with`)
    for (const attribute of BANNED_ATTRIBUTES) {
      if (attribute in node.attrs) say(`${attribute} is not allowed (on <${node.tag}>)`)
    }
    for (const paint of ['fill', 'stroke']) {
      const value = node.attrs[paint]
      if (value !== undefined && value !== 'currentColor' && value !== 'none') {
        say(`${paint} is "currentColor" or "none", not "${value}"`)
      }
    }
    const stroked = node.attrs.stroke === 'currentColor'
    if (!stroked && ('stroke-width' in node.attrs)) say('stroke-width without a stroke')
    if (!stroked) return
    if (node.attrs['stroke-width'] !== WEIGHT) say(`a line is ${WEIGHT} units wide, not "${node.attrs['stroke-width']}"`)
    if (node.attrs['stroke-linecap'] !== 'round') say('a line has round ends (stroke-linecap="round")')
    if (node.attrs['stroke-linejoin'] !== 'round') say('a line has round joins (stroke-linejoin="round")')
  })

  if (!meta) say('no entry in meta.json')
  else if (!meta.family) say('its meta.json entry has no family')

  return problems
}

function walk(nodes, visit) {
  for (const node of nodes) {
    visit(node)
    walk(node.children, visit)
  }
}

// The name a component is exported under: play-circle is PlayCircle
export function exportName(name) {
  return name.replace(/(^|-)([a-z0-9])/g, (_, __, letter) => letter.toUpperCase())
}

// An attribute as React spells it: stroke-width is strokeWidth
function prop(attribute) {
  return attribute.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())
}

// A node as the component draws it: [tag, props, children]
function compile(node) {
  const props = {}
  for (const [attribute, value] of Object.entries(node.attrs)) props[prop(attribute)] = value
  const children = node.children.map(compile)
  return children.length ? [node.tag, props, children] : [node.tag, props]
}

// What is inside a source's <svg>, for the site
function inner(svg) {
  return svg.replace(/^[\s\S]*?<svg[^>]*>\n?/, '').replace(/\s*<\/svg>\s*$/, '')
}

// Every source, checked. Throws with every problem found
export function load(dir = join(ROOT, 'svg'), metaPath = join(ROOT, 'meta.json')) {
  const meta = JSON.parse(readFileSync(metaPath, 'utf8'))
  const icons = []
  const problems = []

  for (const file of readdirSync(dir).sort()) {
    if (!file.endsWith('.svg')) {
      problems.push(`svg/${file}: only .svg files live here`)
      continue
    }
    const name = file.slice(0, -4)
    const svg = readFileSync(join(dir, file), 'utf8')
    for (const problem of check(name, svg, meta[name])) problems.push(`svg/${file}: ${problem}`)
    icons.push({ name, svg, meta: meta[name] || {}, bytes: statSync(join(dir, file)).size })
  }

  const names = icons.map((icon) => icon.name)
  for (const name of Object.keys(meta)) {
    if (!names.includes(name)) problems.push(`meta.json: "${name}" has no svg/${name}.svg`)
  }

  // A Lucide name leads to one icon
  const claimed = {}
  for (const icon of icons) {
    for (const lucide of icon.meta.replaces || []) {
      if (claimed[lucide]) problems.push(`meta.json: "${lucide}" is replaced by both ${claimed[lucide]} and ${icon.name}`)
      claimed[lucide] = icon.name
    }
  }

  if (problems.length) throw new Error(`${problems.length} problem(s):\n  ${problems.join('\n  ')}`)
  return icons
}

const CREATE = `import { createElement, forwardRef } from 'react'

// Under this size a ${WEIGHT} unit line is thinner than a pixel
const SMALL = 16

// A node of an icon, drawn: [tag, props, children]
function draw(node, weight, key) {
  const [tag, props, children] = node
  const thin = weight && props.strokeWidth
  return createElement(
    tag,
    thin ? { ...props, strokeWidth: weight, key } : { ...props, key },
    children ? children.map((child, index) => draw(child, weight, index)) : undefined
  )
}

// An icon's component. Size is the width and height (a number is px);
// title names it for a screen reader, and without one it is decoration.
// Every other prop goes to the <svg>, so a class can size and color it.
export function createIcon(name, displayName, nodes) {
  const Icon = forwardRef(function Icon(props, ref) {
    const { size = 24, title, ...rest } = props
    // A line is kept at a pixel or more when the icon is drawn small
    const weight = typeof size === 'number' && size < SMALL ? 24 / size : undefined

    return createElement(
      'svg',
      {
        ref,
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: '${VIEW_BOX}',
        width: size,
        height: size,
        fill: 'currentColor',
        role: title ? 'img' : undefined,
        'aria-hidden': title ? undefined : true,
        'data-icon': name,
        ...rest,
      },
      title ? createElement('title', { key: 'title' }, title) : null,
      nodes.map((node, index) => draw(node, weight, index))
    )
  })

  Icon.displayName = displayName
  return Icon
}
`

const TYPES = `import type { ForwardRefExoticComponent, RefAttributes, SVGProps } from 'react'

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'ref'> {
  /** Width and height. A number is px. Default 24 */
  size?: number | string
  /** An accessible name. Without it the icon is decoration (aria-hidden) */
  title?: string
}

export type IconComponent = ForwardRefExoticComponent<IconProps & RefAttributes<SVGSVGElement>>
`

// Writes dist/ (the package) and icons.js (the site's data)
export function build() {
  const icons = load()
  const version = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version
  const dist = join(ROOT, 'dist')

  rmSync(dist, { recursive: true, force: true })
  mkdirSync(join(dist, 'icons'), { recursive: true })
  writeFileSync(join(dist, 'create.js'), CREATE)
  writeFileSync(join(dist, 'types.d.ts'), TYPES)

  for (const icon of icons) {
    const exported = exportName(icon.name)
    const nodes = parse(icon.svg)[0].children.map(compile)
    writeFileSync(
      join(dist, 'icons', `${icon.name}.js`),
      `import { createIcon } from '../create.js'\n\nexport const ${exported} = /*#__PURE__*/ createIcon('${icon.name}', '${exported}', ${JSON.stringify(nodes)})\n`
    )
  }

  // The main entry: one export per icon, so a bundler keeps what is imported
  const exportLines = icons.map((icon) => `export { ${exportName(icon.name)} } from './icons/${icon.name}.js'`)
  writeFileSync(join(dist, 'index.js'), exportLines.join('\n') + '\n')
  writeFileSync(
    join(dist, 'index.d.ts'),
    `import type { IconComponent } from './types.js'\n\nexport type { IconComponent, IconProps } from './types.js'\n\n` +
      icons.map((icon) => `export declare const ${exportName(icon.name)}: IconComponent`).join('\n') +
      '\n'
  )

  // Icons by name, a separate entry: importing it brings every icon
  const importLines = icons.map((icon) => `import { ${exportName(icon.name)} } from './icons/${icon.name}.js'`)
  const mapLines = icons.map((icon) => `  '${icon.name}': ${exportName(icon.name)},`)
  writeFileSync(
    join(dist, 'all.js'),
    `import { createElement, forwardRef } from 'react'\n${importLines.join('\n')}\n\n` +
      `export const icons = {\n${mapLines.join('\n')}\n}\n\n` +
      `export const names = Object.keys(icons)\n\n` +
      `// The icon of that name; nothing for a name the set does not have\n` +
      `export const Icon = forwardRef(function Icon(props, ref) {\n` +
      `  const { name, ...rest } = props\n` +
      `  const Named = icons[name]\n` +
      `  return Named ? createElement(Named, { ...rest, ref }) : null\n` +
      `})\n`
  )
  const union = icons.map((icon) => `'${icon.name}'`).join(' | ')
  writeFileSync(
    join(dist, 'all.d.ts'),
    `import type { ForwardRefExoticComponent, RefAttributes } from 'react'\nimport type { IconComponent, IconProps } from './types.js'\n\n` +
      `export type IconName = ${union}\n\n` +
      `export declare const icons: Record<IconName, IconComponent>\n` +
      `export declare const names: IconName[]\n` +
      `export declare const Icon: ForwardRefExoticComponent<IconProps & { name: IconName | (string & {}) } & RefAttributes<SVGSVGElement>>\n`
  )

  const site = {}
  for (const icon of icons) {
    site[icon.name] = { svg: inner(icon.svg), bytes: icon.bytes, export: exportName(icon.name), ...icon.meta }
  }
  writeFileSync(
    join(ROOT, 'icons.js'),
    `window.MITTE_ICONS = ${JSON.stringify({ version, icons: site }, null, 2)}\n`
  )

  return icons
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const icons = build()
    console.log(`${icons.length} icons`)
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
