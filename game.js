'use strict'

const barriers = [
  {
    title: 'The Pawprint Gate', reward: 'FISH 7', render: pawprintGate, wide: true,
    story: 'Under the laundry room, Ash and Pip stop where the maintenance bridge crosses the drain. Beyond the last shutter, a motor hums.',
    hints: [
      'Look closely at what peeks through each shutter. The marks on the brass are written in several different scripts.',
      'Each key names a place in a language used there. Identify the places from the writing and match them to the colors and shapes behind the shutters.',
      'Drag a key to each keyhole, or select a key and then its keyhole. Press the paw once every key is in place. After a failed check, you can swap two keys by moving one onto the other.',
      'Look for blue-and-white stripes for Greece, red and blue curves for South Korea, a red cross for Georgia, a blue star for Israel, a red disk on white for Japan, blue over yellow for Ukraine, red above dark blue and white for Thailand, a gold star on a blue disk for Ethiopia, a red disk on green for Bangladesh, and red, blue and orange bands for Armenia.',
    ],
    cleared: 'Ash and Pip cross the bridge. As Ash ducks under the last raised shutter, a service label peels off and sticks to his tail.',
  },
  {
    title: 'The Counterweight Crossing', reward: 'MOON 2', render: tetrominoCrossing, wide: true,
    story: 'The bridge ends at a break in the drain. Pip eyes the scattered metal sections. Ash, who has never missed the sound of a treat bag, follows close behind.',
    hints: [
      'An upright I can stand on one supported square. Other pieces need two squares resting on stone or supported pieces.',
      'If a piece tips when Pip steps out, try putting a cat on the supported end first. Use Treat on that cat again to free it.',
      'One possible span starts with an S on the low pillar so its upper step points toward the exit. Put a treat on its exposed lower step before placing the beam across its two upper squares.',
      'Put another treat on the end of the beam closest to the starting ledge. Keep both cats in place while Pip crosses the beam.',
    ],
    cleared: 'Pip hops onto the far ledge. Ash follows once the last crumb is gone. A service label hangs from the railing.',
  },
  {
    title: 'The Dryer Duct', reward: 'MOUSE 9', render: dryerDuct,
    story: 'The central shutter seals just as they reach it. Ash spots a loose dryer grille. Pip squeezes into the duct while Ash calls directions from a service map.',
    hint: 'From the entrance, head right twice and follow the bend down. Farther in, the lower corridor loops up toward the exit.',
    cleared: 'Pip drops out of the duct directly behind the shutter. A label flutters down after him.',
  },
  {
    title: 'The Core Override', render: coreOverride,
    story: 'At the core terminal, a service map shows one powered corridor leading to the litter room. Ash drops the service labels onto the console. Pip reads the boot sequence while Ash works the keys.',
    hint: 'Read the number on each label in the order shown on the console.',
    cleared: 'A row of lights comes on along the corridor. At the far end, someone has slipped a folded time sheet under a steel door.',
  },
  {
    title: 'The Recovery Door', render: recoveryDoor, wide: true,
    story: 'Beyond the core, a steel door bars the way to the litter drums. Pip presses his ear to the seam. Ash nudges the terminal beside the handle, and its keyboard wakes up.',
    hints: [
      'The terminal has a recovery option beneath the keyboard.',
      'Try a clue you know. Type in either a clue answer or the hidden riddle. Its matching letter fills in automatically.',
      'Read the first letters of the ten clue answers from top to bottom. Try that word at the door.',
    ],
    cleared: 'Inside, the robots have parked their scoops in a bucket. Pip unfolds the time sheet. Every shift, seven days a week, has the same three names. “We put up the gates,” says the smallest robot. “We asked for a day off. The cats kept pressing Reset. Will you ask Foo to give us our weekends?”',
  },
  {
    title: 'An Audience with Foo', render: fooCouncil, wide: true,
    story: 'Ash lays the robots’ time sheet beside the keyboard. “If they get weekends off,” Pip says, “that scoop in the bucket is ours.” The leader of the cats conducts all council business through CatGPT and speaks only Purrali. Pip opens the translator. The arrow points just one way.',
    hints: [
      'Translate Foo’s greeting, then try a greeting of your own. The translator below the chat lets you experiment before sending.',
      'Compare the sounds in “Hello there” with the sounds in “Visitors? Who sent you?” Count the syllables in each English word.',
      'Use purr for one syllable, meow for two and me-e-ow for three. Try short phrases first. A reply about the agreement might come in handy later in the conversation.',
    ],
    cleared: 'Foo signs with an inky paw. Under Saturday and Sunday he writes, “Each cat scoops its own litter. Council included.” He carries the signed sheet to the robots himself.',
  },
]

