const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { runInNewContext } = require('node:vm')

const { makeSheet, format, clues } = runInNewContext(`${readFileSync(`${__dirname}/recovery-door.js`, 'utf8')}
  ;({ makeSheet: makeRecoverySheet, format: formatRecoveryLetter, clues: recoveryClues })`)

test('all answer letters are uppercase, including multiword answers', () => {
  const { answers } = makeSheet()
  answers.forEach((cells, index) => {
    const expected = clues[index][0].toUpperCase()
    assert.equal(cells.map(cell => format(cell.char, cell.initial)).join(''), expected)
    assert.equal(cells.filter(cell => cell.initial).length, 1)
  })
})

test('shuffled riddle letters inherit capitalization from their linked clue positions', () => {
  for (let attempt = 0; attempt < 25; attempt++) {
    const { answers, riddle } = makeSheet()
    const partners = new Map(answers.flat().filter(cell => cell.number).map(cell => [cell.number, cell]))
    for (const cell of riddle) {
      if (cell.number) {
        const partner = partners.get(cell.number)
        assert.ok(partner)
        assert.equal(cell.char, partner.char)
        assert.equal(cell.initial, partner.initial)
        assert.equal(format(cell.char, cell.initial), format(partner.char, partner.initial))
      } else {
        assert.equal(cell.initial, false)
        assert.equal(format(cell.char, cell.initial), cell.char.toUpperCase())
      }
    }
  }
})

test('typed letters are uppercase regardless of input case or position', () => {
  assert.equal(format('r', true), 'R')
  assert.equal(format('R', false), 'R')
  assert.equal(format('r', false), 'R')
  assert.equal(format('', true), '')
  assert.equal(format('', false), '')
})

test('only the requested starting letters are revealed on every shuffle', () => {
  for (let attempt = 0; attempt < 25; attempt++) {
    const { riddle, answers } = makeSheet()
    const text = riddle.map(cell => cell.char).join('')
    const expected = [['MAY', 0], ['RELY', 3], ['FORM', 3], ['AND', 0], ['WHAT', 0], ['AM', 1]]
      .map(([word, offset]) => new RegExp(`\\b${word}\\b`).exec(text).index + offset)
    const givenIndices = cells => Array.from(cells, (cell, index) => !cell.number && /[A-Z]/.test(cell.char) ? index : -1).filter(index => index >= 0)
    assert.deepEqual(givenIndices(riddle), expected)
    assert.deepEqual(Array.from(answers, givenIndices), [[1], [], [8], [5], [2], [], [], [], [], []])
    const linkedAnswers = answers.flat().filter(cell => cell.number)
    assert.equal(linkedAnswers.length, riddle.filter(cell => cell.number).length)
    assert.equal(new Set(linkedAnswers.map(cell => cell.number)).size, linkedAnswers.length)
  }
})
