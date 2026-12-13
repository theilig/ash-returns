const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { runInNewContext } = require('node:vm')

const { catLine, translateCat, fooDialogue, catMistranslations } = runInNewContext(
  readFileSync(`${__dirname}/foo-council.js`, 'utf8') +
  '\n;({ catLine, translateCat, fooDialogue, catMistranslations })'
)

test('all 62 short player phrases have distinct, stable translations with matching word counts', () => {
  const translations = new Set()
  function check(pattern) {
    if (pattern) {
      const words = catLine(pattern).split(' ')
      const english = translateCat(words)
      assert.ok(english, `Missing translation for ${pattern}`)
      assert.equal(english.split(/\s+/).length, pattern.length, pattern)
      assert.equal(translateCat(words), english)
      assert.ok(!translations.has(english), `Repeated translation: ${english}`)
      translations.add(english)
    }
    if (pattern.length < 5) for (const digit of '12') check(pattern + digit)
  }
  check('')
  assert.equal(translations.size, 62)
})

test('all ten intended replies keep their translations and are separate from the jokes', () => {
  const jokes = new Set(catMistranslations.map(([pattern]) => pattern))
  assert.equal(jokes.size, 51)
  for (const [, , reply, pattern] of fooDialogue) {
    assert.match(pattern, /^[12]{1,5}$/)
    assert.equal(jokes.has(pattern), false)
    assert.equal(translateCat(catLine(pattern).split(' ')), reply)
  }
  assert.equal(translateCat(['meow', 'meow', 'meow']), 'Someone buttered Mittens.')
})
