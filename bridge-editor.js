'use strict'

const editorWidth = 18
const editorHeight = 10
const editorColors = { I: 'copper', L: 'violet', J: 'blue', T: 'teal', S: 'green', Z: 'rust', O: 'brass' }
const editor = document.querySelector('#bridge-editor')
const editorBoard = editor.querySelector('.chasm-grid')
const editorTray = editor.querySelector('.piece-tray')
const editorFeedback = editor.querySelector('.editor-feedback')
const editorBalance = editor.querySelector('.editor-balance')
const editorJson = document.querySelector('#layout-json')
const weightInput = document.querySelector('#cat-weight')
const editorExamples = {
  angle: {
    tops: [null, null, null, 5, 4],
    pieces: [{ kind: 'L', turns: 1, x: 3, y: 3 }, { kind: 'I', turns: 0, x: 3, y: 2 }],
    weights: [{ x: 3, y: 2, weight: 2 }, { x: 6, y: 2, weight: 1 }],
  },
  tee: {
    tops: [null, null, null, 6, 6],
    pieces: [{ kind: 'O', turns: 0, x: 3, y: 4 }, { kind: 'T', turns: 2, x: 3, y: 2 }],
    weights: [{ x: 3, y: 3, weight: 2 }, { x: 5, y: 3, weight: 1 }],
  },
}
const editorPillarPreset = () => Array.from({ length: editorWidth }, (_, x) =>
  crossingPillarTops[x] == null ? null : crossingPillarTops[x] + 2)

let pillarTops = editorPillarPreset()
let pieces = []
let weights = []
let tool = 'I'
let rotation = 0
let highlight = null
let drag = null

const tileKey = (x, y) => y * editorWidth + x
const rockAt = (x, y) => pillarTops[x] !== null && y >= pillarTops[x]
const at = index => ({ x: index % editorWidth, y: Math.floor(index / editorWidth) })
const occupied = () => new Map(pieces.flatMap(piece =>
  piece.cells.map(cell => [tileKey(cell.x, cell.y), piece])))
const sameCell = (a, b) => a.x === b.x && a.y === b.y
const catAt = cell => weights.find(weight => sameCell(weight, cell))

function cellsFor(kind, turns, x, y) {
  let shape = bridgeShapes[kind]
  for (let turn = 0; turn < turns; turn++) shape = rotateBridgeShape(shape)
  return shape.map(([dx, dy]) => ({ x: x + dx, y: y + dy }))
}

function stability() {
  let remaining = pieces
  const unstable = new Set()
  while (remaining.length) {
    const falling = unbalancedBridgePieces({
      pieces: remaining, pillarTops, width: editorWidth, height: editorHeight, weights,
    })
    if (!falling.length) break
    falling.forEach(piece => unstable.add(piece))
    remaining = remaining.filter(piece => !unstable.has(piece))
  }
  return unstable
}

function selectTool(next) {
  if (tool !== next) rotation = 0
  tool = next
  highlight = null
  draw()
}

function candidate(cell, moved = null) {
  const kind = moved?.piece.kind ?? tool
  const turns = moved?.piece.turns ?? rotation
  const map = occupied()
  const solid = (x, y) => x >= 0 && x < editorWidth && y >= 0 && y < editorHeight
    && (rockAt(x, y) || (map.has(tileKey(x, y)) && map.get(tileKey(x, y)) !== moved?.piece))
  function placementAt(x, y) {
    const cells = cellsFor(kind, turns, x, y)
    const valid = cells.every(square => square.x >= 0 && square.x < editorWidth
      && square.y >= 0 && square.y < editorHeight && !solid(square.x, square.y)
      && !catAt({ x: square.x, y: square.y + 1 }))
    return { kind, turns, x, y, cells, valid }
  }
  const shape = cellsFor(kind, turns, 0, 0).map(square => [square.x, square.y])
  if (moved && !solid(cell.x, cell.y)) return placementAt(cell.x - moved.dx, cell.y - moved.dy)
  return snapBridgePlacement(shape, cell, solid, placementAt)
}

function drawPreview() {
  const preview = highlight && (drag?.piece || Object.hasOwn(bridgeShapes, tool))
    ? candidate(highlight, drag) : null
  editorBoard.className = preview ? `chasm-grid piece-cursor ${editorColors[preview.kind]}` : 'chasm-grid'
  paintBridgeCursor(editorBoard, preview?.cells ?? [], preview?.valid ? 'fits' : 'blocked')
}

