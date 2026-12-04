// Shared by the two pages: the theme, the top bar, an icon's drawing and
// the debug grid under it.
const BOX = 24
// The margin an icon keeps inside its box, in units: the live area is
// 3.25 to 20.75
const MARGIN = 3.25
// Under this size a 1.5 unit line is thinner than a pixel
const SMALL = 16
const NS = 'http://www.w3.org/2000/svg'
const SET = window.MITTE_ICONS
const ICONS = SET.icons
const NAMES = Object.keys(ICONS)
const FAMILIES = ['machine', 'transport', 'files', 'actions', 'arrows', 'tools', 'assistant', 'people']

const MARK = `<svg viewBox="0 0 147 147" fill="none"><path fill="currentColor" d="M77.224 108.624c-.891 4.577-6.452 4.884-7.565.31-.124-.508-.536-2.316-1.236-5.425-1.258-5.587-3.465-11.083-6.919-15.313-3.996-4.898-9.633-7.966-15.493-9.35-1.058-.251-2.8-.63-5.228-1.14-2.306-.483-4.084-2.255-3.74-4.97.29-2.276 1.892-3.34 3.854-3.692 2.973-.534 4.486-.806 4.541-.818a28.844 28.844 0 0 0 10.372-4.293c3.198-2.125 5.944-5.014 8.237-8.667 1.958-3.12 3.217-6.956 4.015-10.606l1.601-7.31c.805-3.68 5.08-4.616 6.993-1.353.276.47.547 1.309.813 2.514 1.221 5.52 2.46 11.14 5.17 15.994 3.171 5.677 7.772 9.663 13.803 11.958 3.202 1.217 6.059 1.712 10.004 2.574 2.465.536 3.783 2.63 3.521 5.278-.213 2.145-1.829 3.032-3.594 3.323a101.64 101.64 0 0 0-4.552.848c-11.025 2.365-19.507 10.173-22.766 22.048-.588 2.148-1.199 4.845-1.83 8.09Z"/><rect width="137" height="137" x="5" y="5" stroke="currentColor" stroke-width="10" rx="40"/></svg>`

// What the viewer set, kept between visits. A link can force the theme
const settings = {
  theme: new URLSearchParams(location.search).get('theme') || localStorage.getItem('theme') || 'light',
  size: Number(localStorage.getItem('size')) || 16,
  // Unset until the viewer picks: the list starts without the grid, an
  // icon's page with it
  grid: localStorage.getItem('grid') ? localStorage.getItem('grid') === 'on' : null,
}
document.documentElement.dataset.theme = settings.theme

function keep(key, value) {
  settings[key] = value
  localStorage.setItem(key, key === 'grid' ? (value ? 'on' : 'off') : value)
  document.dispatchEvent(new CustomEvent('settings', { detail: key }))
}

// An icon's markup, with a line kept at a pixel or more when it is small
function markup(name, size) {
  const svg = ICONS[name]?.svg || ''
  if (typeof size !== 'number' || size >= SMALL) return svg
  return svg.replaceAll('stroke-width="1.5"', `stroke-width="${BOX / size}"`)
}

function iconSvg(name, size) {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', `0 0 ${BOX} ${BOX}`)
  svg.setAttribute('fill', 'currentColor')
  svg.dataset.icon = name
  if (size) {
    svg.setAttribute('width', size)
    svg.setAttribute('height', size)
  }
  svg.innerHTML = markup(name, size)
  return svg
}

// The grid an icon is checked against: a hairline per unit, and in blue
// the box's two middles, its diagonals, the live area inside the margin
// and the circle a round icon fills
function guidesSvg() {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', `0 0 ${BOX} ${BOX}`)
  svg.setAttribute('class', 'guides')
  let units = ''
  for (let i = 0; i <= BOX; i++) units += `M${i} 0V${BOX}M0 ${i}H${BOX}`
  const live = BOX - MARGIN * 2
  svg.innerHTML = `
    <g fill="none" stroke-width="1">
      <path class="unit" d="${units}"/>
      <path class="guide" d="M12 0V24M0 12H24M0 0L24 24M24 0L0 24" stroke-dasharray="3 3"/>
      <rect class="guide" x="${MARGIN}" y="${MARGIN}" width="${live}" height="${live}"/>
      <circle class="guide" cx="12" cy="12" r="${live / 2}"/>
    </g>`
  for (const shape of svg.querySelectorAll('path, rect, circle')) {
    shape.setAttribute('vector-effect', 'non-scaling-stroke')
  }
  return svg
}

// An icon over its grid, `size` px square
function canvas(name, size) {
  const el = document.createElement('div')
  el.className = 'canvas'
  el.style.width = el.style.height = `${size}px`
  el.append(guidesSvg(), iconSvg(name))
  return el
}

