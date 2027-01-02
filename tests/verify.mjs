import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { run } from 'node:test'
import { spec } from 'node:test/reporters'
import { pipeline } from 'node:stream/promises'
import { checkCoverage } from './coverage.mjs'
import { stage } from './stage.mjs'

function discover(dir) {
  return readdirSync(dir, {withFileTypes:true}).flatMap(entry => {
    const path = join(dir, entry.name)
    if (entry.isDirectory() && entry.name !== 'node_modules') return discover(path)
    return entry.isFile() && entry.name.endsWith('.test.mjs') ? [path] : []
  })
}

const scratch = mkdtempSync(join(tmpdir(), 'flippercast-'))
try {
  const site = process.argv[2] ? resolve(process.argv[2]) : join(scratch, 'site')
  await stage(site)
  process.env.FLIPPERCAST_TEST_SITE = site
  const files = ['tests', 'web', 'workshop'].flatMap(discover).sort()
  const results = []
  const stream = run({ files, concurrency: 3 })
  stream.on('test:fail', () => { process.exitCode = 1 })
  stream.on('test:pass', ({name, skip, todo}) => results.push({name, skip, todo}))
  await pipeline(stream, new spec(), process.stdout, { end:false })
  if (!process.exitCode) {
    const source = readFileSync(join(site, 'tv/snapshot.js'), 'utf8')
    const snapshot = JSON.parse(source.split('const snapshot = ')[1].trim().replace(/;$/, ''))
    const ids = snapshot.flatMap(s => s.catalog.releases.map(r => r.manifest.id))
    const count = checkCoverage(ids, results)
    console.log('Verified interaction tests for all ' + count + ' bundled apps.')
  }
} finally {
  rmSync(scratch, {recursive:true, force:true})
}
