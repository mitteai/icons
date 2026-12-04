import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createStitches } from '@stitches/react'
import { Play } from '../dist/index.js'

// Tile (tile-css) builds an element by handing its tag to Stitches'
// `styled`: `View(Play).size(20).fg(c).element()` is
// `styled(Play, { width: 20, height: 20, color: c })`. Tile's own build
// does not load in plain Node, so the test goes through the same call.
const { styled } = createStitches()

test('Tile styles an icon as it styles an element: by class, with nothing to override', () => {
  const PlayIcon = styled(Play, {
    width: 20,
    height: 20,
    color: 'rgba(255, 255, 255, 0.75)',
    '&:hover': { color: 'rgba(255, 255, 255, 0.95)' },
  })

  const markup = renderToStaticMarkup(createElement(PlayIcon, { title: 'Play' }))
  assert.match(markup, /^<svg /)
  assert.match(markup, /class="[^"]+"/)
  assert.match(markup, /data-icon="play"/)
  assert.match(markup, /<title>Play<\/title>/)
  // Size and color are attributes, so the class wins; nothing is inline
  assert.doesNotMatch(markup, /style=/)
  assert.match(markup, /fill="currentColor"/)
})

test('a Tile variant and a css prop reach the icon', () => {
  const PlayIcon = styled(Play, { variants: { on: { true: { color: 'white' } } } })
  const plain = renderToStaticMarkup(createElement(PlayIcon))
  const lit = renderToStaticMarkup(createElement(PlayIcon, { on: true, css: { opacity: 0.5 } }))
  assert.notEqual(plain.match(/class="([^"]+)"/)[1], lit.match(/class="([^"]+)"/)[1])
  // the variant is Stitches' own: it is not passed down as an attribute
  assert.doesNotMatch(lit, / on=/)
})

test('a Tile parent sizes and colors the icons inside it', () => {
  const Button = styled('button', { color: 'white', '& svg': { width: 16, height: 16 } })
  const markup = renderToStaticMarkup(createElement(Button, null, createElement(Play)))
  assert.match(markup, /<button class="[^"]+"><svg /)
})
