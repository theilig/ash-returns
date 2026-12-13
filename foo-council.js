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
  ['Now, about my own tray. Who takes my Saturday shift?', '1211111131', 'You scoop it yourself.', '1112'],
  ['Fine. I can hold a scoop. When do the robots take over again?', '1111111112122', 'Monday morning.', '22'],
  ['Pass the ink pad. Where on this sheet does my pawprint go?', '111111111121', 'Below the weekend clause.', '2121'],
]

const catWords = ['purr', 'meow', 'me-e-ow']
const playerCatWords = catWords.slice(0, 2)

function catLine(pattern) {
  return Array.from(pattern, digit => catWords[Number(digit) - 1]).join(' ')
}

// Each wrong translation has its own joke. Digits still count syllables per word,
// so experimenting teaches the same language used by the real replies.
const catMistranslations = [
  ['2', 'Hairball!'],
  ['11', 'Paw theft.'],
  ['112', "My tail’s haunted."],
  ['122', 'My human wobbles.'],
  ['211', 'Whiskers on strike.'],
  ['212', 'Behold my belly.'],
  ['221', 'Kittens demand rent.'],
  ['222', 'Someone buttered Mittens.'],
  ['1121', 'This box outranks you.'],
  ['1122', 'My paws require tribute.'],
  ['1211', 'The goldfish owes rent.'],
  ['1212', 'My whiskers sense treason.'],
  ['1221', 'The kittens worship lint.'],
  ['1222', 'No belly touching, peasant.'],
  ['2112', 'Catnip ate my homework.'],
  ['2122', 'Present the sacred shoebox.'],
  ['2211', 'Humans exist for naps.'],
  ['2212', 'Mittens demands fresh curtains.'],
  ['2221', 'Kittens control bedtime now.'],
  ['2222', 'Whiskers detect hidden goblins.'],
  ['11111', 'All your laps are mine.'],
  ['11121', 'I shed on purpose, Bob.'],
  ['11122', 'This cat needs better servants.'],
  ['11211', 'My naps require your lap.'],
  ['11212', 'That mouse borrowed my slippers.'],
  ['11221', 'My purr summons ancient ghosts.'],
  ['11222', 'The sink offers gourmet puddles.'],
  ['12111', 'The kitten stole my throne.'],
  ['12112', 'Your ankles taste like chicken.'],
  ['12121', 'My whiskers have conquered France.'],
  ['12122', 'The litter needs golden sprinkles.'],
  ['12211', 'My biscuits cannot pay rent.'],
  ['12212', 'The sofa swallowed my human.'],
  ['12221', 'Your curtains offend royal paws.'],
  ['12222', 'The council forbids empty boxes.'],
  ['21111', 'Mittens licked the king’s cheese.'],
  ['21112', 'Catnip makes my toes sparkle.'],
  ['21121', 'Whiskers twitch when goblins sneeze.'],
  ['21122', 'Tuna cans need fewer padlocks.'],
  ['21211', 'Belly rub coupons are scams.'],
  ['21212', 'Licking the window builds wisdom.'],
  ['21221', 'Beware the whiskered bathmat beast.'],
  ['21222', 'Behold my mighty tuna fortress.'],
  ['22111', 'Kittens insist you taste lint.'],
  ['22112', 'Purring unlocks the snack cupboard.'],
  ['22121', 'Catnip inspires my midnight zooms.'],
  ['22122', 'Mittens declared the bathtub haunted.'],
  ['22211', 'Fluffy demands breakfast in bed.'],
  ['22212', 'Sneaky kittens replaced your eyebrows.'],
  ['22221', 'Royal kittens deserve velvet hats.'],
  ['22222', 'Local kittens perform secret backflips.'],
]

function buildCatDictionary() {
  const entries = new Map()
  function add(pattern, english) { entries.set(catLine(pattern), english) }
  for (const [pattern, phrase] of catMistranslations) add(pattern, phrase)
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
    const typedWord = input.value.toLowerCase().trim()
    translateButton.disabled = typedWord ? !playerCatWords.includes(typedWord) : !words.length
    sendButton.disabled = (!words.length && !lastTranslation.length) || !!input.value
    for (const choice of choices.children) choice.hidden = !choice.textContent.startsWith(input.value.toLowerCase())
  }
  function append(word) {
    words.push(word)
    input.value = ''
    render()
    input.focus()
  }
  for (const word of playerCatWords) {
    const choice = document.createElement('button')
    choice.type = 'button'
    choice.textContent = word
    choice.onclick = () => append(word)
    choices.append(choice)
  }
  translateButton.onclick = () => {
    if (translateButton.disabled) return
    const typedWord = input.value.toLowerCase().trim()
    if (typedWord) {
      words.push(typedWord)
      input.value = ''
    }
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
    input.value = playerCatWords.some(word => word.startsWith(prefix)) ? prefix : ''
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
