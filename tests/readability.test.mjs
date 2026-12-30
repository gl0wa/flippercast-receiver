import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('shipped JavaScript keeps readable lines and SDK symbols', () => {
  // Catch accidental one-line bundles. Generated tables and schema literals can be long.
  for (const file of ['frame.mjs', 'channel.mjs', 'tv/sdk.js', 'phone/sdk.js', 'phone/qr.js']) {
    const source = readFileSync(new URL('../web/' + file, import.meta.url), 'utf8')
    assert.ok(source.length / source.split('\n').length < 150, file)
    if (file.endsWith('sdk.js')) assert.match(source, /function verifyPackage\(/)
  }
})