const scene = document.querySelector('#scene')
const status = document.querySelector('#status')
const restart = document.querySelector('#restart')
const storageKey = 'ash-returns-progress-v2'
let progress = 0
try {
  const currentSave = localStorage.getItem(storageKey)
  const previousSave = Number(localStorage.getItem('ash-returns-progress-v1'))
  const saved = currentSave === null ? Math.min(previousSave, 1) : Number(currentSave)
  if (Number.isInteger(saved) && saved >= 0 && saved <= barriers.length) progress = saved
} catch {
  // Play still works when browser storage is unavailable.
}

function saveProgress(value) {
  progress = value
  try {
    localStorage.setItem(storageKey, String(value))
  } catch {
    // Keep the current session playable.
  }
}

function show(markup, state) {
  scene.innerHTML = markup
  status.textContent = state
  restart.hidden = progress === 0 && state === 'Laundry room offline'
  const heading = scene.querySelector('h1')
  heading.tabIndex = -1
  heading.focus({ preventScroll: true })
  window.scrollTo(0, 0)
}

function route(active) {
  return `<ol class="route" aria-label="Barriers">${barriers.map((barrier, index) =>
    `<li class="${index < progress ? 'done' : ''}" ${index === active ? 'aria-current="step"' : ''}>
      <span aria-hidden="true">${index < progress ? '✓' : String(index + 1).padStart(2, '0')}</span>${barrier.title}
    </li>`).join('')}</ol>`
}

function home() {
  const action = progress === barriers.length ? 'Read the ending' : progress ? 'Continue the mission' : 'Start the mission'
  show(`<section class="hero">
    <div class="hero-copy">
      <p class="eyebrow">A CAT-THEMED ESCAPE ROOM</p>
      <h1>Ash Returns<span>The Litter Lockout</span></h1>
      <p>At midnight, every litter robot stops scooping. The drums lock, the shutters drop, and a message flashes across the laundry room door: “Closed until someone listens.” Ash and Pip have six barriers between them and a very necessary bathroom break.</p>
      <div class="welcome-actions">
        <button class="primary" id="begin" type="button">${action} <span aria-hidden="true">→</span></button>
        <button class="quiet" id="practice-crossing" type="button">Play Puzzle 2</button>
        <button class="quiet" id="practice-door" type="button">Try the Recovery Door</button>
        <button class="quiet" id="practice-foo" type="button">Talk to Foo</button>
      </div>
    </div>
    <img class="cover" src="assets/laundry-room.jpg" width="1536" height="1024" alt="Ash and Pip face a glowing litter robot in the laundry room">
  </section>
  <section class="mission"><h2>The route</h2>${route(-1)}</section>`, 'Laundry room offline')
  scene.querySelector('#practice-foo').onclick = () => playBarrier(barriers.findIndex(barrier => barrier.render === fooCouncil), true)
  scene.querySelector('#practice-door').onclick = () => playBarrier(barriers.findIndex(barrier => barrier.render === recoveryDoor), true)
  scene.querySelector('#begin').onclick = play
  scene.querySelector('#practice-crossing').onclick = () => playBarrier(
    barriers.findIndex(barrier => barrier.render === tetrominoCrossing), true
  )
}

function play() {
  if (progress === barriers.length) {
    ending()
    return
  }
  playBarrier(progress)
}

function playBarrier(index, practice = false) {
  const barrier = barriers[index]
  const statusText = practice ? 'Puzzle practice' : `${progress} / ${barriers.length} barriers cleared`
  show(`<div class="play-layout ${barrier.wide ? 'bridge-layout' : ''}">
    <aside class="sidebar"><h2>The route</h2>${route(index)}</aside>
    <section class="challenge">
      <p class="eyebrow">BARRIER ${String(index + 1).padStart(2, '0')} / ${String(barriers.length).padStart(2, '0')}</p>
      <h1>${barrier.title}</h1><p class="story">${barrier.story}</p>
      ${index && !practice ? `<section class="inventory"><h2>Service labels</h2><ul class="labels">${barriers.slice(0, index).filter(item => item.reward).map(item => `<li>${item.reward}</li>`).join('')}</ul></section>` : ''}
      <div id="puzzle" class="puzzle"></div>
      <p class="feedback" role="status"></p>
      ${barrier.hints ? `<details class="bridge-hints"><summary>Hints</summary>
        ${barrier.hints.map((hint, number) => `<details><summary>Hint ${number + 1}</summary><p>${hint}</p></details>`).join('')}
      </details>` : `<details><summary>Show hint</summary><p>${barrier.hint}</p></details>`}
    </section>
  </div>`, statusText)
  if (practice) restart.hidden = true
  const puzzle = scene.querySelector('#puzzle')
  const message = text => { scene.querySelector('.feedback').textContent = text }
  const solve = () => {
    if (!practice) saveProgress(index + 1)
    show(`<section class="interlude">
      <p class="eyebrow">BARRIER CLEARED</p><h1>${barrier.title}</h1>
      <p>${barrier.cleared}</p>
      ${barrier.reward && !practice ? `<p class="reward">Service label collected <strong>${barrier.reward}</strong></p>` : ''}
      <button class="primary" id="next" type="button">${practice ? 'Back to welcome' : index < barriers.length - 1 ? 'Continue' : 'Read the ending'} <span aria-hidden="true">→</span></button>
    </section>`, practice ? statusText : `${progress} / ${barriers.length} barriers cleared`)
    if (practice) restart.hidden = true
    scene.querySelector('#next').onclick = practice ? home : play
  }
  barrier.render(puzzle, message, solve)
}

