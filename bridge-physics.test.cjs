const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { runInNewContext } = require('node:vm')

const blocked = runInNewContext(`${readFileSync(`${__dirname}/bridge-physics.js`, 'utf8')}; bridgeDoorIsBlocked`)
const { levels, unbalanced, pivot } = runInNewContext(`${readFileSync(`${__dirname}/bridge-physics.js`, 'utf8')}
  ;({ levels: crossingLevels, unbalanced: unbalancedBridgePieces, pivot: bridgeFallPivot })`)

function warmup(index, weights) {
  const level = levels[index]
  const pillarTops = level.pillarTops.map(top => top === null ? null : top + level.skyRows)
  const beam = { cells: [1, 2, 3, 4].map(x => ({ x, y: 3 })) }
  return { beam, pillarTops, failed: unbalanced({ pieces: [beam], pillarTops, width: pillarTops.length, height: 9, weights }) }
}

test('the first warm-up beam is stable across both banks for every Pip position', () => {
  for (const x of [1, 2, 3, 4]) assert.equal(warmup(0, [{ x, y: 3, weight: 1 }]).failed.length, 0)
  const { beam, pillarTops } = warmup(0, [])
  assert.equal(blocked([beam], 5, pillarTops[5]), false)
})

test('the second warm-up needs a counterweight to cross its two-square overhang', () => {
  assert.equal(warmup(1, []).failed.length, 0)
  for (const x of [1, 2]) assert.equal(warmup(1, [{ x, y: 3, weight: 1 }]).failed.length, 0)
  for (const x of [3, 4]) assert.equal(warmup(1, [{ x, y: 3, weight: 1 }]).failed.length, 1)
  for (const x of [1, 2, 3, 4]) {
    assert.equal(warmup(1, [{ x, y: 3, weight: 1 }, { x: 1, y: 3, weight: 2 }]).failed.length, 0)
  }
})

test('the loaded overhang tips around the edge nearest the chasm', () => {
  const { beam, pillarTops } = warmup(1, [])
  const motion = pivot(beam, [beam], pillarTops, [{ x: 3, y: 3, weight: 1 }])
  assert.equal(motion.direction, 1)
  assert.equal(motion.x, 3)
  assert.equal(motion.y, 4)
})

test('the exit is blocked by pieces over its landing, including higher stacked pieces', () => {
  assert.equal(blocked([{ cells: [{ x: 9, y: 5 }] }], 9, 6), true)
  assert.equal(blocked([{ cells: [{ x: 9, y: 3 }] }], 9, 6), true)
  assert.equal(blocked([{ cells: [{ x: 8, y: 5 }] }], 9, 6), false)
  assert.equal(blocked([{ cells: null }], 9, 6), false)
})

test('removing an obstruction clears the door and the entrance uses its own height', () => {
  const piece = { cells: [{ x: 0, y: 6 }] }
  assert.equal(blocked([piece], 0, 7), true)
  assert.equal(blocked([piece], 9, 6), false)
  piece.cells = null
  assert.equal(blocked([piece], 0, 7), false)
})
