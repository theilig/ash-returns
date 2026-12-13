const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { runInNewContext } = require('node:vm')
const { buildBoxRoomModel, analyzeDeductions } = require('./box-room-analysis.cjs')

const { rules, evaluate } = runInNewContext(`${readFileSync(`${__dirname}/box-room.js`, 'utf8')}
  ;({ rules: boxRoomRules, evaluate: evaluateBoxRoom })`)
const state = occupied => Object.fromEntries(rules.map(rule => [rule.id, occupied.includes(rule.id)]))
const solution = ['A1', 'A2', 'A4', 'B2', 'C2', 'C3', 'D1', 'D4']
const truth = (id, occupied) => evaluate(state(occupied)).find(box => box.id === id).truth

test('the 16-box puzzle has exactly one consistent arrangement', () => {
  assert.equal(rules.length, 16)
  assert.equal(new Set(rules.map(rule => rule.id)).size, 16)
  const solutions = []
  for (let mask = 0; mask < 2 ** rules.length; mask++) {
    const cats = Object.fromEntries(rules.map((rule, index) => [rule.id, Boolean(mask & (1 << index))]))
    if (evaluate(cats).every(result => result.matches)) {
      solutions.push(Object.keys(cats).filter(id => cats[id]))
    }
  }
  assert.deepEqual(solutions, [solution])
})

test('self-counting clues include their own crate and use the correct row or column', () => {
  assert.equal(truth('A1', ['A1', 'B1']), true)
  assert.equal(truth('A1', ['A1', 'A2']), false)
  assert.equal(truth('D1', ['D1', 'D4']), true)
  assert.equal(truth('D1', ['D1', 'C1']), false)
  const emptyD1 = evaluate(state(['D2', 'D4'])).find(box => box.id === 'D1')
  assert.equal(emptyD1.truth, true)
  assert.equal(emptyD1.matches, false)
})

test('the revised clues distinguish empty crates from occupied crates', () => {
  assert.equal(truth('B1', []), true)
  assert.equal(truth('B1', ['A1']), false)
  assert.equal(truth('B3', []), true)
  assert.equal(truth('B3', ['A2']), false)
  assert.equal(truth('D3', []), true)
  for (const occupied of [['A3'], ['C2'], ['A3', 'C2']]) {
    assert.equal(truth('D3', occupied), false)
  }
})

test('B2 uses a strict column comparison and C2 includes itself in row C', () => {
  assert.equal(truth('B2', ['A2']), true)
  assert.equal(truth('B2', ['A2', 'A3']), false)
  assert.equal(truth('B2', ['A2', 'B2', 'A3']), true)
  assert.equal(truth('C2', ['C1', 'D1']), true)
  assert.equal(truth('C2', ['C1', 'C2', 'D1']), false)
  assert.equal(truth('C2', []), true)
})

test('pair and trio clues distinguish exactly-one, exactly-two, and matching states', () => {
  assert.equal(truth('A2', []), true)
  assert.equal(truth('A2', ['D2']), false)
  assert.equal(truth('A2', ['D2', 'B3']), true)
  assert.equal(truth('D2', ['C3', 'C1']), true)
  assert.equal(truth('D2', ['C1']), false)
  assert.equal(truth('C3', ['B4']), true)
  assert.equal(truth('C3', ['B4', 'A1']), false)
  assert.equal(truth('A4', ['C3']), true)
  assert.equal(truth('A4', ['C3', 'B4', 'A3']), false)
  assert.equal(truth('B4', ['B3', 'A3']), true)
  assert.equal(truth('B4', ['B3', 'A3', 'C3']), false)
  assert.equal(truth('D4', ['A4']), true)
  assert.equal(truth('D4', ['C1', 'A4', 'D2']), false)
})

test('green means agreement, including an empty box with a false statement', () => {
  const cats = state(solution)
  assert.ok(evaluate(cats).every(box => box.matches))
  const c = evaluate(cats).find(box => box.id === 'A3')
  assert.equal(c.truth, false)
  assert.equal(c.matches, true)
  cats.A1 = false
  for (const id of ['C1', 'C3']) {
    assert.equal(evaluate(cats).find(box => box.id === id).matches, false)
  }
  assert.ok(evaluate(state([])).some(box => !box.matches))
})

