import assert from 'node:assert/strict'

// Count completed tests, never source text, suite names or the number of cards.
export function checkCoverage(ids, results) {
  const passed = new Set()
  assert.ok(ids.length, 'Empty catalogue')
  assert.equal(new Set(ids).size, ids.length, 'Duplicate app ID in the bundled catalogues')
  for (const result of results) {
    assert.ok(!result.skip && !result.todo, 'Incomplete test: ' + result.name)
    const match = /^\[app:([^\]]+)\]/.exec(result.name)
    if (match) passed.add(match[1])
  }
  const missing = ids.filter(id => !passed.has(id))
  const stale = [...passed].filter(id => !ids.includes(id))
  assert.deepEqual(missing, [], 'No passing interaction test for ' + missing.join(', '))
  assert.deepEqual(stale, [], 'Interaction test references an unbundled app: ' + stale.join(', '))
  return passed.size
}
