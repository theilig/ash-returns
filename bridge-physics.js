'use strict'

const bridgePieceWeight = .01
const crossingPillarTops = Object.freeze([2, 2, 2, 5, 5, null, null, null, 1, 1])
const crossingLevels = [
  {
    title: 'Level 1 · Across the gap',
    pillarTops: [2, 2, null, null, 2, 2], skyRows: 2, pieces: ['I'], treats: false,
    description: '',
    hints: ['Select the I, then place it across the gap with one end resting on each side.'],
  },
  {
    title: 'Level 2 · A balancing act',
    pillarTops: [2, 2, 2, null, null, 1, 1], skyRows: 2, pieces: ['I'], treats: true,
    description: '',
    hints: ['Try the beam with two squares resting on the near side.', 'A treat can persuade a cat to stay on the supported end.'],
  },
  {
    title: 'Level 3 · The crossing', pillarTops: crossingPillarTops, skyRows: 5,
    pieces: ['T', 'S', 'I', 'L', 'O'], treats: true,
    description: 'Guide Pip from the left door to the right door.',
  },
]
const bridgeShapes = {
  I: [[0, 0], [1, 0], [2, 0], [3, 0]],
  L: [[0, 0], [0, 1], [0, 2], [1, 2]],
  J: [[1, 0], [1, 1], [0, 2], [1, 2]],
  T: [[0, 0], [1, 0], [2, 0], [1, 1]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
  O: [[0, 0], [1, 0], [0, 1], [1, 1]],
}

function bridgeDoorIsBlocked(pieces, column, floorRow) {
  return pieces.some(piece => piece.cells?.some(cell => cell.x === column && cell.y < floorRow))
}

function bridgeFallPivot(piece, pieces, pillarTops, weights) {
  const otherCells = new Set(pieces.filter(other => other !== piece).flatMap(other =>
    (other.cells ?? []).map(cell => `${cell.x},${cell.y}`)))
  const contacts = piece.cells.filter(cell =>
    (pillarTops[cell.x] != null && cell.y + 1 >= pillarTops[cell.x]) || otherCells.has(`${cell.x},${cell.y + 1}`))
    .sort((a, b) => a.x - b.x)
  const ownCenter = piece.cells.reduce((sum, cell) => sum + cell.x + .5, 0) / piece.cells.length
  const loads = weights.filter(weight => piece.cells.some(cell => cell.x === weight.x && cell.y === weight.y))
  const center = (ownCenter * bridgePieceWeight + loads.reduce((sum, weight) => sum + (weight.x + .5) * weight.weight, 0))
    / (bridgePieceWeight + loads.reduce((sum, weight) => sum + weight.weight, 0))
  const chasm = pillarTops.map((top, x) => top === null ? x + .5 : null).filter(x => x !== null)
  const gapCenter = chasm.length ? chasm.reduce((a, b) => a + b, 0) / chasm.length : pillarTops.length / 2
  const first = contacts[0]
  const last = contacts.at(-1)
  const direction = first && center < first.x ? -1 : last && center > last.x + 1 ? 1 : gapCenter < ownCenter ? -1 : 1
  const pivot = direction < 0 ? first : last
  return {
    direction,
    x: pivot ? pivot.x + (direction > 0 ? 1 : 0) : ownCenter,
    y: pivot ? pivot.y + 1 : Math.max(...piece.cells.map(cell => cell.y)) + 1,
  }
}

function rotateBridgeShape(shape) {
  const bottom = Math.max(...shape.map(([, y]) => y))
  return shape.map(([x, y]) => [bottom - y, x])
}

// Draw the footprint on a transparent layer so hovering a support never boxes it in.
function paintBridgeCursor(board, cells, state) {
  const layer = board.querySelector('.shape-overlay')
  layer.className = 'shape-overlay ' + state
  layer.innerHTML = cells.map(({ x, y }) =>
    `<i style="left:calc(${x} * var(--tile));top:calc(${y} * var(--tile))"></i>`).join('')
}

function requiredBearingSquares(cells) {
  const uprightBeam = cells.length === 4 && cells.every(cell => cell.x === cells[0].x)
  return uprightBeam ? 1 : 2
}

// On a solid target, rest a bottom-facing square of the shape on that column.
function snapBridgePlacement(shape, target, solid, placementAt) {
  if (!solid(target.x, target.y)) return placementAt(target.x, target.y)
  let surface = target.y
  while (surface > 0 && solid(target.x, surface - 1)) surface--

  const feet = shape.filter(([x, y]) => !shape.some(([a, b]) => a === x && b === y + 1))
    .sort(([a], [b]) => a - b)
  let fallback
  for (const [dx, dy] of feet) {
    const placement = placementAt(target.x - dx, surface - dy - 1)
    if (!fallback || (!fallback.valid && placement.valid)) fallback = placement
    if (placement.valid && placement.cells.filter(({ x, y }) => solid(x, y + 1)).length >= requiredBearingSquares(placement.cells)) {
      return placement
    }
  }
  return fallback
}

// Resolve a load path to stone before transferring weight back down that path.
// Contacts span the full width of a cell.
function unbalancedBridgePieces({ pieces, pillarTops, width, height, weights }) {
  const coordinates = (x, y) => y * width + x
  const map = new Map(pieces.flatMap(piece => (piece.cells ?? [])
    .map(({ x, y }) => [coordinates(x, y), piece])))
  const supportAt = (x, y) => pillarTops[x] != null && y >= pillarTops[x]
    ? 'stone' : map.get(coordinates(x, y))
  const pending = pieces.filter(piece => piece.cells)
  const bearings = new Map()
  const supported = []
  let found = true
  while (found && pending.length) {
    found = false
    for (const piece of [...pending]) {
      const contacts = piece.cells.flatMap(({ x, y }) => {
        if (y + 1 >= height) return []
        const support = supportAt(x, y + 1)
        return support === 'stone' || bearings.has(support) ? [{ x, support }] : []
      }).sort((a, b) => a.x - b.x)
      if (contacts.length < requiredBearingSquares(piece.cells)) continue
      bearings.set(piece, contacts)
      supported.push(piece)
      pending.splice(pending.indexOf(piece), 1)
      found = true
    }
  }
  const loads = new Map(supported.map(piece => [piece, {
    weight: bridgePieceWeight,
    moment: bridgePieceWeight * piece.cells.reduce((sum, cell) => sum + cell.x + .5, 0) / 4,
  }]))
  for (const position of weights) {
    const target = loads.get(map.get(coordinates(position.x, position.y)))
    if (!target) continue
    target.weight += position.weight
    target.moment += position.weight * (position.x + .5)
  }
  for (const piece of supported.reverse()) {
    const load = loads.get(piece)
    const center = load.moment / load.weight
    const contacts = bearings.get(piece)
    const first = contacts[0]
    const last = contacts.at(-1)
    const low = first.x
    const high = last.x + 1
    if (center < low - 1e-8 || center > high + 1e-8) {
      pending.push(piece)
      continue
    }
    // Resolve a load on either side of a gap into two vertical reactions.
    const before = contacts.findLast(contact => contact.x <= center) ?? first
    const after = contacts.find(contact => contact.x + 1 >= center) ?? last
    const leftEdge = Math.min(center, before.x + 1)
    const rightEdge = Math.max(center, after.x)
    const share = rightEdge === leftEdge ? 1 : (rightEdge - center) / (rightEdge - leftEdge)
    for (const [contact, edge, fraction] of [[before, leftEdge, share], [after, rightEdge, 1 - share]]) {
      const target = loads.get(contact.support)
      if (!target || !fraction) continue
      target.weight += load.weight * fraction
      target.moment += load.weight * fraction * edge
    }
  }
  return pending
}
