import { limits, parse, verifyPackage, compatibility } from './sdk.js';
import { snapshots, exampleHost } from './snapshots.js';
import { $, el, box, title, button, field, note, task, sheet, artwork, tell, encode, save } from './ui.js';
import { read, address, download, fromFiles, qrText } from './imports.js';

const storage = 'flippercast.sources.1';
const origin = source => source.url || (source.bundled ? 'Bundled snapshot' : 'Offline import');
const perms = manifest => manifest.permissions.join(', ') || 'None';
const count = catalog => catalog.releases.length + (catalog.releases.length === 1 ? ' app' : ' apps');
const checked = (text, control) => el('label', { className: 'check' }, control, text);

function changes(old, source) {
  const result = [];
  if (!old) return result;
  const a = old.catalog, b = source.catalog;
  if (a.publisher !== b.publisher) result.push('Publisher changed from ' + a.publisher + ' to ' + b.publisher);
  if (a.source !== b.source) result.push('Repository changed from ' + a.source + ' to ' + b.source);
  if (origin(old) !== origin(source)) result.push('Import changed from ' + origin(old) + ' to ' + origin(source));
  for (const { manifest: prior, sha256, path } of a.releases) {
    const current = b.releases.find(item => item.manifest.id === prior.id);
    if (!current) { result.push('Removes ' + prior.id); continue; }
    const next = current.manifest;
    if (prior.version === next.version && (current.sha256 !== sha256 || current.path !== path))
      throw Error('Changed release at the same version for ' + prior.id + '. Ask the publisher for a new version.');
    if (prior.author !== next.author || prior.source !== next.source)
      result.push(prior.id + ' changed author or repository.');
    if (prior.version.localeCompare(next.version, 'en', { numeric: true }) > 0)
      result.push(prior.id + ' downgrade from ' + prior.version + ' to ' + next.version);
    if (perms(prior) !== perms(next)) result.push(prior.id + ' permissions changed from ' + perms(prior) + ' to ' + perms(next));
  }
  return result;
}

function details(release) {
  const m = release.manifest;
  const reasons = compatibility(m, exampleHost);
  return box('app',
    box('row start', artwork(m.artwork), box('grow', el('strong', {}, m.name), note(m.author + ' · v' + m.version))),
    note(m.description), el('strong', {}, 'Permissions · ' + perms(m)),
    note('Example ESP32-S2 · ' + (reasons.join(', ') || 'Compatible with local profile')),
    el('details', {}, el('summary', {}, 'Release details'),
      note([m.id, m.source, m.category, m.license, m.boards.join(', '), m.modes.join(', '),
        'Runtime ' + m.runtime, 'SDK ' + m.sdk, release.path, release.size + ' bytes'].join(' · ')),
      el('code', {}, 'SHA-256 ' + release.sha256)));
}

