// Bundle local checkouts only. See README for the pinned inputs.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const root = new URL('./', import.meta.url);
const repo = name => new URL('../../../flippercast-' + name + '/', root);
const read = (project, name) => readFileSync(new URL(name, repo(project)), 'utf8');
const output = (file, value) => writeFileSync(new URL(file, root), value);
const { build } = createRequire(new URL('package.json', repo('sdk')))('esbuild');
const sdk = await import(new URL('dist/sdk.js', repo('sdk')));
const notices = ['sdk', 'catalog', 'apps', 'dice'].map(project => {
  const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: fileURLToPath(repo(project)) }).toString().trim();
  return 'https://github.com/gl0wa/flippercast-' + project + '/tree/' + sha + '\n' + read(project, 'LICENSE');
});
const sources = [];
for (const [project, prefix] of [['catalog', 'public/'], ['dice', '']]) {
  const catalog = sdk.parse('catalog', Buffer.from(read(project, prefix + 'catalog.json')));
  const files = {};
  for (const release of catalog.releases) {
    const bytes = readFileSync(new URL(prefix + release.path, repo(project)));
    await sdk.verifyPackage(bytes, release);
    files[release.sha256] = bytes.toString();
  }
  sources.push({ catalog, files });
}
// The TV supplies the runtime and SDK. The sample bridge supplies board and permissions.
const exampleHost = sdk.parse('capabilities', Buffer.from(read('sdk', 'examples/capabilities.json')));
exampleHost.runtime = exampleHost.sdk = '1.1.0';
output('snapshots.js', 'export const snapshots = ' + JSON.stringify(sources, null, 2) + ';\n' +
  'export const exampleHost = ' + JSON.stringify(exampleHost, null, 2) + ';\n');
output('sdk.js', read('sdk', 'dist/sdk.js'));
await build({
  entryPoints: [fileURLToPath(new URL('node_modules/jsqr/dist/jsQR.js', root))],
  outfile: fileURLToPath(new URL('qr.js', root)), bundle: true, minify: false,
  format: 'esm', target: 'es2020', platform: 'browser',
});
output('THIRD_PARTY.txt', [...notices, read('sdk', 'dist/THIRD_PARTY.txt'),
  'jsQR 1.4.0 bundled without minification from https://github.com/cozmo/jsQR\n' +
  readFileSync(new URL('node_modules/jsqr/LICENSE', root), 'utf8')].join('\n\n').trimEnd() + '\n');
