import { read } from './imports.js';
import { limits, makeRelease, parse, verifyPackage } from './sdk.js';
import { $, el, box, title, button, field, note, task, sheet, artwork, encode, serialize, save } from './ui.js';

const templates = {
  action: ['Pocket Dice', 'D6', 'games', 'Press OK to roll the dice.',
    { type: 'action', label: 'Roll', action: { type: 'roll', count: 1, sides: 6 } }],
  controller: ['Gamepad Check', 'PAD', 'tools', 'Check inputs for each player.', { type: 'controller', players: 2 }],
  signal: ['Wi-Fi Monitor', 'RF', 'tools', 'View local Wi-Fi observations.', { type: 'signal', bands: ['wifi'] }],
  player: ['SD Player', 'MP3', 'media', 'Play audio from a memory card.', { type: 'player' }],
};
function permissions(main) {
  switch (main.type) {
    case 'signal': return main.bands.map(b => 'signal.' + b);
    case 'player': return ['player.sd'];
    case 'controller': return ['controller.input'];
    default: return [];
  }
}
function template(type) {
  const [name, glyph, category, description, main] = templates[type];
  return { schemaVersion: '1.0.0', manifest: {
    schemaVersion: '1.0.0', id: 'org.example.' + type, version: '1.0.0', name, description,
    author: 'My Studio', source: 'https://github.com/yourname/yourapp', license: 'MIT', category,
    artwork: { glyph, color: '#155D52' }, entry: 'main', runtime: '^1.0.0', sdk: '^1.0.0',
    boards: ['any'], modes: ['local', 'hybrid'], permissions: permissions(main),
  }, main: JSON.parse(JSON.stringify(main)) };
}

function simulator(pkg) {
  const { main, manifest } = pkg;
  const output = el('output', {}, 'Press OK to start');
  let position = 0, playing = false;
  function input(key) {
    position += key === 'left' ? -1 : key === 'right' ? 1 : 0;
    if (key === 'ok') playing = !playing;
    switch (main.type) {
      case 'action':
        if (key === 'ok') {
          const values = Array.from({ length: main.action.count }, () => Math.floor(Math.random() * main.action.sides) + 1);
          output.textContent = main.label + ' · ' + values.join(' + ') + ' = ' + values.reduce((a, b) => a + b);
        }
        break;
      case 'player':
        output.textContent = (playing ? 'Playing' : 'Paused') + ' · Example track ' + (1 + (position % 3 + 3) % 3);
        break;
      case 'signal':
        output.textContent = main.bands[(position % main.bands.length + main.bands.length) % main.bands.length] +
          (playing ? ' · Sample −62 dBm' : ' · Paused');
        break;
      case 'controller':
        output.textContent = 'Player ' + (1 + (position % main.players + main.players) % main.players) + ' · ' + key;
    }
  }
  sheet('Simulator', box('screen', artwork(manifest.artwork), title(manifest.name), output),
    note('Local simulation with sample data. No hardware access.'),
    box('actions', main.type !== 'action' && button('Left', () => input('left')),
      button('OK', () => input('ok'), 'primary'), main.type !== 'action' && button('Right', () => input('right'))));
}

function publish(pkg, release) {
  const m = pkg.manifest;
  const draft = el('textarea', { rows: 10, readOnly: true, value: [
    'Catalogue review request for ' + m.name, m.id + ' v' + m.version,
    'Public source: ' + m.source, 'Full commit and package path: [fill in]',
    'File: ' + release.path + ' (' + release.size + ' bytes)', 'SHA-256: ' + release.sha256,
    'License: ' + m.license, 'Permissions: ' + (m.permissions.join(', ') || 'none'),
    'Modes: ' + m.modes.join(', '), 'Boards: ' + m.boards.join(', '),
    'Rights, permission rationale, tests and limitations: [fill in]',
  ].join('\n') });
  sheet('Submit to GitHub',
    note('A GitHub account is required for public contributions. Independent catalogues need no central review.'),
    el('ol', {}, el('li', {}, 'Replace sample IDs, author and source. Publish the exact exported files in your public repository.'),
      el('li', {}, 'Copy this draft, add the commit and test results, and check for private information.'),
      el('li', {}, 'Open GitHub, paste the draft and submit a public issue. Inclusion requires a reviewed pull request.')),
    field('Review request', draft), button('Select draft', () => { draft.focus(); draft.select(); }),
    box('notice', 'Opening GitHub leaves local mode. No files or draft text are uploaded by this page.'),
    button('Open GitHub issue form ↗', () => {
      window.open('https://github.com/gl0wa/flippercast-catalog/issues/new', '_blank', 'noopener,noreferrer');
    }, 'primary'));
}

