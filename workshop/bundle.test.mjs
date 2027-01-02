import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

test('the shipped Workshop matches its reviewed source files', () => {
  const read = name => readFileSync(new URL(name + '.js', import.meta.url), 'utf8')
  const parts = ['runtime','bench','school','living','arcade','icons']
  assert.equal(parts.map(read).join('\n;\n'),read('../web/tv/workshop'))
})
