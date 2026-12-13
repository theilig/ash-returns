'use strict'

const recoveryRiddle = 'My answer may rely on a smaller form of the same problem, and so on. I occur in math and computer code. What am I?'
const recoveryClues = [
  ['Rhombohedron', "I tried to make a cube but it wasn't quite right, so this is what I got."],
  ['Electron', 'A subatomic particle with a negative electric charge.'],
  ['Camouflage', 'A disguise that helps animals blend into their surroundings.'],
  ['Uniform', 'being consistent or identical throughout or a policeman halloween costume'],
  ['Red pandas', 'colorful mammals that eat bamboo'],
  ['Symmetry', 'A property of a shape that remains unchanged under certain transformations. #7 has 120'],
  ['Icosahedron', 'A symmetrical 3D solid whose flat triangular angles sum to ten full circles.'],
  ['Optical', 'Relating to light or vision.'],
  ['Narwhal', 'He loves waffles and has a friend named Jelly, the unicorn of the sea'],
  ['Steam', 'what powers Thomas the Train at 374 or 213 or 101'],
]

function shuffledLetters(cells) {
  const order = [...cells]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

function makeRecoverySheet() {
  function cells(text, highlightInitial = false) {
    return Array.from(text.toUpperCase(), (char, index) => ({ char, number: 0, initial: highlightInitial && index === 0 }))
  }
  const riddle = cells(recoveryRiddle)
  const answers = recoveryClues.map(([answer]) => cells(answer, true))
  for (const [word, last] of [['may', false], ['rely', true], ['form', true], ['and', false], ['what', false], ['am', true]]) {
    const match = new RegExp(`\\b${word}\\b`, 'i').exec(recoveryRiddle)
    riddle[match.index + (last ? word.length - 1 : 0)].given = true
  }
  for (const [answerIndex, letter] of [[0, 'H'], [2, 'G'], [3, 'R'], [4, 'D']]) {
    answers[answerIndex].find(cell => cell.char === letter).given = true
  }
  const pools = new Map()
  for (const cell of shuffledLetters(answers.flat())) {
    if (cell.given || !/[A-Z]/.test(cell.char)) continue
    if (!pools.has(cell.char)) pools.set(cell.char, [])
    pools.get(cell.char).push(cell)
  }
  let number = 0
  for (const cell of riddle) {
    if (!cell.given && /[A-Z]/.test(cell.char)) cell.number = ++number
  }
  for (const cell of shuffledLetters(riddle.filter(cell => cell.number))) {
    const partner = pools.get(cell.char)?.pop()
    if (partner) {
      partner.number = cell.number
      cell.initial = partner.initial
    }
    else cell.number = 0
  }
  return { riddle, answers }
}

function formatRecoveryLetter(letter) {
  return letter.toUpperCase()
}

function recoveryDoor(puzzle, message, solve) {
  const sheet = makeRecoverySheet()
  const password = recoveryClues.map(([word]) => word[0]).join('').toUpperCase()
  puzzle.innerHTML = `<div class="door-console">
    <section class="door-login"><form>
      <div class="terminal-screen"><label for="door-password">Door password</label>
      <input id="door-password" type="password" autocomplete="off" spellcheck="false"></div>
      <div class="terminal-keyboard" aria-label="Terminal keyboard">${['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map(row =>
        `<div>${[...row].map(key => `<button type="button" data-key="${key}">${key}</button>`).join('')}</div>`).join('')}
        <div><button type="button" data-key="erase">Backspace</button><button type="submit">Enter</button></div>
      </div></form>
      <button class="quiet" type="button" id="forgot">Forgot password?</button>
    </section>
    <section class="recovery-sheet" hidden><h2>Password riddle</h2>
      <div class="riddle-lines"></div><ol class="recovery-clues"></ol>
      <div class="actions"><button type="button" class="primary" id="check-letters" disabled>Check letters</button>
        <strong id="checks-left" role="status">3 of 3 checks left</strong>
        <button type="button" class="quiet" id="return-login">Return to keyboard</button></div>
    </section></div>`

  const field = puzzle.querySelector('#door-password')
  const login = puzzle.querySelector('.door-login')
  const recovery = puzzle.querySelector('.recovery-sheet')
  const partners = new Map()
  function renderCells(parent, cells, label) {
    let word
    let position = 0
    for (const cell of cells) {
      if (cell.char === ' ') { word = null; continue }
      if (!word) {
        word = document.createElement('span')
        word.className = 'ac-word'
        parent.append(word)
      }
      const box = document.createElement('span')
      word.append(box)
      if (!/[A-Z]/.test(cell.char)) { box.textContent = cell.char; continue }
      position++
      box.className = 'ac-box'
      if (!cell.number) {
        box.classList.add('ac-given')
        box.textContent = formatRecoveryLetter(cell.char, cell.initial)
        continue
      }
      const input = document.createElement('input')
      input.autocomplete = 'off'
      input.autocapitalize = 'characters'
      input.spellcheck = false
      input.setAttribute('aria-label', `${label}, letter ${position}`)
      input.dataset.number = cell.number
      input.dataset.initial = String(cell.initial)
      box.append(input)
      if (!partners.has(cell.number)) partners.set(cell.number, [])
      partners.get(cell.number).push(input)
    }
  }
  renderCells(puzzle.querySelector('.riddle-lines'), sheet.riddle, 'Password riddle')
  const list = puzzle.querySelector('.recovery-clues')
  sheet.answers.forEach((cells, i) => {
    const item = document.createElement('li')
    const clue = document.createElement('p')
    clue.textContent = recoveryClues[i][1]
    const row = document.createElement('div')
    row.className = 'answer-line'
    renderCells(row, cells, `Clue ${i + 1}`)
    item.append(clue, row)
    list.append(item)
  })

  const check = puzzle.querySelector('#check-letters')
  const remaining = puzzle.querySelector('#checks-left')
  let checksLeft = 3
  function updateCheck() {
    check.disabled = checksLeft === 0 || ![...partners.values()].some(([input]) => input.value)
  }
  check.onclick = () => {
    if (check.disabled) return
    for (const cell of sheet.riddle) {
      const pair = partners.get(cell.number)
      if (!pair || !pair[0].value) continue
      if (pair[0].value.toUpperCase() === cell.char) {
        for (const input of pair) {
          const box = input.parentElement
          box.classList.remove('ac-active')
          box.classList.add('ac-given')
          box.textContent = formatRecoveryLetter(cell.char, input.dataset.initial === 'true')
        }
        partners.delete(cell.number)
      } else {
        for (const input of pair) input.value = ''
      }
    }
    checksLeft--
    remaining.textContent = `${checksLeft} of 3 checks left`
    updateCheck()
  }

  for (const side of [puzzle.querySelector('.riddle-lines'), list]) {
    function neighbor(input, direction) {
      const editable = [...side.querySelectorAll('input')]
      return editable[editable.indexOf(input) + direction]
    }
    function write(input, value) {
      for (const linked of partners.get(Number(input.dataset.number))) {
        linked.value = formatRecoveryLetter(value, linked.dataset.initial === 'true')
      }
      updateCheck()
    }
    side.querySelectorAll('input').forEach(input => {
      input.onfocus = () => {
        input.select()
        partners.get(Number(input.dataset.number)).forEach(el => el.parentElement.classList.add('ac-active'))
      }
      input.onblur = () => partners.get(Number(input.dataset.number)).forEach(el => el.parentElement.classList.remove('ac-active'))
      input.onclick = () => input.select()
      input.oninput = () => {
        const value = input.value.toUpperCase().replace(/[^A-Z]/g, '').slice(-1)
        write(input, value)
        if (value) neighbor(input, 1)?.focus()
      }
      input.onkeydown = event => {
        if (event.key === 'Backspace' || event.key === 'Delete') {
          event.preventDefault()
          const target = event.key === 'Backspace' && !input.value ? neighbor(input, -1) ?? input : input
          write(target, '')
          target.focus()
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          neighbor(input, event.key === 'ArrowLeft' ? -1 : 1)?.focus()
        }
      }
    })
  }

  puzzle.querySelector('#forgot').onclick = () => {
    login.hidden = true
    recovery.hidden = false
    message('')
    const first = (recovery.querySelector('input') ?? puzzle.querySelector('#return-login'))
    first.focus()
  }
  puzzle.querySelector('#return-login').onclick = () => {
    recovery.hidden = true
    login.hidden = false
    field.focus()
  }
  login.querySelectorAll('[data-key]').forEach(button => {
    button.onclick = () => {
      const key = button.dataset.key
      field.value = key === 'erase' ? field.value.slice(0, -1) : field.value + key
      field.focus()
    }
  })
  login.querySelector('form').onsubmit = event => {
    event.preventDefault()
    if (field.value.trim().toUpperCase() === password) solve()
    else {
      message('Access denied. The door stays locked.')
      field.focus()
      field.select()
    }
  }
}