function pawprintGate(puzzle, message, solve) {
  const gates = [
    { id: 'greece', name: 'Ελλάδα', lang: 'el', clue: 'A white cross on blue beside narrow stripes.' },
    { id: 'korea', name: '대한민국', lang: 'ko', clue: 'Curving red and blue shapes meet on white.' },
    { id: 'georgia', name: 'საქართველო', lang: 'ka', clue: 'A small red cross with flared tips on white.' },
    { id: 'israel', name: 'ישראל', lang: 'he', clue: 'Part of a six-pointed blue star on white.' },
    { id: 'japan', name: '日本', lang: 'ja', clue: 'The curved edge of a solid red disk on white.' },
    { id: 'ukraine', name: 'Україна', lang: 'uk', clue: 'A straight boundary with blue above yellow.' },
    { id: 'thailand', name: 'ประเทศไทย', lang: 'th', clue: 'Red, white and a broader dark-blue band, stacked horizontally.' },
    { id: 'ethiopia', name: 'ኢትዮጵያ', lang: 'am', clue: 'Part of a gold star on a blue disk over green, yellow and red.' },
    { id: 'bangladesh', name: 'বাংলাদেশ', lang: 'bn', clue: 'The curved edge of a red disk against dark green.' },
    { id: 'armenia', name: 'Հայաստան', lang: 'hy', clue: 'Horizontal red, blue and orange bands.' },
  ]
  const plaques = [7, 4, 9, 2, 0, 6, 3, 8, 1, 5].map(index => gates[index])
  const placements = Array(gates.length).fill(null)
  let selected = null
  let checking = false
  const label = country => `<bdi lang="${country.lang}">${country.name}</bdi>`

  puzzle.classList.add('bridge-puzzle')
  puzzle.dataset.light = 'off'
  puzzle.innerHTML = `<div class="bridge-console">
    <h2>Maintenance bridge</h2>
  </div>
  <div class="bridge-stage">
    <ol class="bridge-gates">${gates.map((gate, index) => `<li class="bridge-gate">
      <div class="gate-number">Gate ${index + 1}</div>
      <div class="flag-frame" role="img" aria-label="${gate.clue}">
        <div class="gate-flag ${gate.id}" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <div class="shutter" aria-hidden="true"></div>
      </div>
      <button class="plaque-slot" type="button"></button>
    </li>`).join('')}</ol>
    <div class="bridge-deck" aria-hidden="true"></div>
  </div>
  <div class="plaque-rack">
    <div class="plaques" aria-label="Country keys">${plaques.map(country =>
      `<button class="country-plaque" type="button" draggable="true">${label(country)}</button>`).join('')}</div>
    <button class="paw-housing" type="button" aria-label="Check gates" disabled><span class="paw-light" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></button>
    <button class="primary cross-bridge" type="button" hidden>Cross the bridge <span aria-hidden="true">→</span></button>
  </div>`

  const paw = puzzle.querySelector('.paw-housing')
  const gateElements = [...puzzle.querySelectorAll('.bridge-gate')]
  const slots = [...puzzle.querySelectorAll('.plaque-slot')]
  const plaqueButtons = [...puzzle.querySelectorAll('.country-plaque')]
  const cross = puzzle.querySelector('.cross-bridge')
  const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))

  function update() {
    slots.forEach((slot, index) => {
      const country = placements[index]
      slot.innerHTML = country ? label(country) : '<span class="keyhole" aria-hidden="true"></span>'
      slot.draggable = Boolean(country) && !checking
      slot.disabled = checking
      slot.setAttribute('aria-label', `Gate ${index + 1} keyhole, ${country ? country.name : 'empty'}`)
      slot.classList.toggle('filled', Boolean(country))
    })
    plaqueButtons.forEach((button, index) => {
      const country = plaques[index]
      const placed = placements.includes(country)
      button.classList.toggle('placed', placed)
      button.disabled = checking
      button.draggable = !checking
      button.setAttribute('aria-pressed', String(selected === country))
    })
    paw.disabled = checking || placements.some(country => !country)
  }

  async function checkBridge() {
    if (paw.disabled) return
    resetSignal()
    checking = true
    puzzle.dataset.light = 'checking'
    update()
    for (const [index, gate] of gates.entries()) {
      const element = gateElements[index]
      element.classList.add('scanning')
      message(`Checking gate ${index + 1} of ${gates.length}…`)
      await wait(550)
      if (!puzzle.isConnected) return
      const matches = placements[index] === gate
      element.classList.add(matches ? 'open' : 'partial')
      await wait(950)
      if (!puzzle.isConnected) return
      element.classList.remove('scanning')
      if (!matches) {
        puzzle.dataset.light = 'failed'
        gateElements.forEach(item => item.classList.remove('open', 'partial'))
        element.classList.add('rejected')
        checking = false
        update()
        message(`Gate ${index + 1} rejected its key. All gates closed.`)
        paw.focus()
        return
      }
    }
    puzzle.dataset.light = 'passed'
    message('All ten gates are open.')
    cross.hidden = false
    cross.focus()
  }

  function resetSignal() {
    puzzle.dataset.light = placements.every(Boolean) ? 'ready' : 'off'
    gateElements.forEach(element => element.classList.remove('rejected'))
    message('')
  }

  function place(country, index) {
    if (checking || !country || placements[index] === country) return
    const previous = placements.indexOf(country)
    if (previous !== -1) placements[previous] = placements[index]
    placements[index] = country
    selected = null
    resetSignal()
    update()
  }

  function startDrag(event, country) {
    if (checking || !country) {
      event.preventDefault()
      return
    }
    event.dataTransfer.setData('application/x-ash-plaque', country.id)
    event.dataTransfer.effectAllowed = 'move'
  }

  plaqueButtons.forEach((button, index) => {
    const country = plaques[index]
    button.onclick = () => {
      selected = selected === country ? null : country
      update()
    }
    button.ondragstart = event => startDrag(event, country)
  })

  slots.forEach((slot, index) => {
    slot.onclick = () => {
      if (selected) {
        place(selected, index)
      } else if (placements[index]) {
        placements[index] = null
        resetSignal()
        update()
      }
    }
    slot.ondragstart = event => startDrag(event, placements[index])
    slot.ondragover = event => {
      if (checking || !event.dataTransfer.types.includes('application/x-ash-plaque')) return
      event.preventDefault()
      event.dataTransfer.dropEffect = 'move'
      slot.classList.add('drop-target')
    }
    slot.ondragleave = () => slot.classList.remove('drop-target')
    slot.ondrop = event => {
      event.preventDefault()
      slot.classList.remove('drop-target')
      place(plaques.find(country => country.id === event.dataTransfer.getData('application/x-ash-plaque')), index)
    }
  })

  paw.onclick = checkBridge
  cross.onclick = solve
  update()
}