// What the drawing covers, lines included, in units of the box
function inkBox(svg) {
  let box = null
  for (const shape of svg.querySelectorAll('path, rect, circle, ellipse, line, polygon, polyline')) {
    const b = shape.getBBox({ stroke: true })
    const stroked = getComputedStyle(shape).stroke !== 'none'
    // A browser without the stroke option: grow the box by half the line
    const grow = stroked && !HAS_STROKE_BOX ? (parseFloat(getComputedStyle(shape).strokeWidth) || 0) / 2 : 0
    const next = { x1: b.x - grow, y1: b.y - grow, x2: b.x + b.width + grow, y2: b.y + b.height + grow }
    box = box
      ? { x1: Math.min(box.x1, next.x1), y1: Math.min(box.y1, next.y1), x2: Math.max(box.x2, next.x2), y2: Math.max(box.y2, next.y2) }
      : next
  }
  return box
}

const HAS_STROKE_BOX = (() => {
  try {
    const svg = document.createElementNS(NS, 'svg')
    const path = document.createElementNS(NS, 'path')
    path.setAttribute('d', 'M0 0H10')
    path.setAttribute('stroke', '#000')
    path.setAttribute('stroke-width', '4')
    svg.append(path)
    document.documentElement.append(svg)
    const tall = path.getBBox({ stroke: true }).height > 0
    svg.remove()
    return tall
  } catch (e) {
    return false
  }
})()

const round = (n) => Math.round(n * 100) / 100

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class') node.className = value
    else if (key === 'text') node.textContent = value
    else if (key === 'html') node.innerHTML = value
    else node.setAttribute(key, value)
  }
  node.append(...children.filter(Boolean))
  return node
}

// The top bar, the same on both pages. `crumb` is the icon's name on its
// page; `onSearch` puts the search field on the list
function mountBar(options = {}) {
  if (settings.grid === null) settings.grid = !!options.grid
  const bar = el('header', { class: 'bar' })
  const brand = el('a', { class: 'brand', href: 'index.html', html: `${MARK}<span>mitte icons</span>` })
  bar.append(brand)
  if (options.crumb) bar.append(el('span', { class: 'crumb', text: options.crumb }))
  bar.append(el('span', { class: 'meta dim', text: `${SET.version} · ${NAMES.length} icons` }))
  bar.append(el('span', { class: 'spacer' }))

  let search = null
  if (options.onSearch) {
    search = el('input', { type: 'search', placeholder: 'Search  /', 'aria-label': 'Search icons' })
    search.addEventListener('input', () => options.onSearch(search.value))
    bar.append(el('span', { class: 'search' }, search))
  }

  const sizes = el('span', { class: 'sizes' })
  for (const size of [16, 20, 24]) {
    const button = el('button', { text: String(size), title: `Draw icons at ${size} px` })
    button.dataset.size = size
    button.addEventListener('click', () => keep('size', size))
    sizes.append(button)
  }
  const grid = el('button', { text: 'Grid', title: 'Show the debug grid (g)' })
  grid.addEventListener('click', () => keep('grid', !settings.grid))
  const dark = el('button', { text: 'Dark', title: 'Dark ground (d)' })
  dark.addEventListener('click', toggleTheme)
  bar.append(sizes, grid, dark)
  bar.append(el('a', { class: 'link', href: 'https://github.com/mitteai/icons', text: 'GitHub' }))
  document.body.prepend(bar)

  paint()
  document.addEventListener('settings', paint)
  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const typing = event.target instanceof HTMLInputElement
    if (event.key === 'Escape' && typing) return event.target.blur()
    if (typing) return
    if (event.key === '/' && search) {
      event.preventDefault()
      search.focus()
    }
    if (event.key === 'g') keep('grid', !settings.grid)
    if (event.key === 'd') toggleTheme()
    if (event.key === '1') keep('size', 16)
    if (event.key === '2') keep('size', 20)
    if (event.key === '3') keep('size', 24)
  })

  function toggleTheme() {
    keep('theme', settings.theme === 'dark' ? 'light' : 'dark')
  }

  function paint() {
    document.documentElement.dataset.theme = settings.theme
    document.body.classList.toggle('plain', !settings.grid)
    grid.setAttribute('aria-pressed', settings.grid)
    dark.setAttribute('aria-pressed', settings.theme === 'dark')
    for (const button of sizes.children) button.setAttribute('aria-pressed', Number(button.dataset.size) === settings.size)
  }
}

// The icon a state pair shares a name with: favorite and favorite-on
function pairOf(name) {
  const other = name.endsWith('-on') ? name.slice(0, -3) : `${name}-on`
  return ICONS[other] ? other : null
}

function byFamily() {
  const groups = {}
  for (const name of NAMES) (groups[ICONS[name].family] ||= []).push(name)
  const known = FAMILIES.filter((family) => groups[family])
  const others = Object.keys(groups).filter((family) => !FAMILIES.includes(family)).sort()
  return [...known, ...others].map((family) => ({ family, names: groups[family] }))
}
