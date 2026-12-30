// Bundle the same authoring UI as the TV companion, without a pairing service.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('./', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');
const digest = text => createHash('sha256').update(text).digest('base64');
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

export async function standalone() {
  const { outputFiles } = await build({
    absWorkingDir: fileURLToPath(root),
    stdin: {
      contents: "import { studio } from './studio.js'; studio(document.getElementById('studio'));",
      resolveDir: fileURLToPath(root),
    },
    bundle: true, minify: false, write: false, target: 'es2020', format: 'iife',
  });
  const script = outputFiles[0].text;
  const css = (await read('phone.css')).replaceAll('\r\n', '\n') +
    '\npre { white-space: pre-wrap; overflow-wrap: anywhere; } details { margin-top: 24px; }';
  if (/<\/script/i.test(script) || /<\/style/i.test(css)) throw Error('Unsafe inline asset');
  const icon = 'data:image/svg+xml;base64,' + Buffer.from(await read('mark.svg')).toString('base64');
  const notices = await read('../../LICENSE') + '\n' + await read('THIRD_PARTY.txt');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${digest(script)}'; style-src 'sha256-${digest(css)}'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
  <title>FlipperCast Studio</title>
  <link rel="icon" href="${icon}">
  <style>${css}</style>
</head>
<body>
  <header><img src="${icon}" width="34" height="34" alt=""><strong>FlipperCast</strong><span class="tag">Offline editor</span></header>
  <main id="studio"></main>
  <noscript>Enable JavaScript to edit and simulate a package.</noscript>
  <dialog aria-labelledby="modal-title"></dialog>
  <div id="toast" role="status" hidden></div>
  <details><summary>Licences and notices</summary><pre>${escape(notices)}</pre></details>
  <script>${script}</script>
</body>
</html>
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw Error('Specify a new HTML output file');
  await writeFile(process.argv[2], await standalone(), { flag: 'wx' });
}