function tetrominoCrossing(puzzle, message, solve) {
  const extraSkyRows = 5
  const pillarTops = crossingPillarTops.map(top => top === null ? null : top + extraSkyRows)
  const width = pillarTops.length
  const height = 7 + extraSkyRows
  const ledgeRow = pillarTops[0]
  const exit = width - 1
  const coordinates = (x, y) => y * width + x
  const stone = (x, y) => pillarTops[x] != null && y >= pillarTops[x]
  const pieces = [
    { name: 'T', color: 'violet', shape: bridgeShapes.T },
    { name: 'S', color: 'green', shape: bridgeShapes.S },
    { name: 'I', color: 'copper', shape: bridgeShapes.I },
    { name: 'L', color: 'blue', shape: bridgeShapes.L },
    { name: 'O', color: 'brass', shape: bridgeShapes.O },
  ]
  let pip = { x: 0, y: ledgeRow }
  const namedCats = ['Ash', 'Miso', 'Clover']
  let nextCatNumber = 1
  let counterweights = []
  let selected = null
  let treating = false
  let busy = false
  let ghost = []
  let ghostFits = true

  puzzle.classList.add('crossing')
  puzzle.innerHTML = `<div class="crossing-tools">
    <div class="piece-tray" aria-label="Bridge pieces"></div>
    <div class="crossing-actions">
      <button type="button" class="rotate-piece">Rotate</button>
      <button type="button" class="place-treat" aria-pressed="false">🍪 Treat</button>
      <button type="button" class="reset-crossing quiet">Reset bridge</button>
    </div>
  </div>
  <p class="placement-help"><strong>Side view.</strong> Guide Pip from the left ledge to the gold star on the right. Gray stone supports the bridge. Dark space is open air.</p>
  <p class="placement-help">Select a piece, then point at a pillar or another piece to rest it on top. Click to place it. With no tool selected, click an unloaded piece to return it to the tray. Esc puts down the current tool.</p>
  <div class="chasm-scroll"><div class="chasm-grid" role="group" aria-label="Side view of the crossing" style="--columns: ${width}">
    ${Array.from({ length: width * height }, (_, index) => `<button type="button" data-tile="${index}"></button>`).join('')}
    <span class="shape-overlay" aria-hidden="true"></span>
  </div></div>
  <p class="placement-status" role="status"></p>
  <div class="crossing-controls">
    <div class="directions"><button type="button" class="step-left">← Step left</button><button type="button" class="step-right">Step right →</button><button type="button" class="jump-back">Jump back</button></div>
    <p>Pip crosses · Treat cats each weigh twice as much as Pip</p>
  </div>`
  const board = puzzle.querySelector('.chasm-grid')
  const tiles = [...board.querySelectorAll('[data-tile]')]
  const tray = puzzle.querySelector('.piece-tray')
  const rotate = puzzle.querySelector('.rotate-piece')
  const treat = puzzle.querySelector('.place-treat')
  const reset = puzzle.querySelector('.reset-crossing')
  const left = puzzle.querySelector('.step-left')
  const right = puzzle.querySelector('.step-right')
  const jump = puzzle.querySelector('.jump-back')
  const at = index => ({ x: index % width, y: Math.floor(index / width) })
  const occupied = (except = null) => new Map(pieces.filter(piece => piece !== except)
    .flatMap(piece => (piece.cells ?? []).map(({ x, y }) => [coordinates(x, y), piece])))
  const supportAt = (map, x, y) => stone(x, y) ? 'stone' : map.get(coordinates(x, y))
  const standsOn = (cell, position) => position && cell.x === position.x && cell.y === position.y

  function unstablePieces() {
    return unbalancedBridgePieces({
      pieces, pillarTops, width, height,
      weights: [{ ...pip, weight: 1 }, ...counterweights],
    })
  }

  function preview(piece, x, y) {
    const map = occupied(piece)
    const solid = (a, b) => a >= 0 && a < width && b >= 0 && b < height && supportAt(map, a, b)
    return snapBridgePlacement(piece.shape, { x, y }, solid, (left, top) => {
      const cells = piece.shape.map(([dx, dy]) => ({ x: left + dx, y: top + dy }))
      const valid = cells.every(cell => cell.x >= 0 && cell.x < width && cell.y >= 0 && cell.y < height
        && !solid(cell.x, cell.y) && ![pip, ...counterweights].some(cat => cat.x === cell.x && cat.y - 1 === cell.y))
      return { cells, valid }
    })
  }

  function drawBoard(falling = []) {
    board.className = selected && !treating && !busy ? `chasm-grid piece-cursor ${selected.color}` : 'chasm-grid'
    const map = occupied()
    let verdict = treating ? 'Click exposed squares to add treats. Click a treated square again to call its cat away.' : ''
    let state = 'fits'
    const cursor = selected && !treating && !busy ? ghost : []
    if (cursor.length) {
      const occupiedPiece = selected.cells?.some(square => [pip, ...counterweights].some(cat => standsOn(square, cat)))
      if (!ghostFits || occupiedPiece) {
        state = 'blocked'
        verdict = occupiedPiece ? 'A cat is standing on this piece.' : 'Blocked · The piece overlaps something or extends outside the grid.'
      } else {
        const supports = occupied(selected)
        const bearings = cursor.filter(({ x, y }) => y + 1 < height && supportAt(supports, x, y + 1)).length
        const trial = pieces.map(piece => piece === selected ? { cells: cursor } : piece)
        const failed = unbalancedBridgePieces({ pieces: trial, pillarTops, width, height, weights: [{ ...pip, weight: 1 }, ...counterweights] })
        if (failed.length) {
          state = 'unstable'
          const required = requiredBearingSquares(cursor)
          verdict = bearings < required ? `Needs support · ${bearings} of ${required} in contact.` : 'Would tip under the current load.'
        } else {
          verdict = `Stable here · ${bearings} ${bearings === 1 ? 'square' : 'squares'} supported.`
        }
      }
    }
    paintBridgeCursor(board, cursor, state)
    puzzle.querySelector('.placement-status').textContent = verdict
    tiles.forEach((tile, index) => {
      const cell = at(index)
      const rock = stone(cell.x, cell.y)
      const piece = map.get(index)
      const onPip = standsOn(cell, pip)
      const counter = counterweights.find(cat => standsOn(cell, cat))
      tile.className = rock ? 'chasm-stone' : piece ? `bridge-tile ${piece.color}` : ''
      if (rock && cell.y === pillarTops[cell.x]) tile.classList.add('ledge')
      if (cell.x === exit && cell.y === pillarTops[exit]) tile.classList.add('crossing-exit')
      if (falling.includes(piece)) tile.classList.add('falling')
      if (treating && ghost.some(mark => standsOn(mark, cell))) tile.classList.add('bridge-ghost')
      tile.innerHTML = `${onPip ? '<span class="bridge-cat pip-cat" aria-hidden="true">🐱</span>' : ''}${counter ? `<span class="bridge-cat ash-cat" title="${counter.name}" aria-hidden="true">${counter.name === 'Ash' ? '🐈‍⬛' : '🐈'}<small>🍪</small></span>` : ''}`
      tile.setAttribute('aria-label', `Row ${cell.y + 1}, column ${cell.x + 1}, ${rock ? 'stone' : piece?.name ?? 'empty'}${onPip ? ', Pip' : ''}${counter ? ', ' + counter.name : ''}`)
    })
  }

  pieces.forEach(piece => {
    piece.button = document.createElement('button')
    piece.button.type = 'button'
    piece.button.className = 'bridge-piece'
    piece.button.onclick = () => {
      selected = piece
      treating = false
      ghost = []
      update()
    }
    piece.button.ondragstart = event => {
      if (busy) return event.preventDefault()
      selected = piece
      treating = false
      event.dataTransfer.setDragImage(document.createElement('canvas'), 0, 0)
      event.dataTransfer.setData('application/x-ash-tetromino', piece.name)
    }
    tray.append(piece.button)
  })

  function update() {
    pieces.forEach(piece => {
      piece.button.disabled = busy || Boolean(piece.cells)
      piece.button.draggable = !piece.button.disabled
      piece.button.title = piece.cells ? 'Placed on the bridge' : 'Select to place'
      piece.button.setAttribute('aria-pressed', String(piece === selected && !treating))
      piece.button.innerHTML = `<span class="piece-mini ${piece.color}" aria-hidden="true">${piece.shape.map(([x, y]) => `<i style="--x:${x};--y:${y}"></i>`).join('')}</span><span>${piece.name}</span>`
    })
    rotate.disabled = busy || treating || !selected
    treat.disabled = busy
    treat.draggable = !busy
    treat.textContent = `🍪 Treat · ${counterweights.length} ${counterweights.length === 1 ? 'cat' : 'cats'} placed`
    treat.setAttribute('aria-pressed', String(treating))
    reset.disabled = busy
    left.disabled = busy || pip.x === 0
    right.disabled = busy
    jump.disabled = busy || (pip.x === 0 && pip.y === ledgeRow)
    drawBoard()
  }

  function surface(map, x) {
    for (let y = 0; y < height; y++) {
      if (supportAt(map, x, y)) return y
    }
  }

  function startingLedge() {
    const map = occupied()
    const first = { x: 0, y: surface(map, 0) }
    for (let x = 0; x < width && pillarTops[x] === ledgeRow; x++) {
      if (surface(map, x) === ledgeRow) return { x, y: ledgeRow }
    }
    return first
  }

  function animateReturn(from) {
    const cat = tiles[coordinates(pip.x, pip.y)].querySelector('.pip-cat')
    if (!cat?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const dx = from.x - pip.x
    const dy = from.y - pip.y
    const offset = (x, y) => `translate(calc(${x} * var(--tile)), calc(${y} * var(--tile)))`
    cat.animate([
      { transform: offset(dx, dy) },
      { transform: offset(dx / 2, Math.min(0, dy) - 1) },
      { transform: 'translate(0, 0)' },
    ], { duration: 450, easing: 'ease-out' })
  }

  async function jumpBack() {
    if (busy) return
    const from = pip
    pip = startingLedge()
    if (await settle() && puzzle.isConnected) {
      animateReturn(from)
      message('Pip jumps back to the starting ledge.')
    }
  }

  async function settle() {
    let failed = unstablePieces()
    if (!failed.length) { update(); return true }
    busy = true
    update()
    let retreatFrom = null
    while (failed.length) {
      if (failed.some(piece => piece.cells.some(cell => standsOn(cell, pip)))) {
        retreatFrom ??= pip
        pip = startingLedge()
      }
      counterweights = counterweights.filter(cat => !failed.some(piece => piece.cells.some(cell => standsOn(cell, cat))))
      drawBoard(failed)
      await new Promise(resolve => setTimeout(resolve, 430))
      if (!puzzle.isConnected) return false
      failed.forEach(piece => { piece.cells = null })
      if (retreatFrom) pip = startingLedge()
      failed = unstablePieces()
    }
    busy = false
    update()
    if (retreatFrom) {
      animateReturn(retreatFrom)
      message('The bridge gave way. Pip jumped back to the starting ledge.')
    } else {
      message('The bridge lost its balance or support. Fallen pieces are back in the tray.')
    }
    return false
  }

  function place(piece, cell) {
    if (busy || piece.cells) return
    const next = preview(piece, cell.x, cell.y)
    if (!next.valid) {
      message('That piece cannot fit there.')
      return
    }
    ghost = []
    piece.cells = next.cells
    selected = null
    message('')
    void settle()
  }

  function returnToTray(piece) {
    const others = occupied(piece)
    const loaded = piece.cells.some(square =>
      others.has(coordinates(square.x, square.y - 1))
      || [pip, ...counterweights].some(cat => standsOn(square, cat)))
    if (loaded) {
      message('Move the cats or pieces resting on this piece before removing it.')
      return
    }
    piece.cells = null
    message(`${piece.name} returned to the tray.`)
    void settle()
  }

  function dropTreat(cell) {
    ghost = []
    drawBoard()
    const map = occupied()
    if (!supportAt(map, cell.x, cell.y) || (cell.y > 0 && supportAt(map, cell.x, cell.y - 1))) {
      message('The treat needs an exposed surface.')
      return
    }
    const existing = counterweights.find(cat => standsOn(cell, cat))
    if (existing) {
      counterweights = counterweights.filter(cat => cat !== existing)
      message(`${existing.name} leaves the square.`)
    } else {
      const name = namedCats[nextCatNumber - 1] ?? `Cat ${nextCatNumber}`
      nextCatNumber++
      counterweights.push({ ...cell, weight: 2, name })
      message(`${name} settles in with the treat.`)
    }
    void settle()
  }

  async function step(direction) {
    if (busy) return
    const x = pip.x + direction
    if (x < 0 || x >= width) return
    const map = occupied()
    const y = surface(map, x)
    if (y === undefined || y > pip.y + 1 || (stone(x, y) && y > ledgeRow)) {
      await jumpBack()
      return
    }
    if (pip.y - y > 1) {
      message('Pip needs a neighboring surface within one square of this height.')
      return
    }
    pip = { x, y }
    message('')
    const stable = await settle()
    if (!stable || !puzzle.isConnected) return
    if (pip.x === exit && stone(pip.x, pip.y)) solve()
  }

  tiles.forEach((tile, index) => {
    const cell = at(index)
    function previewHere() {
      if (busy || (!selected && !treating)) return
      const next = treating ? { cells: [cell], valid: true } : preview(selected, cell.x, cell.y)
      ghost = next.cells
      ghostFits = next.valid
      drawBoard()
    }
    tile.onpointerenter = previewHere
    tile.onfocus = previewHere
    tile.onclick = () => {
      if (busy) return
      if (treating) dropTreat(cell)
      else if (selected) place(selected, cell)
      else {
        const piece = occupied().get(index)
        if (piece) returnToTray(piece)
      }
    }
    tile.ondragover = event => {
      const types = event.dataTransfer.types
      if (busy || !types.some(type => type === 'application/x-ash-tetromino' || type === 'application/x-ash-treat')) return
      event.preventDefault()
      if (types.includes('application/x-ash-treat')) {
        ghost = [cell]
        ghostFits = true
      } else {
        const next = preview(selected, cell.x, cell.y)
        ghost = next.cells
        ghostFits = next.valid
      }
      drawBoard()
    }
    tile.ondrop = event => {
      event.preventDefault()
      if (busy) return
      if (event.dataTransfer.types.includes('application/x-ash-treat')) {
        dropTreat(cell)
        return
      }
      const piece = pieces.find(item => item.name === event.dataTransfer.getData('application/x-ash-tetromino'))
      if (piece) place(piece, cell)
    }
  })
  board.onpointerleave = () => { if (!busy) { ghost = []; drawBoard() } }
  board.ondragleave = event => {
    if (!board.contains(event.relatedTarget)) { ghost = []; drawBoard() }
  }
  tray.ondragend = () => { ghost = []; update() }
  rotate.onclick = () => {
    selected.shape = rotateBridgeShape(selected.shape)
    update()
  }
  treat.onclick = () => { ghost = []; treating = true; update() }
  treat.ondragstart = event => {
    if (busy) return event.preventDefault()
    treating = true
    event.dataTransfer.setData('application/x-ash-treat', 'treat')
    event.dataTransfer.effectAllowed = 'copy'
  }
  treat.ondragend = () => { ghost = []; update() }
  jump.onclick = () => void jumpBack()
  left.onclick = () => void step(-1)
  right.onclick = () => void step(1)
  puzzle.onkeydown = event => {
    if (event.key !== 'Escape' || busy) return
    selected = null
    treating = false
    ghost = []
    update()
  }
  board.onkeydown = event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    void step(event.key === 'ArrowLeft' ? -1 : 1)
  }
  reset.onclick = () => {
    pieces.forEach(piece => { piece.cells = null })
    pip = { x: 0, y: ledgeRow }
    counterweights = []
    nextCatNumber = 1
    selected = null
    treating = false
    ghost = []
    message('')
    update()
  }

  update()
}

