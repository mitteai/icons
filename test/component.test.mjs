import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createElement, createRef } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as set from '../dist/index.js'
import { Icon, icons, names } from '../dist/all.js'

const html = (component, props) => renderToStaticMarkup(createElement(component, props))
const sources = readdirSync(new URL('../svg', import.meta.url)).map((file) => file.slice(0, -4))

test('an icon is 24 px, the current color, and decoration until it is named', () => {
  const markup = html(set.Play)
  assert.match(markup, /^<svg /)
  assert.match(markup, /viewBox="0 0 24 24"/)
  assert.match(markup, /width="24" height="24"/)
  assert.match(markup, /fill="currentColor"/)
  assert.match(markup, /aria-hidden="true"/)
  assert.match(markup, /data-icon="play"/)
  assert.doesNotMatch(markup, /role=|<title>|style=/)
})

test('size is a number of px or any CSS length', () => {
  assert.match(html(set.Play, { size: 16 }), /width="16" height="16"/)
  assert.match(html(set.Play, { size: '1em' }), /width="1em" height="1em"/)
})

test('a title names the icon for a screen reader', () => {
  const markup = html(set.Play, { title: 'Play' })
  assert.match(markup, /role="img"/)
  assert.match(markup, /<title>Play<\/title>/)
  assert.doesNotMatch(markup, /aria-hidden/)
})

test('a class, a style and any other prop reach the svg, and the ref is forwarded', () => {
  const markup = html(set.Play, { className: 'a b', style: { opacity: 0.5 }, 'data-test': 'x', id: 'p' })
  assert.match(markup, /class="a b"/)
  assert.match(markup, /style="opacity:0.5"/)
  assert.match(markup, /data-test="x"/)
  assert.match(markup, /id="p"/)
  assert.equal(set.Play.$$typeof, Symbol.for('react.forward_ref'))
  assert.equal(set.Play.displayName, 'Play')
  // a ref object is accepted without a warning or a throw
  html(set.Play, { ref: createRef() })
})

test('a line is 1.5 units at 16 px and over, and a pixel wide under it', () => {
  for (const size of [16, 20, 24, 48]) {
    assert.match(html(set.Fullscreen, { size }), /stroke-width="1.5"/)
  }
  assert.match(html(set.Fullscreen, { size: 12 }), /stroke-width="2"/)
  assert.match(html(set.Fullscreen, { size: 14 }), /stroke-width="1.7142857142857142"/)
  // a CSS length says nothing about pixels: the weight stays
  assert.match(html(set.Fullscreen, { size: '0.5em' }), /stroke-width="1.5"/)
})

test('a solid part never changes with the size', () => {
  const small = html(set.Pause, { size: 12 })
  const large = html(set.Pause, { size: 24 })
  assert.doesNotMatch(small, /stroke-width/)
  assert.equal(small.replace(/width="12" height="12"/, ''), large.replace(/width="24" height="24"/, ''))
})

test('the main entry has one export per source and never reaches the by-name map', () => {
  const index = readFileSync(new URL('../dist/index.js', import.meta.url), 'utf8')
  assert.doesNotMatch(index, /all\.js/)
  assert.equal(Object.keys(set).length, sources.length)
  for (const file of readdirSync(new URL('../dist/icons', import.meta.url))) {
    const module = readFileSync(new URL(`../dist/icons/${file}`, import.meta.url), 'utf8')
    assert.doesNotMatch(module, /all\.js|index\.js/)
  }
})

test('icons by name: every source is there, and an unknown name draws nothing', () => {
  assert.deepEqual([...names].sort(), [...sources].sort())
  assert.equal(icons.play, set.Play)
  assert.match(html(Icon, { name: 'sidebar-open', size: 16 }), /data-icon="sidebar-open".*|width="16"/)
  assert.equal(html(Icon, { name: 'no-such-icon' }), '')
})