test('difficulty starts with three two-clue deductions and needs three-clue connections to finish', () => {
  const model = buildBoxRoomModel(rules)
  assert.equal(model.solutions.length, 1)
  assert.equal(analyzeDeductions(model, 1).settled, 0)
  const pairs = analyzeDeductions(model, 2)
  assert.deepEqual(pairs.rounds.map(round => round.length), [3, 1])
  assert.ok(pairs.rounds[0].every(deduction => deduction.clues.length === 2))
  const triples = analyzeDeductions(model, 3)
  assert.equal(triples.settled, 16)
  assert.deepEqual(triples.rounds.map(round => round.length), [3, 2, 1, 4, 4, 2])
  for (const deduction of triples.rounds.flat()) {
    assert.equal(deduction.occupied, solution.includes(deduction.id))
  }
})

// Exercise the existing game's routing with the puzzle renderer isolated.
function gameSession(savedProgress, { legacy = false, stubRoute = false } = {}) {
  const elements = new Map()
  function element(selector) {
    if (!elements.has(selector)) elements.set(selector, { innerHTML: '', focus() {}, querySelector: element })
    return elements.get(selector)
  }
  const saves = new Map([[`ash-returns-progress-${legacy ? 'v2' : 'v3'}`, String(savedProgress)]])
  const rendered = []
  const context = {
    document: { querySelector: element },
    window: { scrollTo() {} },
    localStorage: { getItem: key => saves.get(key) ?? null, setItem: (key, value) => saves.set(key, value) },
    recoveryDoor(puzzle, message, solve) { rendered.push({ name: 'The Recovery Door', solve }) },
    fooCouncil(puzzle, message, solve) { rendered.push({ name: 'An Audience with Foo', solve }) },
    boxRoom(puzzle, message, solve) { rendered.push({ name: 'The Box Room', solve }) },
    stubRoute,
    observeRoute(name, solve) { rendered.push({ name, solve }) },
  }
  runInNewContext(`${readFileSync(`${__dirname}/game.js`, 'utf8')}
    if (stubRoute) barriers.forEach(barrier => {
      barrier.render = (puzzle, message, solve) => observeRoute(barrier.title, solve)
    })`, context)
  return { context, element, saves, rendered }
}

test('an old six-stage save reaches Box Room, then Foo, then the ending', () => {
  const game = gameSession(6, { legacy: true })
  game.context.play()
  assert.equal(game.rendered.length, 1)
  assert.match(game.element('#scene').innerHTML, /The Box Room/)
  game.rendered[0].solve()
  assert.equal(game.saves.get('ash-returns-progress-v3'), '4')
  game.element('#next').onclick()
  assert.equal(game.rendered[1].name, 'An Audience with Foo')
  game.rendered[1].solve()
  assert.equal(game.saves.get('ash-returns-progress-v3'), '5')
  game.element('#next').onclick()
  assert.match(game.element('#scene').innerHTML, /Access granted/)
})

test('the main route contains exactly the requested five puzzles in order', () => {
  const game = gameSession(0, { stubRoute: true })
  game.context.play()
  for (let i = 0; i < 5; i++) {
    game.rendered[i].solve()
    game.element('#next').onclick()
  }
  assert.deepEqual(game.rendered.map(puzzle => puzzle.name), [
    'The Pawprint Gate', 'The Counterweight Crossing', 'The Recovery Door', 'The Box Room', 'An Audience with Foo',
  ])
  assert.equal(game.saves.get('ash-returns-progress-v3'), '5')
  assert.match(game.element('#scene').innerHTML, /Access granted/)
})

test('all legacy checkpoints migrate to the completed prefix of the new route', () => {
  const expected = [0, 1, 2, 2, 2, 3, 3, 5]
  const names = ['The Pawprint Gate', 'The Counterweight Crossing', 'The Recovery Door', 'The Box Room', 'An Audience with Foo']
  expected.forEach((progress, oldProgress) => {
    const game = gameSession(oldProgress, { legacy: true, stubRoute: true })
    game.context.play()
    if (progress === 5) assert.match(game.element('#scene').innerHTML, /Access granted/)
    else assert.equal(game.rendered[0].name, names[progress])
  })
})

test('the welcome shortcut launches practice without changing saved progress', () => {
  const game = gameSession(2)
  game.element('#practice-boxes').onclick()
  assert.equal(game.rendered.length, 1)
  game.rendered[0].solve()
  assert.equal(game.saves.get('ash-returns-progress-v3'), '2')
  game.element('#next').onclick()
  assert.match(game.element('#scene').innerHTML, /Try the Box Room/)
})

test('the standalone edition embeds the current puzzle and has no external scripts', () => {
  const html = readFileSync(`${__dirname}/Ash Returns.html`, 'utf8')
  assert.ok(html.includes(readFileSync(`${__dirname}/box-room.js`, 'utf8')))
  assert.doesNotMatch(html, /<script\b[^>]*\bsrc=/i)
})