function dryerDuct(puzzle, message, solve) {
  const map = ['S..##', '##.#E', '...#.', '.#...', '...##']
  let row = 0
  let column = 0
  const moves = { up: [-1, 0], left: [0, -1], down: [1, 0], right: [0, 1] }
  puzzle.innerHTML = `<p>Guide Pip from the intake to the exit. Use the direction buttons or focus the duct map and use the arrow keys.</p>
    <div class="duct" role="group" aria-label="Duct map" tabindex="0"></div>
    <div class="directions">${Object.keys(moves).map(direction => `<button type="button" data-move="${direction}">${direction}</button>`).join('')}</div>`
  const duct = puzzle.querySelector('.duct')
  function update() {
    const description = map.map(line => [...line].map(cell =>
      ({ S: 'intake', E: 'exit', '#': 'wall', '.': 'open' })[cell]).join(', ')).join('. ')
    duct.setAttribute('aria-label', `Duct map by row. ${description}.`)
    duct.innerHTML = map.map((line, y) => [...line].map((cell, x) => {
      const pip = y === row && x === column
      return `<span aria-hidden="true" class="${cell === '#' ? 'wall' : ''} ${pip ? 'pip' : ''}">${pip ? 'Pip' : cell === 'E' ? 'Exit' : cell === 'S' ? 'In' : ''}</span>`
    }).join('')).join('')
    message(`Pip is at row ${row + 1}, column ${column + 1}.`)
  }
  function move(direction) {
    const [dy, dx] = moves[direction]
    const target = map[row + dy]?.[column + dx]
    if (!target || target === '#') {
      message(`Wall ahead. Pip is at row ${row + 1}, column ${column + 1}.`)
      return
    }
    row += dy
    column += dx
    if (target === 'E') solve()
    else update()
  }
  puzzle.querySelectorAll('[data-move]').forEach(button => {
    button.onclick = () => move(button.dataset.move)
  })
  puzzle.addEventListener('keydown', event => {
    if (!event.key.startsWith('Arrow')) return
    const direction = event.key.slice(5).toLowerCase()
    if (!Object.hasOwn(moves, direction)) return
    event.preventDefault()
    move(direction)
  })
  update()
}

