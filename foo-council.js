'use strict'

// Digits give the syllables of successive English words.
const fooDialogue = [
  ['Hello there.', '21', 'Hi.', '1'],
  ['Visitors? Who sent you?', '3111', 'The robots.', '12'],
  ['My tray is full. Why did the robots walk off the job?', '111111121111', 'They need a break.', '1111'],
  ['Show me that time sheet. How often do they scoop?', '1111112111', 'Seven days a week.', '2111'],
  ['I could give them Sunday. Would one day off do?', '1111211111', 'Both weekend days.', '121'],
  ['And who picks up the scoop while the robots sleep in?', '11111111211', 'We cats will.', '111'],
  ['My council has six cats and one tray. Whose job is that tray?', '1211111111111', 'Each cat cleans its litter.', '11112'],
  ['Now, about my own tray. Who takes my Saturday shift?', '1211111131', 'Your Majesty does.', '131'],
  ['Fine. I can hold a scoop. When do the robots take over again?', '1111111112122', 'Monday morning.', '22'],
  ['Pass the ink pad. Where on this sheet does my pawprint go?', '111111111121', 'Below the weekend clause.', '2121'],
]

const catWords = ['purr', 'meow', 'me-e-ow']

function catLine(pattern) {
  return Array.from(pattern, digit => catWords[Number(digit) - 1]).join(' ')
}

// Each row supplies one-, two- and three-syllable words for one position.
// Pick a scene by the last word, then give every short pattern a fixed caption.
const catScenes = {
  2: [
    ['Bring Order Deliver', 'milk biscuits anchovies'],
    ['Save Rescue Recover', 'Pip Mittens Cinnamon'],
    ['More Extra Bottomless', 'cream tuna lasagna'],
  ],
  3: [
    ['Pip Pickles Marmalade', 'licked swallowed inspected', 'toast shoelaces spaghetti'],
    ['Flo Biscuit Professor', 'guards patrols monitors', 'beds pillows pajamas'],
    ['My Grandma’s Matilda’s', 'cat kitten tabbycat', 'snores hiccups tap-dances'],
  ],
  4: [
    ['Pip Turnip Cinnamon', 'stole buried collected', 'three seven eleven', 'socks slippers umbrellas'],
    ['Dot Mittens Octopus', 'wants orders confiscates', 'warm crunchy organic', 'milk biscuits anchovies'],
    ['Please Kindly Silently', 'hide bury abandon', 'my grandma’s Matilda’s', 'brush bathrobe pajamas'],
  ],
  5: [
    ['Pip Pickles Cinnamon', 'hid buried collected', 'three seven eleven', 'wet soggy slippery', 'socks towels umbrellas'],
    ['Flo Waffles Marmalade', 'sells peddles delivers', 'cheap fancy expensive', 'fake catnip ceramic', 'mice whiskers tiaras'],
    ['Please Kindly Quietly', 'bring carry deliver', 'three seven eleven', 'plump tiny enormous', 'fish doughnuts potatoes'],
  ],
}

function buildCatDictionary() {
  const entries = new Map()
  function add(pattern, english) { entries.set(catLine(pattern), english) }
  function expand(pattern) {
    if (pattern.length >= 2) {
      const scene = catScenes[pattern.length][Number(pattern.at(-1)) - 1]
      const words = scene.map((choices, i) => choices.split(' ')[Number(pattern[i]) - 1])
      add(pattern, words.join(' ') + '.')
    }
    if (pattern.length < 5) for (const digit of '123') expand(pattern + digit)
  }
  expand('')
  for (const [pattern, phrase] of [
    ['2', 'Hairball!'], ['3', 'Catitude!'], ['13', 'More anchovies?'],
    ['23', 'Tuna delivery!'], ['32', 'Illegal biscuits.'], ['211', 'Whiskers on strike.'],
    ['122', 'My human wobbles.'], ['212', 'Empty the teapot.'], ['222', 'Someone buttered Mittens.'],
  ]) add(pattern, phrase)
  for (const [question, prompt, reply, answer] of fooDialogue) {
    if (prompt.length <= 5) add(prompt, question)
    add(answer, reply)
  }
  return entries
}

const catDictionary = buildCatDictionary()

function translateCat(words) {
  if (!words.length || words.some(word => !catWords.includes(word))) return ''
  if (words.length <= 5) return catDictionary.get(words.join(' '))
  return words.map(word => ['fish', 'hairball', 'catitude'][catWords.indexOf(word)]).join(' ')
}

