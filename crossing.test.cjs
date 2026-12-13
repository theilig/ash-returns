const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { runInNewContext } = require('node:vm')

// A small DOM adapter exercises the real event handlers without a browser.
function session({ manualAnimations = false } = {}) {
  const animations = []
  class Element {
    constructor(root) {
      this.root = root || this
      this.dataset = {}; this.attrs = {}; this.style = {}; this.children = []; this.queries = new Map()
      this.className = ''; this.isConnected = true
      this.classList = { add: name => { this.className += ` ${name}` } }
    }
    set innerHTML(value) { this.html = value; this.queries.clear(); this.children = [] }
    get innerHTML() { return this.html || '' }
    querySelector(selector) {
      if (!this.queries.has(selector)) {
        const child = new Element(this.root)
        child.parent = this
        this.queries.set(selector, child)
      }
      return this.queries.get(selector)
    }
    querySelectorAll(selector) {
      assert.equal(selector, '[data-tile]')
      return Array.from(this.root.innerHTML.matchAll(/data-tile="(\d+)"/g), match => {
        const tile = this.querySelector(`tile-${match[1]}`)
        tile.dataset.tile = Number(match[1])
        return tile
      })
    }
    append(child) {
      if (child.parent) child.parent.children = child.parent.children.filter(item => item !== child)
      this.children.push(child); child.parent = this
    }
    remove() { this.parent.children = this.parent.children.filter(child => child !== this) }
    setAttribute(key, value) { this.attrs[key] = value }
    focus() {}
    getBoundingClientRect() {
      if (this.dataset.tile === undefined) {
        const parent = this.parent?.getBoundingClientRect() ?? { left: 0, top: 0 }
        const left = parent.left + (this.style.left !== undefined ? parseFloat(this.style.left) : 4.5)
        const top = parent.top + (this.style.top !== undefined ? parseFloat(this.style.top) : -19.8)
        return { left, top, right: left + 31, bottom: top + 31, width: 31, height: 31 }
      }
      const columns = Number(this.root.innerHTML.match(/--columns: (\d+)/)[1])
      const left = (this.dataset.tile % columns) * 40
      const top = Math.floor(this.dataset.tile / columns) * 40
      return { left, top, right: left + 40, bottom: top + 40, width: 40, height: 40 }
    }
    animate(frames, options) {
      let finish
      const finished = manualAnimations ? new Promise(resolve => { finish = resolve }) : Promise.resolve()
      animations.push({ className: this.className, frames, options, finish })
      return { finished }
    }
  }
  const scene = new Element()
  const puzzle = new Element()
  const messages = []
  let completed = 0
  const context = {
    document: { querySelector: selector => selector === '#scene' ? scene : scene.querySelector(selector), createElement: () => new Element() },
    window: { scrollTo() {}, matchMedia: () => ({ matches: false }), getComputedStyle: () => ({ fontSize: '31px' }), innerHeight: 800 },
    localStorage: { getItem: () => null }, recoveryDoor() {}, boxRoom() {}, fooCouncil() {}, setTimeout,
  }
  const source = ['bridge-physics.js', 'game.js'].map(file => readFileSync(`${__dirname}/${file}`, 'utf8')).join('\n')
  const levels = runInNewContext(`${source}; crossingLevels`, context)
  const message = text => messages.push(text)
  const solve = () => completed++
  const tile = (x, y) => {
    const columns = Number(puzzle.innerHTML.match(/--columns: (\d+)/)[1])
    return puzzle.querySelector('.chasm-grid').querySelectorAll('[data-tile]')[y * columns + x]
  }
  return { context, levels, scene, puzzle, animations, messages, message, solve, tile, get completed() { return completed } }
}
const flush = () => new Promise(resolve => setImmediate(resolve))

test('arrow keys move Pip from anywhere on the page and stop controlling him after leaving', async () => {
  const s = session()
  s.context.renderCrossingLevel(s.puzzle, s.message, s.solve, s.levels[0], 0)
  let prevented = 0
  for (const key of ['ArrowRight', 'ArrowLeft']) {
    s.context.document.onkeydown({ key, target: s.scene, preventDefault() { prevented++ } })
    await flush()
    assert.match(s.tile(key === 'ArrowRight' ? 1 : 0, 4).attrs['aria-label'], /Pip/)
  }
  assert.equal(prevented, 2)
  s.context.home()
  assert.equal(s.context.document.onkeydown, null)
})

