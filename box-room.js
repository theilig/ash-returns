'use strict'

// A1–D4 use row letters and column numbers. Occupied crates require true statements;
// empty crates require false ones. Row and column counts include the crate itself.
const countBoxCats = (cats, ids) => ids.filter(id => cats[id]).length
const boxRoomRules = [
  { id: 'A1', text: 'Exactly 2 crates in this column are occupied.', test: cats => countBoxCats(cats, ['A1', 'B1', 'C1', 'D1']) === 2 },
  { id: 'A2', text: 'Crates D2 and B3 are either both occupied or both empty.', test: cats => cats.D2 === cats.B3 },
  { id: 'A3', text: 'Crates D3 and C2 are both occupied.', test: cats => cats.D3 && cats.C2 },
  { id: 'A4', text: 'Exactly 1 of crates C3, B4, and A3 is occupied.', test: cats => countBoxCats(cats, ['C3', 'B4', 'A3']) === 1 },
  { id: 'B1', text: 'Crate A1 is empty.', test: cats => !cats.A1 },
  { id: 'B2', text: 'Column 2 has more occupied crates than column 3.', test: cats => countBoxCats(cats, ['A2', 'B2', 'C2', 'D2']) > countBoxCats(cats, ['A3', 'B3', 'C3', 'D3']) },
  { id: 'B3', text: 'Crate A2 is empty.', test: cats => !cats.A2 },
  { id: 'B4', text: 'Exactly 2 of crates B3, C3, and A3 are occupied.', test: cats => countBoxCats(cats, ['B3', 'C3', 'A3']) === 2 },
  { id: 'C1', text: 'Crates A1 and B1 are both empty.', test: cats => !cats.A1 && !cats.B1 },
  { id: 'C2', text: 'Row D and row C contain the same number of occupied crates.', test: cats => countBoxCats(cats, ['D1', 'D2', 'D3', 'D4']) === countBoxCats(cats, ['C1', 'C2', 'C3', 'C4']) },
  { id: 'C3', text: 'Exactly 1 of crates B4 and A1 is occupied.', test: cats => cats.B4 !== cats.A1 },
  { id: 'C4', text: 'Crates B3 and A1 are both occupied.', test: cats => cats.B3 && cats.A1 },
  { id: 'D1', text: 'Exactly 2 crates in this row are occupied.', test: cats => countBoxCats(cats, ['D1', 'D2', 'D3', 'D4']) === 2 },
  { id: 'D2', text: 'Crates C3 and C1 are either both occupied or both empty.', test: cats => cats.C3 === cats.C1 },
  { id: 'D3', text: 'Crates A3 and C2 are both empty.', test: cats => !cats.A3 && !cats.C2 },
  { id: 'D4', text: 'Exactly 1 of crates C1, A4, and D2 is occupied.', test: cats => countBoxCats(cats, ['C1', 'A4', 'D2']) === 1 },
]

function evaluateBoxRoom(cats) {
  return boxRoomRules.map(rule => {
    const truth = rule.test(cats)
    return { id: rule.id, truth, matches: cats[rule.id] === truth }
  })
}

