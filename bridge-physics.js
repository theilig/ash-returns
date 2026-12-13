'use strict'

const bridgePieceWeight = .01
const crossingPillarTops = Object.freeze([2, 2, 2, 5, 5, null, null, null, 1, 1])
const bridgeShapes = {
  I: [[0, 0], [1, 0], [2, 0], [3, 0]],
  L: [[0, 0], [0, 1], [0, 2], [1, 2]],
  J: [[1, 0], [1, 1], [0, 2], [1, 2]],
  T: [[0, 0], [1, 0], [2, 0], [1, 1]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
  O: [[0, 0], [1, 0], [0, 1], [1, 1]],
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