test('crossing levels advance immediately without transition screens or early completion', async () => {
  const s = session()
  s.scene.querySelector('.bridge-hints').innerHTML = 'Main puzzle hints'
  s.context.tetrominoCrossing(s.puzzle, s.message, s.solve)
  for (let level = 0; level < 2; level++) {
    assert.match(s.puzzle.innerHTML, new RegExp(`Level ${level + 1}`))
    const tray = s.puzzle.querySelector('.piece-tray')
    assert.equal(tray.children.length, 1)
    tray.children[0].onclick()
    s.tile(1, 3).onclick()
    if (level === 1) {
      s.puzzle.querySelector('.place-treat').onclick()
      s.tile(1, 3).onclick()
    }
    for (let step = 0; step < (level === 0 ? 5 : 6); step++) {
      s.puzzle.querySelector('.step-right').onclick()
      await flush()
    }
    assert.equal(s.completed, 0)
    assert.match(s.puzzle.innerHTML, new RegExp(`Level ${level + 2}`))
    assert.doesNotMatch(s.puzzle.innerHTML, /warm.up|next-crossing-level|crossing-level-complete/i)
  }
  assert.match(s.puzzle.innerHTML, /Level 3 · The crossing/)
  assert.equal(s.puzzle.querySelector('.piece-tray').children.length, 5)
  assert.equal(s.scene.querySelector('.bridge-hints').innerHTML, 'Main puzzle hints')
})

test('an unsupported crossing tips as a whole piece, falls off-screen, and can be retried', async () => {
  const s = session()
  s.context.renderCrossingLevel(s.puzzle, s.message, s.solve, s.levels[1], 1)
  const beam = s.puzzle.querySelector('.piece-tray').children[0]
  beam.onclick(); s.tile(1, 3).onclick()
  for (let step = 0; step < 3; step++) {
    s.puzzle.querySelector('.step-right').onclick()
    await flush()
  }
  const falls = s.animations.filter(animation => animation.className.includes('falling-bridge-piece'))
  assert.equal(falls.length, 2)
  assert.equal(falls[0].options.duration + falls[1].options.duration, 2200)
  assert.match(falls[0].frames[1].transform, /rotate\(35deg\)/)
  const drop = Number(falls[1].frames[1].transform.match(/, (\d+)px/)[1])
  assert.ok(drop > 800)
  assert.equal(beam.disabled, false)
  assert.equal(s.puzzle.children.length, 0, 'fall overlay is cleaned up')
  assert.equal(s.completed, 0)
  assert.match(s.messages.at(-1), /Pip jumped back/)
  s.puzzle.querySelector('.reset-crossing').onclick()
  assert.equal(s.puzzle.querySelector('.step-left').disabled, true)
})

test('Pip stays on the tipping beam until teetering finishes, then lands before the piece disappears', async () => {
  const s = session({ manualAnimations: true })
  s.context.renderCrossingLevel(s.puzzle, s.message, s.solve, s.levels[1], 1)
  const beam = s.puzzle.querySelector('.piece-tray').children[0]
  beam.onclick(); s.tile(1, 3).onclick()
  for (let step = 0; step < 3; step++) {
    s.puzzle.querySelector('.step-right').onclick()
    await flush()
  }
  const teeter = s.animations.find(animation => animation.className === 'falling-pip')
  const tilt = s.animations.find(animation => animation.className.includes('falling-bridge-piece'))
  assert.equal(teeter.options.duration, 1100)
  assert.match(s.tile(1, 3).className, /falling-source/)
  s.puzzle.querySelector('.piece-tray').ondragend()
  assert.match(s.tile(1, 3).className, /falling-source/, 'redraws during tipping keep the stationary copy hidden')
  assert.equal(s.animations.some(animation => animation.className === 'jumping-pip'), false)
  assert.match(s.tile(3, 3).attrs['aria-label'], /Pip/)
  assert.doesNotMatch(s.tile(0, 4).attrs['aria-label'], /Pip/)
  teeter.finish(); tilt.finish()
  await flush()
  const jump = s.animations.find(animation => animation.className === 'jumping-pip')
  assert.equal(jump.options.duration, 450)
  s.puzzle.querySelector('.piece-tray').ondragend()
  assert.match(s.tile(1, 3).className, /falling-source/, 'redraws during the fall keep the stationary copy hidden')
  assert.doesNotMatch(s.tile(0, 4).attrs['aria-label'], /Pip/)
  jump.finish()
  await flush()
  assert.match(s.tile(0, 4).attrs['aria-label'], /Pip/)
  assert.equal(beam.disabled, true, 'piece is still falling')
  s.animations.filter(animation => animation.className.includes('falling-bridge-piece')).at(-1).finish()
  await flush()
  assert.equal(beam.disabled, false)
  assert.equal(s.puzzle.children.length, 0)
})
