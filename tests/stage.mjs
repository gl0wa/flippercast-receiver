import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { standalone } from '../web/phone/standalone.mjs'

// Build once. CI uploads this exact directory only after all checks pass.
export async function stage(directory) {
  mkdirSync(directory)
  mkdirSync(join(directory, 'studio'))
  mkdirSync(join(directory, 'tv'))
  writeFileSync(join(directory, 'studio/index.html'), await standalone())
  for (const file of ['index.html', 'channel.mjs', 'frame.mjs']) {
    copyFileSync(new URL('../web/' + file, import.meta.url), join(directory, file))
  }
  const tv = new URL('../web/tv/', import.meta.url)
  for (const file of readdirSync(tv, { withFileTypes: true })) {
    if (file.isFile() && /^(?:index\.html|THIRD_PARTY\.txt|[\w.-]+\.(?:js|css|png))$/.test(file.name)) {
      copyFileSync(new URL(file.name, tv), join(directory, 'tv', file.name))
    }
  }
}
