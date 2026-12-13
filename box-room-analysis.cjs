const { readFileSync } = require('node:fs')
const { runInNewContext } = require('node:vm')

function buildBoxRoomModel(rules) {
  const ids = Array.from(rules, rule => rule.id)
  if (!ids.length || ids.length > 16) throw new Error('Analysis supports 1–16 boxes.')
  const size = 2 ** ids.length
  const validMasks = new Uint16Array(size)
  const solutions = []
  for (let state = 0; state < size; state++) {
    const cats = Object.fromEntries(ids.map((id, index) => [id, Boolean(state & (1 << index))]))
    let valid = 0
    rules.forEach((rule, index) => {
      if (cats[rule.id] === rule.test(cats)) valid |= 1 << index
    })
    validMasks[state] = valid
    if (valid === size - 1) solutions.push(state)
  }
  return { ids, validMasks, solutions }
}

// Convert exact satisfied-clue counts to counts satisfying at least each subset.
function sumOverSupersets(counts) {
  for (let step = 1; step < counts.length; step *= 2) {
    for (let block = 0; block < counts.length; block += 2 * step) {
      for (let offset = 0; offset < step; offset++) {
        counts[block + offset] += counts[block + offset + step]
      }
    }
  }
}

// Each round uses only previously settled boxes plus at most maxGroupSize clues.
// This measures proof size, not how easy those proofs are for a human to spot.
function analyzeDeductions(model, maxGroupSize = 3) {
  const { ids, validMasks } = model
  const size = validMasks.length
  const popcount = new Uint8Array(size)
  const groups = []
  for (let mask = 1; mask < size; mask++) {
    popcount[mask] = popcount[mask >> 1] + (mask & 1)
    if (popcount[mask] <= maxGroupSize) groups.push(mask)
  }
  groups.sort((a, b) => popcount[a] - popcount[b] || a - b)
  let knownMask = 0
  let knownValues = 0
  const rounds = []
  while (knownMask !== size - 1) {
    const unknown = ids.map((id, index) => index).filter(index => !(knownMask & (1 << index)))
    const total = new Uint32Array(size)
    const occupied = new Map(unknown.map(index => [index, new Uint32Array(size)]))
    for (let state = 0; state < size; state++) {
      if ((state & knownMask) !== knownValues) continue
      const valid = validMasks[state]
      total[valid]++
      for (const index of unknown) {
        if (state & (1 << index)) occupied.get(index)[valid]++
      }
    }
    sumOverSupersets(total)
    for (const counts of occupied.values()) sumOverSupersets(counts)
    const deductions = []
    for (const index of unknown) {
      for (const group of groups) {
        if (!total[group]) throw new Error('The current deductions contradict a clue group.')
        const count = occupied.get(index)[group]
        if (count !== 0 && count !== total[group]) continue
        deductions.push({
          id: ids[index], occupied: count !== 0,
          clues: ids.filter((id, i) => group & (1 << i)),
        })
        knownMask |= 1 << index
        if (count) knownValues |= 1 << index
        break
      }
    }
    if (!deductions.length) break
    rounds.push(deductions)
  }
  return { maxGroupSize, settled: popcount[knownMask], rounds }
}

module.exports = { buildBoxRoomModel, analyzeDeductions }

if (require.main === module) {
  const rules = runInNewContext(`${readFileSync(`${__dirname}/box-room.js`, 'utf8')}; boxRoomRules`)
  const model = buildBoxRoomModel(rules)
  const profiles = [1, 2, 3].map(limit => {
    const result = analyzeDeductions(model, limit)
    return { maxCluesPerDeduction: limit, settled: result.settled, boxesPerRound: result.rounds.map(round => round.length) }
  })
  console.log(JSON.stringify({ boxes: model.ids.length, solutions: model.solutions.length, profiles }, null, 2))
}