function draw() {
  const map = occupied()
  const unstable = stability()
  editorBalance.textContent = !pieces.length ? 'No pieces placed'
    : unstable.size ? `${unstable.size} unstable ${unstable.size === 1 ? 'piece' : 'pieces'}` : 'Balanced'
  editorBalance.dataset.unstable = String(unstable.size > 0)
  editorTiles.forEach((tile, index) => {
    const cell = at(index)
    const rock = rockAt(cell.x, cell.y)
    const piece = map.get(index)
    const weight = catAt(cell)
    const failed = unstable.has(piece)
    tile.className = rock ? 'chasm-stone' : piece ? `bridge-tile ${editorColors[piece.kind]}` : ''
    if (rock && cell.y === pillarTops[cell.x]) tile.classList.add('ledge')
    if (failed) tile.classList.add('editor-unstable')
    tile.draggable = Boolean(piece) && !weight
    tile.innerHTML = weight ? `<span class="bridge-cat editor-cat" aria-hidden="true">🐈<small>${weight.weight}</small></span>` : ''
    tile.setAttribute('aria-label', `Row ${cell.y + 1}, column ${cell.x + 1}, ${rock ? 'pillar' : piece ? piece.kind + ' piece' : 'empty'}${failed ? ', unstable' : ''}${weight ? ', cat weight ' + weight.weight : ''}`)
  })
  editorTools.forEach(button => {
    const kind = button.dataset.tool
    button.setAttribute('aria-pressed', String(kind === tool))
    if (!Object.hasOwn(bridgeShapes, kind)) return
    const shape = cellsFor(kind, kind === tool ? rotation : 0, 0, 0)
    button.innerHTML = `<span class="piece-mini ${editorColors[kind]}" aria-hidden="true">${shape.map(cell => `<i style="--x:${cell.x};--y:${cell.y}"></i>`).join('')}</span>${kind}`
  })
  editor.querySelector('.rotate-piece').disabled = !Object.hasOwn(bridgeShapes, tool)
  drawPreview()
}

function apply(cell, moved = null) {
  const map = occupied()
  const key = tileKey(cell.x, cell.y)
  const piece = map.get(key)
  const weight = catAt(cell)
  if (moved || Object.hasOwn(bridgeShapes, tool)) {
    const result = candidate(cell, moved)
    if (!result.valid) return 'The piece would overlap a pillar, another piece, a cat, or the edge.'
    if (moved?.piece.cells.some(square => catAt(square))) return 'Remove the cats on that piece before moving it.'
    const { valid, ...placed } = result
    pieces = pieces.filter(item => item !== moved?.piece).concat(placed)
  } else if (tool === 'pillar') {
    if (pieces.some(item => item.cells.some(square => square.x === cell.x && square.y >= cell.y))
      || weights.some(cat => cat.x === cell.x && cat.y !== cell.y)) return 'Clear pieces and cats from the column before raising the pillar.'
    pillarTops[cell.x] = cell.y
  } else if (tool === 'cat') {
    if ((!piece && !rockAt(cell.x, cell.y)) || (cell.y > 0
      && (map.has(tileKey(cell.x, cell.y - 1)) || rockAt(cell.x, cell.y - 1)))) return 'Place the cat on an exposed square.'
    if (!weightInput.reportValidity()) return 'Choose a cat weight from 1 to 9.'
    weights = weights.filter(item => item !== weight).concat({ ...cell, weight: weightInput.valueAsNumber })
  } else if (weight) {
    weights = weights.filter(item => item !== weight)
  } else if (piece) {
    pieces = pieces.filter(item => item !== piece)
    weights = weights.filter(item => !piece.cells.some(square => sameCell(item, square)))
  } else if (rockAt(cell.x, cell.y)) {
    pillarTops[cell.x] = null
    weights = weights.filter(item => item.x !== cell.x || map.has(tileKey(item.x, item.y)))
  }
  return ''
}

function edit(cell, moved = null) {
  editorFeedback.textContent = apply(cell, moved)
  draw()
}

editorTray.innerHTML = Object.keys(bridgeShapes).map(kind =>
  `<button type="button" class="bridge-piece" data-tool="${kind}" draggable="true"></button>`).join('')
editorBoard.style.setProperty('--columns', editorWidth)
editorBoard.innerHTML = Array.from({ length: editorWidth * editorHeight }, () => '<button type="button"></button>').join('')
  + '<span class="shape-overlay" aria-hidden="true"></span>'
const editorTiles = [...editorBoard.querySelectorAll('button')]
const editorTools = [...editor.querySelectorAll('[data-tool]')]

editorTools.forEach(button => {
  button.onclick = () => selectTool(button.dataset.tool)
  button.ondragstart = event => {
    if (!Object.hasOwn(bridgeShapes, button.dataset.tool)) return
    selectTool(button.dataset.tool)
    event.dataTransfer.setDragImage(document.createElement('canvas'), 0, 0)
    event.dataTransfer.setData('application/x-ash-editor', 'new')
  }
})