function coreOverride(puzzle, message, solve) {
  puzzle.innerHTML = `<p class="readout">Boot sequence <strong>MOON → MOUSE → FISH</strong></p>
    <form><label for="override">Three-digit override code</label>
    <div class="actions"><input id="override" inputmode="numeric" maxlength="3" pattern="[0-9]{3}" required autocomplete="off">
    <button class="primary" type="submit">Restore corridor power</button></div></form>`
  puzzle.querySelector('form').onsubmit = event => {
    event.preventDefault()
    const input = puzzle.querySelector('input')
    if (input.value === '297') solve()
    else {
      message('Code rejected. Check the boot sequence and your service labels.')
      input.select()
    }
  }
}

function ending() {
  show(`<section class="hero ending">
    <div class="hero-copy"><p class="eyebrow">LAUNDRY ROOM RESTORED</p>
      <h1>Access granted.</h1>
      <p>On Saturday morning, the robots sleep through breakfast. Ash finds Foo in the laundry room with his crown on a peg and a scoop in his paw.</p>
      <p>“There’s a trick to the corners,” Foo says. He hangs the scoop back up for Ash. On the time sheet, under the robots’ names, Pip pencils in Monday morning.</p>
      <button class="primary" id="back" type="button">Back to the welcome screen</button>
    </div>
    <img class="cover" src="assets/laundry-room.jpg" width="1536" height="1024" alt="The two cats stand in front of the litter robots">
  </section><section class="mission"><h2>All barriers cleared</h2>${route(-1)}</section>`, 'All systems normal')
  scene.querySelector('#back').onclick = home
}

document.querySelector('#home').onclick = home
restart.onclick = () => {
  if (!window.confirm('Restart the mission and clear your progress?')) return
  saveProgress(0)
  home()
}
home()
