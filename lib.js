// Shared by both pages: draws an icon, and the debug grid under it.
const BOX = 24
// The margin an icon keeps inside its box, in units
const MARGIN = 3.25
const NS = 'http://www.w3.org/2000/svg'

function iconSvg(name, size) {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', `0 0 ${BOX} ${BOX}`)
  svg.setAttribute('fill', 'currentColor')
  if (size) {
    svg.setAttribute('width', size)
    svg.setAttribute('height', size)
  }
  svg.innerHTML = window.MITTE_ICONS[name] || ''
  return svg
}

// The grid an icon is checked against: a line per unit, the box's two
// middles, its diagonals, the live area inside the margin and the circle
// a round icon fills
function guidesSvg() {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', `0 0 ${BOX} ${BOX}`)
  svg.setAttribute('class', 'guides')
  let lines = ''
  for (let i = 0; i <= BOX; i++) {
    lines += `<path d="M${i} 0V${BOX}M0 ${i}H${BOX}"/>`
  }
  const live = BOX - MARGIN * 2
  svg.innerHTML = `
    <g fill="none" vector-effect="non-scaling-stroke">
      <g stroke="var(--grid)" stroke-width="1">${lines}</g>
      <g stroke="var(--guide)" stroke-width="1">
        <path d="M12 0V24M0 12H24M0 0L24 24M24 0L0 24" stroke-dasharray="4 4"/>
        <rect x="${MARGIN}" y="${MARGIN}" width="${live}" height="${live}"/>
        <circle cx="12" cy="12" r="${live / 2}"/>
      </g>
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

// What the drawing covers, strokes included, in units of the box
function inkBox(svg) {
  let box = null
  for (const shape of svg.querySelectorAll('path, rect, circle, ellipse, line, polygon, polyline')) {
    const b = shape.getBBox({ stroke: true })
    // Browsers without the stroke option: grow the fill box by half the stroke
    const grow = hasStrokeBox ? 0 : (parseFloat(getComputedStyle(shape).strokeWidth) || 0) / 2
    const stroked = getComputedStyle(shape).stroke !== 'none'
    const g = stroked ? grow : 0
    const next = { x1: b.x - g, y1: b.y - g, x2: b.x + b.width + g, y2: b.y + b.height + g }
    box = box
      ? { x1: Math.min(box.x1, next.x1), y1: Math.min(box.y1, next.y1), x2: Math.max(box.x2, next.x2), y2: Math.max(box.y2, next.y2) }
      : next
  }
  return box
}

const hasStrokeBox = (() => {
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