editorTiles.forEach((tile, index) => {
  const cell = at(index)
  tile.onclick = () => edit(cell)
  tile.onpointerenter = () => { highlight = cell; drawPreview() }
  tile.ondragstart = event => {
    const piece = occupied().get(index)
    if (!piece) return event.preventDefault()
    drag = { piece, dx: cell.x - piece.x, dy: cell.y - piece.y }
    event.dataTransfer.setDragImage(document.createElement('canvas'), 0, 0)
    event.dataTransfer.setData('application/x-ash-editor', 'move')
  }
  tile.ondragover = event => {
    if (!event.dataTransfer.types.includes('application/x-ash-editor')) return
    event.preventDefault()
    highlight = cell
    drawPreview()
  }
  tile.ondrop = event => {
    if (!event.dataTransfer.types.includes('application/x-ash-editor')) return
    event.preventDefault()
    const moved = drag
    drag = null
    edit(cell, moved)
  }
})

editorBoard.onpointerleave = () => { highlight = null; drawPreview() }
editor.ondragend = () => { drag = null; highlight = null; drawPreview() }
editor.querySelector('.rotate-piece').onclick = () => { rotation = (rotation + 1) % 4; draw() }
editor.querySelector('#load-example').onclick = () => {
  if ((pieces.length || weights.length) && !window.confirm('Replace the current layout with this example?')) return
  const example = editorExamples[editor.querySelector('#bridge-examples').value]
  pillarTops = example ? Array.from({ length: editorWidth }, (_, x) => example.tops[x] ?? null) : editorPillarPreset()
  pieces = example?.pieces.map(piece => ({ ...piece, cells: cellsFor(piece.kind, piece.turns, piece.x, piece.y) })) ?? []
  weights = example?.weights.map(weight => ({ ...weight })) ?? []
  editorFeedback.textContent = example ? 'Weight 1 marks Pip. Erase the weight 2 cat to see what tips.' : ''
  draw()
}
editor.querySelector('#clear-editor').onclick = () => {
  if ((pieces.length || weights.length) && !window.confirm('Clear the current bridge layout?')) return
  pillarTops = Array(editorWidth).fill(null)
  pieces = []
  weights = []
  editorFeedback.textContent = ''
  draw()
}

document.querySelector('#export-layout').onclick = () => {
  editorJson.value = JSON.stringify({
    version: 1, pillarTops, pieces: pieces.map(({ kind, turns, x, y }) => ({ kind, turns, x, y })), weights,
  }, null, 2)
  editorJson.select()
  editorFeedback.textContent = 'Layout exported to the text box below.'
}

document.querySelector('#load-layout').onclick = () => {
  try {
    const layout = JSON.parse(editorJson.value)
    const inside = (x, y) => Number.isInteger(x) && x >= 0 && x < editorWidth
      && Number.isInteger(y) && y >= 0 && y < editorHeight
    if (layout?.version !== 1 || !Array.isArray(layout.pillarTops) || layout.pillarTops.length !== editorWidth
      || !layout.pillarTops.every(top => top === null || inside(0, top))
      || !Array.isArray(layout.pieces) || !Array.isArray(layout.weights)) throw new Error()
    const nextOccupancy = new Set()
    const nextPieces = layout.pieces.map(({ kind, turns, x, y }) => {
      if (!Object.hasOwn(bridgeShapes, kind) || !Number.isInteger(turns) || turns < 0 || turns > 3 || !inside(x, y)) throw new Error()
      const cells = cellsFor(kind, turns, x, y)
      for (const cell of cells) {
        const index = tileKey(cell.x, cell.y)
        if (!inside(cell.x, cell.y) || nextOccupancy.has(index) || (layout.pillarTops[cell.x] !== null && cell.y >= layout.pillarTops[cell.x])) throw new Error()
        nextOccupancy.add(index)
      }
      return { kind, turns, x, y, cells }
    })
    const supports = (x, y) => nextOccupancy.has(tileKey(x, y)) || (layout.pillarTops[x] !== null && y >= layout.pillarTops[x])
    const seenCats = new Set()
    const nextWeights = layout.weights.map(({ x, y, weight }) => {
      const index = tileKey(x, y)
      if (!inside(x, y) || !Number.isInteger(weight) || weight < 1 || weight > 9 || seenCats.has(index)
        || !supports(x, y) || (y > 0 && supports(x, y - 1))) throw new Error()
      seenCats.add(index)
      return { x, y, weight }
    })
    pillarTops = layout.pillarTops
    pieces = nextPieces
    weights = nextWeights
    editorFeedback.textContent = 'Layout loaded.'
    draw()
  } catch {
    editorFeedback.textContent = 'That layout could not be loaded. Paste an exported layout with valid pieces, pillars, and cat weights.'
  }
}

draw()