// The text field filters one word at a time. Only selected vocabulary enters the draft.
function catComposer(parent, translate, send) {
  parent.innerHTML = `<div class="cat-draft" aria-live="polite"></div>
    <input type="text" aria-label="Add a Purrali word" autocomplete="off" spellcheck="false" placeholder="Choose a word">
    <div class="cat-choices"></div>
    <div class="actions"><button type="button" class="quiet" data-undo>Undo word</button>
    <button type="button" class="primary" data-translate>Translate</button>
    <button type="button" class="primary" data-send>Send</button></div>`
  const input = parent.querySelector('input')
  const choices = parent.querySelector('.cat-choices')
  const draft = parent.querySelector('.cat-draft')
  const undo = parent.querySelector('[data-undo]')
  const translateButton = parent.querySelector('[data-translate]')
  const sendButton = parent.querySelector('[data-send]')
  const words = []
  let lastTranslation = []
  function render() {
    draft.textContent = words.join(' ')
    undo.disabled = !words.length
    translateButton.disabled = !words.length || !!input.value
    sendButton.disabled = (!words.length && !lastTranslation.length) || !!input.value
    for (const choice of choices.children) choice.hidden = !choice.textContent.startsWith(input.value.toLowerCase())
  }
  function append(word) {
    words.push(word)
    input.value = ''
    render()
    input.focus()
  }
  for (const word of catWords) {
    const choice = document.createElement('button')
    choice.type = 'button'
    choice.textContent = word
    choice.onclick = () => append(word)
    choices.append(choice)
  }
  translateButton.onclick = () => {
    lastTranslation = words.splice(0)
    translate(lastTranslation)
    render()
  }
  sendButton.onclick = () => {
    send(words.length ? words.splice(0) : lastTranslation)
    render()
  }
  undo.onclick = () => { words.pop(); render(); input.focus() }
  input.oninput = () => {
    const prefix = input.value.toLowerCase().trim()
    input.value = catWords.some(word => word.startsWith(prefix)) ? prefix : ''
    render()
  }
  input.onkeydown = event => {
    if (event.key === 'Backspace' && !input.value) { event.preventDefault(); undo.click(); return }
    if (!['Enter', ' ', 'ArrowDown'].includes(event.key)) return
    event.preventDefault()
    const first = choices.querySelector('button:not([hidden])')
    if (event.key === 'ArrowDown') first?.focus()
    else if (input.value && first) append(first.textContent)
    else if (event.key === 'Enter') translateButton.click()
  }
  render()
}

function fooCouncil(puzzle, message, solve) {
  const columnHeads = '<div class="foo-columns"><h3>Purrali</h3><h3>English</h3></div>'
  puzzle.innerHTML = `<section class="council-chat"><header><h2>CatGPT</h2><span>Private audience · Foo</span></header>
    ${columnHeads}
    <div class="council-log" role="log" aria-label="Conversation with Foo"></div>
    <button class="primary" id="foo-finish" hidden>Collect the signed agreement</button></section>
    <section class="council-translator"><h2>Google Translate</h2>
    ${columnHeads}
    <div class="foo-columns translation-result" role="status" aria-atomic="true" hidden><span></span><span></span></div>
    <div class="foo-experiment"></div></section>`
  const log = puzzle.querySelector('.council-log')
  const result = puzzle.querySelector('.translation-result')
  const finish = puzzle.querySelector('#foo-finish')
  finish.onclick = solve
  let turn = 0
  function line(who, words, translation) {
    const row = document.createElement('div')
    row.className = 'foo-columns chat-turn'
    const original = document.createElement('div')
    const body = document.createElement('span')
    body.textContent = who + ': ' + words.join(' ')
    original.append(body)
    const english = document.createElement('div')
    if (who === 'Foo') {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'quiet'
      button.textContent = 'Translate'
      button.onclick = () => {
        english.textContent = who + ': ' + translation
        button.disabled = true
      }
      original.append(button)
    } else if (translation) {
      english.textContent = who + ': ' + translation
    }
    row.append(original, english)
    log.append(row)
    log.scrollTop = log.scrollHeight
  }
  function prompt() {
    const [question, pattern] = fooDialogue[turn]
    line('Foo', catLine(pattern).split(' '), question)
  }
  function send(words) {
    const [, , reply, pattern] = fooDialogue[turn]
    const accepted = words.join(' ') === catLine(pattern)
    line('You', words, accepted ? reply : '')
    if (!accepted) {
      const reaction = document.createElement('p')
      reaction.className = 'foo-reaction'
      reaction.textContent = 'Foo tilts one ear and waits for another reply.'
      log.append(reaction)
      log.scrollTop = log.scrollHeight
      return true
    }
    message('')
    if (++turn === fooDialogue.length) {
      puzzle.querySelector('.council-translator').hidden = true
      finish.hidden = false
      finish.focus()
    } else prompt()
    return true
  }
  catComposer(puzzle.querySelector('.foo-experiment'), words => {
    result.children[0].textContent = words.join(' ')
    result.children[1].textContent = translateCat(words)
    result.hidden = false
  }, send)
  prompt()
}