export function studio(root, send, reviewSD) {
  let current;
  function edit(project) {
    const open = prepare(project);
    open();
  }

  // Build controls before a restore writes storage. The returned commit only
  // swaps in prepared nodes, so a failed save leaves the open editor intact.
  function prepare(pkg) {
    const m = pkg.manifest, main = pkg.main;
    const workshop = main.type === 'workshop';
    const hero = box('screen');
    const status = el('p', { role: 'status', className: 'validation' });
    const output = box('stack');
    let revision = 0;
    function preview() {
      revision++;
      hero.replaceChildren(artwork(m.artwork), title(m.name), note(m.description),
        box('tag', m.permissions.join(', ') || 'No permissions'));
      status.textContent = '';
      output.replaceChildren();
    }
    function input(label, obj, key, props = {}, transform = v => v) {
      const control = el('input', { ...props, value: obj[key], oninput() {
        obj[key] = transform(control.value);
        preview();
      } });
      return field(label, control);
    }
    function select(label, value, options, change) {
      const control = el('select', {}, ...Object.entries(options).map(([v, name]) =>
        el('option', { value: v, selected: v === value }, name)));
      control.onchange = () => { change(control.value); preview(); };
      return field(label, control);
    }
    const choices = values => Object.fromEntries(values.map(v => [v, v]));
    function setting() {
      if (main.type === 'action') return box('stack',
        input('OK button label', main, 'label'),
        box('split', input('Dice (1–8)', main.action, 'count', { type: 'number', min: 1, max: 8 }, Number),
          input('Sides (2–100)', main.action, 'sides', { type: 'number', min: 2, max: 100 }, Number)));
      if (main.type === 'controller') return input('Players (1–4)', main, 'players', { type: 'number', min: 1, max: 4 }, Number);
      if (main.type === 'signal') return select('Bands', main.bands.length > 1 ? 'wifi,subghz' : main.bands[0],
        { wifi: 'Wi-Fi', subghz: 'Sub-GHz', 'wifi,subghz': 'Both' }, v => {
          main.bands = v.split(',');
          m.permissions = permissions(main);
        });
      return note('Audio stays on the local SD card. This view needs player.sd access.');
    }
    function start() {
      const file = el('input', { type: 'file', accept: '.json,application/json' });
      sheet('New project', note('Starting a template or opening a file replaces this draft. Export any changes first.'),
        ...Object.entries(templates).map(([type, [name]]) => button(name, () => {
          edit(template(type));
          $('dialog').close();
        })),
        el('hr'), field('Existing package', file), task('Open package', async () => {
          const project = parse('package', await read(file.files[0], limits.package));
          if (!file.isConnected || !$('dialog').open) return;
          edit(project);
          $('dialog').close();
        }));
    }
    function importAsset() {
      const file = el('input', { type: 'file', accept: '.json,application/json' });
      sheet('Import artwork', note('Choose a FlipperCast manifest to copy its inline glyph and colour.'),
        field('Manifest JSON', file), task('Apply artwork', async () => {
          const manifest = parse('manifest', await read(file.files[0], limits.manifest));
          if (!file.isConnected || !$('dialog').open) return;
          m.artwork = manifest.artwork;
          edit(pkg);
          $('dialog').close();
        }));
    }
    async function validate() {
      const validating = revision;
      status.textContent = '';
      output.replaceChildren();
      try {
        const bytes = encode(serialize(pkg));
        const checked = parse('package', bytes);
        const release = await makeRelease(bytes, m.id + '.fcp.json');
        await verifyPackage(bytes, release);
        // A digest may complete after an edit. Never offer stale bytes for export.
        if (revision !== validating) return;
        const catalog = {
          schemaVersion: '1.0.0', id: m.id, name: m.name, publisher: m.author, source: m.source, releases: [release],
        };
        parse('catalog', encode(serialize(catalog)));
        status.textContent = 'Valid package · ' + bytes.length + ' bytes · v' + m.version;
        output.append(box('actions', !workshop && button('Simulate', () => simulator(checked)), send && task('Preview on TV', async () => {
          await send('package', checked);
          sheet('Private preview queued', note('Only the paired TV receives the draft. Choose Allow preview on TV, or open Details to install on TV. Confirm the publisher and permissions first.'));
        })), reviewSD && button('Send to Flipper SD', () => reviewSD(bytes, release, 'Studio draft')),
        title('Export files'), note('Keep the catalogue beside its package. Editing either file can break verification.'),
        ...[[release.path, bytes], ['catalog.json', serialize(catalog)], ['manifest.json', serialize(checked.manifest)],
          ['release.json', serialize(release)]].map(([name, value]) => button('Save ' + name, () => save(name, value))),
        button('Submission guide', () => publish(checked, release), 'primary'));
      } catch (error) {
        if (revision !== validating) return;
        // The other oneOf branches describe unrelated views, e.g. bands on a dice action.
        const messages = error.message.split('\n');
        const specific = messages.filter(message => !message.startsWith('/main '));
        status.textContent = (specific.length ? specific : messages).join('\n');
      }
    }
    const description = el('textarea', { rows: 2, value: m.description, oninput() { m.description = description.value; preview(); } });
    const nodes = [box('row', el('h1', {}, 'Studio'), button('New or import', start)), hero,
      box('card stack', title('App details'), input('App name', m, 'name'), field('Description', description),
        input('App ID', m, 'id', { spellcheck: false, autocapitalize: 'none' }),
        box('split', input('Version', m, 'version'), select('Category', m.category, choices(['games', 'tools', 'media', 'education']), v => m.category = v)),
        input('Author', m, 'author'), input('Public repository', m, 'source', { type: 'url' }),
        input('Licence', m, 'license')),
      box('card stack', title('Artwork'), box('split',
        input('Glyph (A–Z, 0–9)', m.artwork, 'glyph', { maxLength: 4 }), input('Colour', m.artwork, 'color', { type: 'color' })),
        button('Import artwork', importAsset)),
      workshop ? box('card stack', title('Workshop · ' + main.activity),
        note('This built-in activity runs on a compatible TV. Studio can edit its details and artwork.'),
        note('Cast and browser preview · Any board · Runtime ' + m.runtime + ' · SDK ' + m.sdk)) :
      box('card stack', title('Content · ' + templates[main.type][0]), setting(),
        select('Modes', m.modes.length > 1 ? 'local,hybrid' : m.modes[0],
          { 'local,hybrid': 'Cast and browser preview', local: 'Browser preview only', hybrid: 'Google Cast only' }, v => m.modes = v.split(',')),
        input('Boards (comma separated)', m, 'boards', {}, v => v.split(',').map(s => s.trim())),
        box('split', input('Runtime', m, 'runtime'), input('SDK', m, 'sdk'))),
      note('This draft stays in memory. Export it before reloading. For a new release, increment the version.'),
      task('Validate package', validate), status, output];
    preview();
    return () => {
      current = pkg;
      root.replaceChildren(...nodes);
    };
  }
  edit(template('action'));
  return { current: () => current, prepare };
}