export function library(root, send, paired, reviewSD) {
  let sources = [];
  try {
    const saved = JSON.parse(localStorage.getItem(storage) || '[]');
    for (const item of saved) {
      parse('catalog', encode(JSON.stringify(item.catalog)));
      if (item.url) address(item.url, true);
    }
    sources = saved;
  } catch { tell('Saved catalogues unavailable. Import them again.'); }

  function store(items) {
    try { localStorage.setItem(storage, JSON.stringify(items)); }
    catch { throw Error('Cannot save. Allow site storage or free space and retry.'); }
    sources = items;
    render();
  }

  function render() {
    root.replaceChildren(box('row', el('h1', {}, 'Catalogues'), button('+ Add', () => add(), 'primary')),
      note('Approved on this phone. Send a catalogue to TV, then choose an app to transfer.'),
      ...sources.map(source => button(box('row', box('grow', title(source.catalog.name),
        note(source.catalog.publisher + ' · ' + count(source.catalog))),
      box('tag', source.enabled ? 'Enabled' : 'Disabled')), () => manage(source), 'card source')),
      box('card', title('Offline collection'), note('Try a bundled catalogue without internet access.'),
        ...snapshots.map(item => task(box('row', artwork(item.catalog.releases[0].manifest.artwork),
          box('grow', el('strong', {}, item.catalog.name), note(count(item.catalog) + ' · ' + item.catalog.publisher)),
          '›'), () => preview({ ...item, bundled: true }), 'source'))));
  }

  function add(url = '', expectedId) {
    const text = el('textarea', { value: url, rows: 3, placeholder: 'Paste a URL or catalogue JSON', spellcheck: false });
    const online = el('input', { type: 'checkbox' });
    const files = el('input', { type: 'file', multiple: true, accept: '.json,application/json' });
    const photo = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp' });
    sheet('Add catalogue',
      field('Address or pasted JSON', text),
      checked('Allow web import for this request', online),
      note('Local mode accepts LAN IP addresses. A web import contacts the HTTPS host directly, which may log your IP.'),
      task('Preview catalogue', async () => {
        if (text.value.trimStart().startsWith('{')) {
          preview({ catalog: parse('catalog', encode(text.value)), files: {} }, expectedId);
        } else {
          const url = address(text.value.trim(), online.checked);
          const catalog = parse('catalog', await download(url, limits.catalog));
          preview({ catalog, url, files: {} }, expectedId);
        }
      }),
      el('hr'), field('Offline index and package files', files),
      task('Preview files', async () => preview(await fromFiles(files.files), expectedId), ''),
      el('hr'), field('QR photo or screenshot', photo),
      task('Read QR', async () => {
        text.value = await qrText(photo.files[0]);
        text.focus();
        text.scrollIntoView({ block: 'center' });
      }, ''), note('Decoding stays on this phone. Check the address above before previewing.'));
  }

  function preview(source, expectedId) {
    const { catalog } = source;
    const pinned = snapshots.find(item => item.catalog.id === catalog.id);
    if (pinned && (catalog.publisher !== pinned.catalog.publisher || catalog.source !== pinned.catalog.source))
      throw Error('Publisher or repository conflicts with a bundled catalogue.');
    if (expectedId && catalog.id !== expectedId) throw Error('Catalogue ID changed. Add it as a new source.');
    const old = sources.find(item => item.catalog.id === catalog.id);
    const warnings = changes(old || (source.bundled ? null : pinned && { ...pinned, bundled: true }), source);
    const conflicts = sources.filter(item => item !== old && item.catalog.releases.some(r =>
      catalog.releases.some(other => other.manifest.id === r.manifest.id)));
    const checks = warnings.map(() => el('input', { type: 'checkbox' }));
    const push = el('input', { type: 'checkbox', checked: paired(), disabled: !paired() });
    sheet('Review catalogue', title(catalog.name), note('Publisher · ' + catalog.publisher),
      note(catalog.id + ' · ' + catalog.source), note('From ' + origin(source)),
      box('notice', 'Check the publisher independently. A matching checksum only confirms the bytes match this index.'),
      old && note('Replaces the saved index. The previous copy stays available for rollback.'),
      ...warnings.map((message, i) => checked(message, checks[i])),
      ...catalog.releases.map(release => details(release)),
      conflicts.length ? box('notice', 'Conflicting app IDs in ' + conflicts.map(s => s.catalog.name).join(', ') +
        '. Remove conflicting sources before adding.') : box('stack',
        checked(paired() ? 'Also send index to TV' : 'Pair to send to TV later', push),
        task(old ? 'Approve replacement' : 'Approve catalogue', async () => {
          if (checks.some(check => !check.checked)) throw Error('Confirm each change before approving.');
          for (const release of catalog.releases) {
            const cached = source.files[release.sha256] || old?.files[release.sha256];
            if (cached) await verifyPackage(encode(cached), release);
          }
          if (!push.isConnected || !$('dialog').open) return;
          const files = { ...source.files };
          for (const release of catalog.releases) {
            if (old?.files[release.sha256]) files[release.sha256] = old.files[release.sha256];
          }
          const updated = { ...source, files, enabled: true };
          if (old) {
            const { previous, ...backup } = old;
            updated.previous = backup;
          }
          store([...sources.filter(s => s !== old), updated]);
          manage(updated);
          if (push.checked) await sendCatalog(updated);
        })));
  }

  async function sendCatalog(source) {
    await send('catalog', source.catalog);
    if ($('#result')) $('#result').textContent = 'Index queued. Confirm on TV, then send a package below.';
  }

  function manage(source) {
    const { catalog, enabled, files } = source;
    sheet(catalog.name, note(catalog.publisher + ' · ' + catalog.id), note(catalog.source), note(origin(source)),
      box('actions',
        task(enabled ? 'Disable' : 'Enable', () => {
          const updated = { ...source, enabled: !enabled };
          store(sources.map(item => item === source ? updated : item));
          manage(updated);
        }, ''),
        button('Refresh', () => add(source.url, catalog.id)),
        button('Remove', () => sheet('Remove catalogue?', note(catalog.name + ' and its files will be deleted from this phone.'),
          task('Confirm removal', () => {
            store(sources.filter(item => item !== source));
            $('dialog').close();
          }, 'danger')), 'danger')),
      note('These changes apply on this phone. Manage the TV copy on the TV.'),
      source.previous && task('Review previous version', () => preview(source.previous), ''),
      enabled && task('Send catalogue to TV', () => sendCatalog(source)),
      el('p', { id: 'result', role: 'status' }),
      ...catalog.releases.map(release => {
        const card = details(release);
        if (!enabled) return card;
        const cached = files[release.sha256];
        const local = el('input', { type: 'file', accept: '.json,application/json' });
        if (!cached) card.append(field('Choose ' + release.path, local));
        async function transfer(bytes, target) {
          const pkg = await verifyPackage(bytes, release);
          if (!card.isConnected || !$('dialog').open || !sources.includes(source)) return;
          if (!cached) {
            const updated = { ...source, files: { ...files, [release.sha256]: new TextDecoder().decode(bytes) } };
            store(sources.map(item => item === source ? updated : item));
            manage(updated);
          }
          if (target === 'cache') {
            $('#result').textContent = 'Verified ' + pkg.manifest.name + '. Choose a destination below.';
            return;
          }
          if (target === 'sd') return reviewSD(bytes, release, 'Publisher ' + catalog.publisher);
          await send('package', new TextDecoder().decode(bytes));
          sheet('Package queued', title(pkg.manifest.name),
            note('Confirm permissions and install or launch on TV. A transfer alone does not confirm installation.'),
            button('Back to catalogue', () => manage(sources.find(s => s.catalog.id === catalog.id))));
        }
        const bytes = () => cached ? encode(cached) : read(local.files[0], limits.package);
        card.append(task('Verify & send to TV', async () => transfer(await bytes(), 'tv')),
          task('Send to Flipper SD', async () => transfer(await bytes(), 'sd'), ''));
        if (cached) card.append(task('Save package', async () => {
          await verifyPackage(encode(cached), release);
          save(release.path, cached);
        }, ''));
        else if (source.url) {
          const url = new URL(release.path, address(source.url, true));
          card.append(note('This download contacts ' + url.origin + ' directly. The server may log your IP.'),
            task('Download & verify', async () => transfer(await download(url.href, limits.package), 'cache'), ''));
        }
        return card;
      }));
  }
  render();
}