function boxRoom(puzzle, message, solve) {
  const cats = Object.fromEntries(boxRoomRules.map(rule => [rule.id, false]))
  const locked = new Set()
  puzzle.classList.add('box-room')
  puzzle.innerHTML = `<div class="box-instructions">
    <p><strong>Cats tell the truth. Empty boxes lie.</strong> Click a box to open it and let a cat hop in. Click again to close it and send the cat away. An occupied crate has a cat inside.</p>
    <p>Make every light green: a box with a cat needs a true statement; an empty box needs a false one. Lights reflect the current arrangement, so changing one box can change other lights.</p>
    <p>Convinced about a box? Click its lock to keep that state. Unlock it before changing it. A lock marks your choice; its light still updates.</p>
    <div class="box-legend"><span class="box-match">✓ Matches</span><span class="box-mismatch">× Mismatch</span></div>
  </div>
  <p class="box-scroll-note">On a small screen, scroll sideways to see all four columns.</p>
  <div class="box-shelf-scroll" tabindex="0" role="region" aria-label="Four shelves of boxes, columns 1 through 4">
    <div class="box-shelves">
      ${['A', 'B', 'C', 'D'].map((row, rowIndex) => `<section class="box-shelf" aria-label="Row ${row}">
        <div class="box-row">${boxRoomRules.slice(rowIndex * 4, (rowIndex + 1) * 4).map(rule => `
          <div class="logic-box-card">
          <button type="button" class="logic-box" data-box="${rule.id}" aria-pressed="false">
            <span class="box-topline"><strong>${rule.id}</strong><span class="box-signal"></span></span>
            <span class="box-picture" aria-hidden="true"><span class="box-cat">🐈</span><span class="box-lid"></span><span class="box-front"></span></span>
            <span class="box-statement">${rule.text}</span>
          </button>
          <button type="button" class="box-lock" data-lock="${rule.id}" aria-pressed="false" aria-label="Lock box ${rule.id}"><span aria-hidden="true">🔓</span></button>
          </div>`).join('')}</div>
      </section>`).join('')}
    </div>
  </div>
  <div class="box-controls">
    <p class="box-tally" role="status" aria-live="polite" aria-atomic="true"></p>
    <div class="actions"><button type="button" class="primary box-finish" disabled>Open the supply cupboard</button>
      <button type="button" class="quiet box-reset">Empty all boxes</button></div>
  </div>`

  const buttons = [...puzzle.querySelectorAll('[data-box]')]
  const locks = [...puzzle.querySelectorAll('[data-lock]')]
  const finish = puzzle.querySelector('.box-finish')
  const tally = puzzle.querySelector('.box-tally')
  const reset = puzzle.querySelector('.box-reset')

  function update() {
    const evaluations = evaluateBoxRoom(cats)
    evaluations.forEach(({ id, truth, matches }, index) => {
      const button = buttons[index]
      const isLocked = locked.has(id)
      button.setAttribute('aria-pressed', String(cats[id]))
      button.setAttribute('aria-disabled', String(isLocked))
      button.dataset.matches = String(matches)
      button.querySelector('.box-signal').textContent = matches ? '✓ Matches' : '× Mismatch'
      button.setAttribute('aria-label', `${id}. ${boxRoomRules[index].text} ${cats[id] ? 'Cat inside' : 'Empty'}. Statement is ${truth ? 'true' : 'false'}. ${matches ? 'Matches' : 'Mismatch'}. ${isLocked ? 'Locked. Use the lock beside the box to unlock it.' : `Click to ${cats[id] ? 'close' : 'open'}.`}`)
      locks[index].setAttribute('aria-pressed', String(isLocked))
      locks[index].setAttribute('aria-label', `${isLocked ? 'Unlock' : 'Lock'} box ${id}`)
      locks[index].setAttribute('title', `${isLocked ? 'Unlock' : 'Lock'} box ${id}`)
      locks[index].innerHTML = `<span aria-hidden="true">${isLocked ? '🔒' : '🔓'}</span>`
    })
    const matching = evaluations.filter(result => result.matches).length
    tally.textContent = `${matching} / 16 boxes match${matching === 16 ? ' · All lights green!' : ''}`
    finish.disabled = matching !== 16
    reset.textContent = locked.size ? 'Empty unlocked boxes' : 'Empty all boxes'
    reset.disabled = locked.size === boxRoomRules.length
  }

  buttons.forEach(button => {
    button.onclick = () => {
      if (locked.has(button.dataset.box)) return
      cats[button.dataset.box] = !cats[button.dataset.box]
      message('')
      update()
    }
  })
  locks.forEach(button => {
    button.onclick = () => {
      const id = button.dataset.lock
      if (locked.has(id)) locked.delete(id)
      else locked.add(id)
      message(`Box ${id} ${locked.has(id) ? 'locked in its current state' : 'unlocked'}.`)
      update()
    }
  })
  reset.onclick = () => {
    for (const id of Object.keys(cats)) {
      if (!locked.has(id)) cats[id] = false
    }
    message(locked.size ? 'Unlocked boxes are closed and empty. Locked choices are kept.' : 'All boxes are closed and empty.')
    update()
  }
  finish.onclick = () => {
    if (evaluateBoxRoom(cats).every(result => result.matches)) solve()
  }
  update()
}
