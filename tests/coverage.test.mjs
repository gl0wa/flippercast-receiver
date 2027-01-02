import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkCoverage } from './coverage.mjs'

test('each shipped app needs its own completed interaction test', () => {
  const pass = { name: '[app:org.example.one] OK updates the counter' }
  const one = ['org.example.one']
  assert.equal(checkCoverage(one, [pass, pass]), 1)
  assert.throws(() => checkCoverage([...one, 'org.example.new'], [pass, pass]), /org.example.new/)
  assert.throws(() => checkCoverage(one, [{ name: 'one opens' }]), /No passing interaction/)
  assert.throws(() => checkCoverage(['org.example.new'], [pass, { name: '[app:org.example.new]' }]), /unbundled/)
  for (const flag of ['skip', 'todo']) {
    assert.throws(() => checkCoverage(one, [{...pass, [flag]: true}]), /Incomplete test/)
  }
})
