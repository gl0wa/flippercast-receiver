'use strict';
(() => {
  const sdk = FlipperSDK;
  const bytes = text => new TextEncoder().encode(text);
  const parse = (kind, object) => sdk.parse(kind, bytes(JSON.stringify(object)));
  const mode = new URLSearchParams(location.search).get('mode') === 'hybrid' ? 'hybrid' : 'local';
  const hybrid = mode === 'hybrid';
  const android = mode === 'local' && location.origin === 'https://appassets.androidplatform.net';
  const desktop = mode === 'local' && !android;
  let explicitCapabilities = false;
  const defaultCapabilities = () => ({schemaVersion:'1.0.0', sdk:'1.1.0', runtime:'1.1.0', mode,
    board:'browser', permissions:['signal.wifi','player.sd','controller.input',...(hybrid ? ['signal.subghz'] : [])]});
  let capabilities = defaultCapabilities();
  const get = id => document.getElementById(id);
  get('mode').textContent = mode === 'local' ? 'Local mode' : 'Hybrid Cast';
  const view = get('view');
  const nav = get('nav');
  const post = (type, fields = {}) => {
    const data = {v:1, type, ...fields};
    if (parent !== window) parent.postMessage(data, location.origin);
    window.dispatchEvent(new CustomEvent('flippercast', {detail:data}));
  };
  const request = (action, fields) => post('request', {action, ...fields});
  let timer;
  function notice(message) {
    get('notice').textContent = String(message).slice(0, 180);
    get('notice').hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { get('notice').hidden = true; }, 4200);
  }
  function el(tag, cls, ...children) {
    const node = document.createElement(tag);
    node.className = cls;
    node.append(...children);
    return node;
  }
  const box = (cls,...parts) => el('div', cls, ...parts);
  const title = text => el('h1', '', text);
  const text = value => el('p', '', value);
  const label = value => box('label', value);
  const row = (...buttons) => box('row', ...buttons);
  const report = err => notice(err.message || err);
  const guard = async fn => { try { await fn(); } catch (err) { report(err); } };
  function button(id, content, fn, cls = '') {
    const b = el('button', cls, content);
    b.id = 'b-' + id;
    b.onclick = () => guard(fn);
    return b;
  }

  // Commit one library image atomically. Packages retain their source and exact bytes.
  const key = 'flippercast.library.v1';
  const empty = {sources:[], hidden:[], disabled:[], installs:[]};
  let library = empty;
  let memoryOnly = false;
  function restoreLocal() {
    const raw = localStorage.getItem(key);
    if (raw) {
      const saved = JSON.parse(raw);
      for (const field of Object.keys(empty)) if (!Array.isArray(saved[field])) throw Error();
      for (const s of saved.sources) parse('catalog', s.catalog);
      for (const i of saved.installs) {
        parse('release', i.release);
        if (i.previous) parse('release', i.previous.release);
      }
      library = saved;
    }
  }
  function commit(changes) {
    const next = {...library, ...changes};
    if (!hybrid && !memoryOnly) {
      try { localStorage.setItem(key, JSON.stringify(next)); }
      catch { throw Error('Cannot save. Free TV storage and retry. The previous version is unchanged.'); }
    }
    library = next;
  }
  const sources = () => [
    ...snapshot.filter(s => !library.hidden.includes(s.catalog.id) && !library.sources.some(t => t.catalog.id === s.catalog.id)),
    ...library.sources
  ];
  const enabled = s => !library.disabled.includes(s.catalog.id);
  const installed = id => library.installs.find(i => i.release.manifest.id === id);
  const same = (i, j) => i.sourceId === j.sourceId && i.publisher === j.publisher && i.origin === j.origin;
  const identity = c => ({sourceId:c.id, publisher:c.publisher, origin:c.source});
  const itemOf = (s, release) => ({...identity(s.catalog), sourceName:s.catalog.name,
    sourceKind:snapshot.includes(s) ? 'Bundled' : 'Imported', release, raw:s.files[release.sha256]});
  const sourceOf = item => sources().find(s => same(identity(s.catalog),item));
  // Only entries from this receiver's immutable catalogue can open directly or
  // cross the SD bridge. An imported name, matching ID or digest is insufficient.
  const bundles = new Map(snapshot.flatMap(s => s.catalog.releases.map(r => [r.sha256,itemOf(s,r)])));
  const reserved = new Set([...bundles.values()].map(item => item.release.manifest.id));
  const bundled = item => hybrid && bundles.get(item.release.sha256)?.release === item.release &&
    item.raw === bundles.get(item.release.sha256).raw;

  // Cast stores approved imports separately from desktop. Do not retain source
  // caches, previews, failed attempts, device capabilities or view state.
  const castKey = 'flippercast.cast.installs.v1';
  const maxImports = 64, maxStorage = 2 * 1024 * 1024;
  // A verified storage record identifies the package. A new Cast sender must
  // still approve access to their own hardware before a restored import runs.
  const needsAccess = new WeakSet();
  function record(item, previous = false) {
    const {release,raw,sourceId,publisher,origin,sourceName} = item;
    const source = sourceId ? {id:sourceId,publisher,source:origin,name:sourceName} : null;
    return {release,raw,source,approved:release.sha256,
      previous:!previous && item.previous ? record(item.previous,true) : null};
  }
  async function restoreRecord(entry, previous = false) {
    if (!entry || Object.keys(entry).length !== 5 || typeof entry.raw !== 'string' ||
        entry.raw.length > sdk.limits.package || entry.approved !== entry.release?.sha256) throw Error();
    const release = parse('release',entry.release);
    if (reserved.has(release.manifest.id)) throw Error();
    await sdk.verifyPackage(bytes(entry.raw),release);
    const item = {release,raw:entry.raw,sourceId:null,publisher:null,origin:null};
    if (entry.source !== null) {
      if (!entry.source || Object.keys(entry.source).length !== 4) throw Error();
      const c = parse('catalog',{...entry.source,schemaVersion:'1.0.0',releases:[release]});
      if (snapshot.some(s => s.catalog.id === c.id)) throw Error();
      Object.assign(item,identity(c),{sourceKind:'Imported',sourceName:c.name});
    }
    if (entry.previous !== null) {
      if (previous) throw Error();
      item.previous = await restoreRecord(entry.previous,true);
      if (!sameApp(item,item.previous) || item.release.manifest.version === item.previous.release.manifest.version) throw Error();
    }
    return item;
  }
  async function restoreImports() {
    const raw = localStorage.getItem(castKey);
    if (raw === null) return;
    if (raw.length > maxStorage) throw Error();
    const list = JSON.parse(raw);
    if (!Array.isArray(list) || list.length > maxImports) throw Error();
    const installs = [];
    for (const entry of list) {
      const item = await restoreRecord(entry);
      if (installs.some(i => i.release.manifest.id === item.release.manifest.id)) throw Error();
      needsAccess.add(item);
      installs.push(item);
    }
    commit({installs});
  }
  function changeInstall(old, fresh) {
    const installs = library.installs.filter(i => i !== old);
    if (fresh) installs.push(fresh);
    if (hybrid && !bundled(fresh || old)) {
      const imports = installs.filter(i => !bundled(i));
      if (imports.length > maxImports) throw Error('Remove an import first (64 maximum).');
      try {
        if (memoryOnly) throw Error();
        const raw = JSON.stringify(imports.filter(i => !i.sessionOnly).map(i => record(i)));
        if (raw.length > maxStorage) throw Error();
        localStorage.setItem(castKey,raw);
      } catch {
        if (old && !old.sessionOnly) throw Error('Cannot save. The previous version is unchanged.');
        if (fresh) fresh.sessionOnly = true;
      }
    }
    commit({installs});
  }

  // Only one bounded, ordered SD listing in flight. Heartbeat capabilities
  // must not restart a listing, move focus or close a confirmation dialog.
  const pinned = new Set(), pendingPins = new Map();
  let listing, listed = false;
  function refreshLibrary() {
    if (screen === 'installed' || screen === 'discover') home(tab,document.activeElement?.id.slice(2));
    else if (screen === 'details' && bundled(current)) {
      const target = document.activeElement?.id.slice(2);
      details(current,returnTo);
      if (get('b-' + target)) focusOn(target);
    }
  }
  function disconnected() {
    if (!hybrid) return;
    clearTimeout(listing?.timeout);
    listing = null;
    listed = false;
    for (const pending of pendingPins.values()) clearTimeout(pending.timeout);
    pendingPins.clear();
    pinned.clear();
    const installs = library.installs.filter(i => !bundled(i) && !i.sessionOnly);
    for (const item of installs) needsAccess.add(item);
    library = {...empty,installs};
    failures = [];
    explicitCapabilities = false;
    capabilities = defaultCapabilities();
    category = 'all';
    filter = '';
    lastCard = null;
    clearTimeout(timer);
    get('notice').textContent = '';
    home();
  }
  function listPins(hello = false) {
    if (!hybrid || listing || (listed && !hello)) return;
    listing = {page:0,hashes:new Set(),edited:new Set(pendingPins.keys())};
    listing.timeout = setTimeout(() => { listing = null; listed = false; },10000);
    request('library',{command:'list',page:0});
  }
  function pinCommand(command, item) {
    const {sha256} = item.release;
    listing?.edited.add(sha256);
    clearTimeout(pendingPins.get(sha256)?.timeout);
    const timeout = setTimeout(() => finishPin(sha256,'error'),8000);
    pendingPins.set(sha256,{command,timeout});
    request('library',{command,sha256});
  }
  function finishPin(hash,status) {
    const pending = pendingPins.get(hash);
    if (!pending) return;
    const save = pending.command === 'save';
    if (status !== 'error' && status !== (save ? 'saved' : 'removed')) return;
    clearTimeout(pending.timeout);
    pendingPins.delete(hash);
    if (status !== 'error') {
      if (save) pinned.add(hash);
      else pinned.delete(hash);
    }
    refreshLibrary();
    if (status === 'error') notice(save ? 'Flipper save unconfirmed. Pinned for this session only.' :
      'Removal unconfirmed. The pin may return on reconnect.');
    else notice(save ? 'Pinned on Flipper microSD.' : 'Removed from Flipper microSD.');
  }
  async function receipts(data) {
    if (!hybrid) return;
    const valid = hash => typeof hash === 'string' && /^[a-f0-9]{64}$/.test(hash);
    if (data.status !== 'page') {
      if (Object.keys(data).length === 4 && valid(data.sha256)) finishPin(data.sha256,data.status);
      return;
    }
    const batch = listing;
    if (!batch || Object.keys(data).length !== 6 || data.page !== batch.page || typeof data.more !== 'boolean' ||
        !Array.isArray(data.hashes) || data.hashes.length > 5 || !data.hashes.every(valid) ||
        (data.more && (!data.hashes.length || batch.page >= 63))) return;
    for (const hash of data.hashes) if (bundles.has(hash)) batch.hashes.add(hash);
    batch.page++;
    if (data.more) return request('library',{command:'list',page:batch.page});
    for (const hash of batch.hashes) {
      const item = bundles.get(hash);
      await sdk.verifyPackage(bytes(item.raw),item.release);
    }
    if (batch !== listing) return;
    clearTimeout(batch.timeout);
    listing = null;
    listed = true;
    const installs = library.installs.filter(i => !bundled(i) || !pinned.has(i.release.sha256) ||
      batch.edited.has(i.release.sha256) || batch.hashes.has(i.release.sha256));
    for (const hash of [...pinned]) if (!batch.edited.has(hash) && !batch.hashes.has(hash)) pinned.delete(hash);
    for (const hash of batch.hashes) {
      if (batch.edited.has(hash)) continue;
      const item = bundles.get(hash);
      if (!installs.some(i => i.release.manifest.id === item.release.manifest.id)) installs.push(item);
      pinned.add(hash);
    }
    commit({installs});
    refreshLibrary();
  }
  function locationOf(item) {
    if (!bundled(item)) return item.sessionOnly ? 'Session only' : 'On TV';
    const hash = item.release.sha256;
    return pendingPins.has(hash) ? 'Saving…' : pinned.has(hash) ? 'On Flipper' : 'Session only';
  }

  function provenance(item) {
    if (!item.sourceId) return 'Standalone · publisher unverified';
    const s = sourceOf(item);
    const name = item.sourceName || s?.catalog.name || item.sourceId;
    const status = !s ? 'Source removed' : enabled(s) ? 'Enabled' : 'Disabled';
    return [item.sourceKind, name, status].filter(Boolean).join(' · ');
  }
  function explain(reason) {
    if (hybrid && reason === 'Missing capability signal.subghz') return 'This connection cannot send Sub-GHz readings. Connect a Flipper with Sub-GHz support.';
    if (reason === 'Missing capability signal.subghz') return 'Connect a Flipper that can send Sub-GHz readings. Open Sub-GHz RSSI on your Flipper and press OK.';
    if (reason === 'Missing capability signal.wifi') return 'Connect a board that can scan Wi-Fi channels.';
    if (reason === 'Missing capability controller.input') return 'This setup cannot send controller input.';
    if (reason === 'Missing capability player.sd') return 'This setup cannot stream audio from a microSD card.';
    if (reason.startsWith('Unsupported mode')) return mode === 'hybrid' ? 'This app does not support Hybrid Cast.' : 'This app needs Hybrid Cast.';
    if (reason.startsWith('Unsupported board')) return 'This app does not support your board (' + capabilities.board + ').';
    return reason;
  }
  const problems = item => sdk.compatibility(item.release.manifest, capabilities).map(explain);
  // Only describe built-in features for the exact shipped package. Community
  // apps keep their own descriptions, even when they share a title or ID.
  function builtIn(item) {
    const data = snapshot.find(s => s.catalog.id === item.sourceId && s.files[item.release.sha256])?.files[item.release.sha256];
    return data && data === item.raw ? viewType(JSON.parse(data).main) : null;
  }
  const tips = {
    controller: 'Play Star Chase with a friend or test your gamepad buttons and sticks.',
    player: hybrid ? 'Browse MP3s on your Flipper microSD card and play them on the TV.' : 'Choose an MP3 on your Flipper and play it through the TV.',
    wifi: 'See which 2.4 GHz channels are busy around you. Bring a Wi-Fi board.',
    subghz: 'Watch signal strength change as you press a button on your own remote.',
    action: 'Try a roll without installing. No extra hardware needed.'
  };
  function credit(item) {
    const author = item.release.manifest.author;
    return 'By ' + author + (item.publisher && item.publisher !== author ? '   ·   Published by ' + item.publisher : '');
  }
  const names = {'signal.wifi':'Wi-Fi samples','signal.subghz':'Sub-GHz readings','controller.input':'Controller input','player.sd':'SD audio'};
  const permissions = m => m.permissions.map(p => names[p] || p).join(' · ') || 'No permissions';
  function versionDelta(a, b) {
    const right = b.split('.');
    return a.split('.').map((n,i) => n - right[i]).find(Boolean) || 0;
  }
  const updates = item => {
    const old = installed(item.release.manifest.id);
    return old && same(item, old) && versionDelta(item.release.manifest.version, old.release.manifest.version) > 0;
  };
  function updateFor(old) {
    const s = sourceOf(old);
    if (!s || !enabled(s)) return;
    const release = s.catalog.releases.find(r => r.manifest.id === old.release.manifest.id);
    if (!release) return;
    const offer = itemOf(s,release);
    if (updates(offer)) return offer;
  }
  const version = item => 'v' + item.release.manifest.version;
  const sameApp = (a,b) => same(a,b) && a.release.manifest.id === b.release.manifest.id;
  const savedVersion = old => old?.previous && sameApp(old,old.previous) ? old.previous : undefined;
  // Keep the most recent attempt per app and source, never another storage image.
  let failures = [];
  function dismiss(item) {
    failures = failures.filter(f => !sameApp(f.item,item));
  }
  function clearSourceAttempts(id) {
    // A replacement or disabled index must never leave a stale install path.
    failures = failures.filter(f => f.rollback || f.item.sourceId !== id);
  }
  function failed(item,rollback,message,back) {
    dismiss(item);
    failures.unshift({item,rollback,message:message.slice(0,240)});
    failures.length = Math.min(failures.length,8);
    details(rollback ? installed(item.release.manifest.id) : item,back);
  }
  function failureFor(item) {
    return failures.find(f => sameApp(f.item,item) &&
      (f.item.release.sha256 === item.release.sha256 ||
       (f.rollback && item === installed(item.release.manifest.id))));
  }
  function viewType(main) {
    return main.type === 'signal' ? main.bands[0] : main.type;
  }
  function artwork(item) {
    // Invalid/unavailable packages get only the catalog's bounded glyph.
    let main;
    if (item.raw) {
      try { main = sdk.parse('package', bytes(item.raw)).main; } catch {}
    }
    return illustration(main, item.release.manifest);
  }

  let screen, current, running, selectedSource, category = 'all', filter = '', tab = 'discover';
  let returnTo, lastCard, focus = 0, info, revision = 0;
  function controls() { return Array.from(document.querySelectorAll('button:not(:disabled)')); }
  function state() {
    const item = current || document.activeElement?.item;
    return {screen, appId:item?.release.manifest.id || null, focus,
      sourceId:item ? item.sourceId : selectedSource?.catalog.id || document.activeElement?.sourceId || filter || null};
  }
  function sync() { post('state', state()); }
  function gameMode(active) {
    screen = active ? 'game' : 'app';
    hints();
    focus = 0;
    sync();
  }
  document.addEventListener('focusin', e => {
    if (e.target.tagName !== 'BUTTON') return;
    focus = controls().indexOf(e.target);
    if (['discover','installed'].includes(screen)) hints(e.target);
    if (e.target.item) {
      lastCard = e.target.id.slice(2);
      const grid = e.target.closest('.grid');
      const count = view.querySelector('.total');
      if (count && grid) count.textContent = (Array.prototype.indexOf.call(grid.children,e.target)+1)+' / '+grid.childElementCount;
      const m = e.target.item.release.manifest;
      const direct = bundled(e.target.item);
      info?.replaceChildren(box('summary', label(m.name + '   /   ' + m.author), text(tips[builtIn(e.target.item)] || m.description)),
        box('pill', (desktop ? 'Enter' : 'OK') + (problems(e.target.item).length ? '  ·  See why' : direct ? '  ·  Open' : '  ·  App details')));
    }
    if (view.contains(e.target)) {
      const bounds = e.target.getBoundingClientRect();
      const shelf = e.target.closest('.shelves .grid');
      const pane = (shelf || view).getBoundingClientRect();
      if (shelf && !e.target.matches(':active')) {
        // A return from details may jump several rows on a newly built grid.
        // Align to a whole row and leave the focus ring inside the panel.
        const inset = parseFloat(getComputedStyle(shelf).paddingTop);
        const top = e.target.offsetTop;
        if (top < shelf.scrollTop + inset - 1) shelf.scrollTop = top - inset;
        else if (top + e.target.offsetHeight > shelf.scrollTop + shelf.clientHeight - inset + 1)
          shelf.scrollTop = top + e.target.offsetHeight + inset - shelf.clientHeight;
        sync();
        return;
      }
      // Scrolling a pressed row out from under a pointer cancels its click.
      if (!e.target.matches(':active') && (bounds.top < pane.top + 6 || bounds.bottom > pane.bottom - 6)) {
        e.target.scrollIntoView({block:'center'});
      }
    } else view.scrollTop = 0;
    sync();
  });
  function focusOn(id) {
    // The parent receives ready before revealing and focusing its sandboxed frame.
    if (window.frameElement?.hidden) {
      const ticket = revision;
      requestAnimationFrame(() => { if (ticket === revision) focusOn(id); });
      return;
    }
    const b = get('b-' + id) || view.querySelector('button') || controls()[0];
    b?.focus({preventScroll:true});
  }
  function move(key) {
    const list = controls();
    const active = document.activeElement;
    if (!list.includes(active)) return focusOn();
    const grid = view.querySelector('.grid');
    if (grid && grid.childElementCount) {
      if (active.id === 'b-'+tab && key === 'down' && get('b-'+lastCard))
        return focusOn(lastCard);
      const cards = Array.from(grid.children);
      const n = cards.indexOf(active);
      const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      if (n >= 0) {
        if (key==='down' && (Math.floor(n/cols)+1)*cols < cards.length)
          return cards[Math.min(n+cols,cards.length-1)].focus({preventScroll:true});
        if (key==='up' && n>=cols) return cards[n-cols].focus({preventScroll:true});
        if (key==='down') return;
        if (key==='left' || key==='right') {
          const index = n + (key==='left' ? -1 : 1);
          return cards[index]?.focus({preventScroll:true});
        }
      } else if (active.closest('.categories') && key==='down') {
        return cards[0].focus({preventScroll:true});
      }
    }
    if (get('b-example')) {
      if (key === 'left' && active === view.querySelector('.copy button')) return focusOn('example');
      if (key === 'right' && active.id === 'b-example') return view.querySelector('.copy button').focus();
    }
    if (get('b-filter')) {
      if (key === 'right' && active.id === 'b-Education') return focusOn('filter');
      if (key === 'left' && active.id === 'b-filter') return focusOn('Education');
    }
    const origin = active.getBoundingClientRect();
    const horizontal = ['left','right'].includes(key);
    const sign = ['left','up'].includes(key) ? -1 : 1;
    let best, cost = Infinity;
    for (const node of list) {
      if (node === active) continue;
      const rect = node.getBoundingClientRect();
      const dx = (rect.left + rect.right - origin.left - origin.right) / 2;
      const dy = (rect.top + rect.bottom - origin.top - origin.bottom) / 2;
      const distance = sign * (horizontal ? dx : dy);
      if (distance < 3 || (horizontal && Math.abs(dy) > Math.min(rect.height,origin.height) / 2)) continue;
      const score = distance + (horizontal ? Math.abs(dy) : Math.abs(dx)) * .45;
      if (score < cost) { cost = score; best = node; }
    }
    best?.focus({preventScroll:true});
  }
  function reset(next, back, item, source) {
    revision++;
    running?.close();
    running = null;
    screen = next;
    current = item;
    selectedSource = source;
    returnTo = back;
    view.classList.remove('shelves');
    view.replaceChildren();
    view.scrollTop = 0;
    nav.replaceChildren();
    get('notice').hidden = true;
    hints();
  }
  function hints(active, backLabel) {
    const hint = (key, action) => box('hint', el('kbd','',key),action);
    const help = hybrid ? 'Flipper Zero  ·  Hold Back for menu' :
      android ? 'Hold OK on TV remote to pair' : 'Keyboard controls';
    const browse = screen === 'discover' || screen === 'installed';
    const back = backLabel || (browse && (filter || category !== 'all') ? 'Clear filters' :
      screen === 'discover' ? 'Tabs' : ['installed','sources','updates'].includes(screen) ? 'Discover' :
      screen === 'game' ? 'Controller Hub' : screen === 'app' ? 'App details' :
      screen === 'confirm' ? 'Cancel' : screen === 'details' ? 'App list' : 'Return');
    const select = active?.id === 'b-filter' ? 'Next source' : active?.item ?
      (bundled(active.item) && !problems(active.item).length ? 'Open' : 'Details') : 'Select';
    get('hints').replaceChildren(hint('← ↑ ↓ →','Move'),
      ...(screen === 'game' ? [] : [hint(desktop ? 'Enter' : 'OK',select)]),
      hint(desktop ? 'Esc' : 'Back',back),box('help', help));
  }
  function tabs(count) {
    for (const [name, title] of [['discover','Discover'],['installed','Installed'],['sources','Sources'],
      ['updates',count ? 'Updates · ' + count : 'Updates']]) {
      nav.append(button(name, title, () => home(name,name === tab ? lastCard : undefined), name === tab ? 'active' : ''));
    }
    nav.append(button('guide','Controls',showGuide));
    // The local host opens its own protected panel. No web event approves pairing.
    if (android) nav.append(button('pair-device','Pair a device',() => post('pairMenu'),'pair-device'));
  }
  function showGuide() {
    const close = () => home(tab,'guide');
    reset('controls',close);
    const guide = (name, body) => box('guide-step',box('name',name),text(body));
    view.append(title('What controls the TV?'), box('panel guide',
      guide(hybrid ? 'Flipper Zero' : android ? 'TV remote' : 'Keyboard',
        hybrid ? 'Use the arrows, OK and Back on your Flipper. Some Cast TVs only send playback buttons.' :
        android ? 'Move the orange outline with the arrows. Press the round centre button to select. Press Back to return.' :
        'Use the arrow keys to move, Enter to select and Escape to go back. Click inside the TV first.'),
      guide(android ? 'Pair a phone or Flipper' : hybrid ? 'Keep your apps' : 'Try a game',
        android ? 'Hold the centre button on the TV remote for one second. Choose Phone or Flipper Zero. Compare the codes and approve with the TV remote.' :
        hybrid ? 'Open an app. Press Back for details, then choose Pin to Flipper. Find it under Installed next time.' :
        'Open Controller Hub and choose Play Star Chase. Use arrows for player 1 and W A S D for player 2.'),
      guide(android ? 'After pairing' : hybrid ? 'Leave or stop casting' : 'Make your own',
        android ? 'On your phone, open Remote to play or Studio to make an app. On your Flipper, open TV remote. Hold Back on the Flipper to leave.' :
        hybrid ? 'Hold Back on your Flipper for the menu. Choose TV remote to return, or Stop session to disconnect.' :
        'Build and test an app in FlipperCast Studio. Export the files to keep a copy.')),
      button('back','Back',close));
    focusOn('back');
  }
  const backHome = () => home(tab, lastCard);
  function home(next = 'discover', target) {
    if (tab !== next) { filter = ''; category = 'all'; }
    tab = next;
    reset(next, () => {
      if (filter || category !== 'all') { filter = ''; category = 'all'; home(tab); }
      else if (tab !== 'discover') home();
      else focusOn(tab);
    });
    const pending = library.installs.map(updateFor).filter(item => item && !failureFor(item));
    tabs(pending.length + failures.length);
    if (tab === 'updates') return updateList(pending,target);
    if (tab === 'sources') return sourceList(target);
    const all = sources().filter(enabled);
    const active = all.find(s => s.catalog.id === filter);
    if (!active) filter = '';
    let items = tab === 'installed' ? library.installs :
      (active ? [active] : all).flatMap(s => s.catalog.releases.map(r => itemOf(s,r)));
    if (category !== 'all') items = items.filter(i => i.release.manifest.category === category ||
      (category === 'games' && builtIn(i) === 'controller'));
    const installedTitle = hybrid ? 'Pinned & installed' : memoryOnly ? 'Installed this session' : 'Installed on TV';
    const header = box('spread',title(tab === 'installed' ? installedTitle : 'Browse apps'));
    if (tab === 'discover') header.append(button('filter', (active?.catalog.name || 'All sources') + '  ↻', () => {
      const n = all.indexOf(active) + 1;
      filter = all[n]?.catalog.id || '';
      home(tab,'filter');
    },'filter'));
    const categories = ['All','Tools','Media','Games','Education'];
    const filters = row(...categories.map(name =>
      button(name, name, () => { category = name.toLowerCase(); home(tab,name); }, category === name.toLowerCase() ? 'active' : '')));
    filters.classList.add('categories');
    const grid = box('grid');
    if (items.length > 5) {
      view.classList.add('shelves');
      header.firstChild.append(el('span','total', String(items.length)));
    }
    info = box('info');
    view.append(header,filters,grid,info);
    for (const item of items) {
      const m = item.release.manifest;
      const old = installed(m.id);
      const offer = tab === 'installed' ? updateFor(item) : updates(item) && item;
      const installedLabel = old && hybrid ? locationOf(old) : 'Installed';
      const status = old && !same(item,old) ? 'ID conflict' : failureFor(offer || item) ? 'Retry' :
        offer ? 'Update' : problems(item).length ? 'Unavailable' : old ? installedLabel : '';
      const card = button('card-' + item.sourceId + '/' + m.id, artwork(item), () =>
        bundled(item) && !problems(item).length ? launch(item,() => details(item)) : details(item), 'card');
      card.append(box('name', m.name), box('meta', tab === 'installed' ? version(item) : m.category,
        box(['Unavailable','ID conflict','Retry'].includes(status) ? 'warning' : 'good', status)));
      if (builtIn(item) === 'controller') {
        const tag = box('game-tag','★  Star Chase');
        tag.setAttribute('aria-hidden','true');
        card.append(tag);
      }
      card.item = item;
      grid.append(card);
    }
    if (!items.length) {
      const filtered = filter || category !== 'all';
      const empty = tab === 'installed' ? (hybrid ?
        'Open an app in Discover. Press Back, then choose Pin to Flipper to keep it here.' :
        'Choose an app in Discover to get started.') : 'Enable a catalogue in Sources to browse apps.';
      const next = filtered ? tab : tab === 'installed' ? 'discover' : 'sources';
      view.append(box('panel', text(filtered ? 'No apps match this selection.' : empty),
        button('clear',filtered ? 'Clear filters' : next === 'discover' ? 'Discover apps' : 'Manage sources',
          () => {filter = ''; category = 'all'; home(next);})));
    }
    focusOn(target && get('b-'+target) ? target : grid.firstChild?.id.slice(2) || 'clear');
  }

  function updateList(offers,target) {
    view.append(title('Updates'),text(hybrid ? 'Bundled apps update when you start a new Cast session with a newer receiver.' : 'Updates come from your catalogues. Open Sources to add a newer catalogue.'));
    function entry(item, failure) {
      const m = item.release.manifest;
      const old = installed(m.id);
      const id = (failure ? 'failed-' : 'change-') + item.sourceId + '/' + m.id;
      const versions = old ? version(old) + ' → ' + version(item) : version(item);
      const reason = failure?.message || problems(item).join(' · ');
      const saved = old && same(item,old) && savedVersion(old)?.release.sha256 === item.release.sha256;
      const action = failure ? 'Retry' : reason ? 'Unavailable' : saved ? 'Saved on TV' : item.raw ? 'Review' : 'File needed';
      const card = button(id,box('summary',box('name',m.name + ' · ' + versions),
        text(provenance(item)),box('warning',reason)), () => details(failure?.rollback ? old : item),'sourceRow change');
      if (builtIn(item) === 'controller') {
        const tag = box('game-tag','★  Star Chase');
        tag.setAttribute('aria-hidden','true');
        card.append(tag);
      }
      card.item = item;
      card.append(box('pill',action));
      view.append(card);
    }
    info = null;
    if (failures.length) view.append(label('Failed attempts · this session'));
    for (const failure of failures) entry(failure.item,failure);
    if (offers.length) view.append(label('Available updates'));
    for (const item of offers) entry(item);
    if (!offers.length && !failures.length) view.append(box('panel',text('No updates in your current catalogues.'),
      button('manage','Manage sources',() => home('sources'))));
    focusOn(target);
  }

  function versions(item,back) {
    const old = installed(item.release.manifest.id);
    const records = [];
    if (old) records.push(['Installed',old]);
    if (savedVersion(old)) records.push(['Saved',old.previous]);
    const offer = old === item ? updateFor(old) : item;
    if (offer && (!old || !same(old,offer) || old.release.sha256 !== offer.release.sha256)) records.push(['Offered',offer]);
    function show(index) {
      const selected = records[index][1];
      const {manifest:m,sha256,size} = selected.release;
      reset('versions',back,selected);
      view.append(title('Versions & source'),row(...records.map(([name,record],i) =>
        button('version-' + i,name + ' · ' + version(record),() => show(i),i === index ? 'active' : ''))),
        box('panel provenance',label(provenance(selected)),title(m.name),
        text(m.id + ' · ' + m.author + '\n' + m.source),
        box('good',permissions(m)),text(selected.sourceId ?
          'Publisher · ' + selected.publisher + '\nCatalogue · ' + selected.sourceId + '\n' + selected.origin :
          'Standalone package without a catalogue.'),
        box('source',size + ' B · SHA-256 · ' + sha256),
        box('warning','A checksum identifies the file. It cannot verify the publisher.')),button('back','Back',back));
      focusOn('version-' + index);
    }
    show(Math.max(0,records.findIndex(([,record]) => record === item)));
  }

  function details(item, back = backHome) {
    reset('details', back, item);
    const {release} = item;
    const m = release.manifest;
    const old = installed(m.id);
    const conflict = old && !same(item,old);
    const offer = item === old && updateFor(old);
    const failure = failureFor(item);
    const saved = !conflict && savedVersion(old);
    const restore = saved && updates(saved);
    const reasons = problems(item);
    const options = row();
    const warnings = [];
    const reopen = () => details(item,back);
    if (bundled(item) && !old && !reasons.length) options.append(button('launch','Open',() => launch(item,reopen)));
    if (failure) warnings.push(failure.message);
    if (conflict) warnings.push('Another source owns this app ID. Remove that installation first.');
    if (old && !conflict) {
      if (!problems(old).length) options.append(button('launch','Open ' + version(old), () => launch(old,reopen)));
      if (old.release.sha256 !== release.sha256 && !updates(item)) warnings.push('Blocked changed or older release. Keep the current installation.');
      if (old.release.manifest.author !== m.author || old.release.manifest.source !== m.source) warnings.push('Author or repository changed. Review before updating.');
      if (permissions(m) !== permissions(old.release.manifest)) warnings.push('Previously granted · ' + permissions(old.release.manifest));
    }
    if (offer && offer.release.sha256 !== saved?.release.sha256) {
      options.append(button('review','Review ' + version(offer),() => details(offer,back)));
    }
    if (!conflict && !reasons.length && (!old || updates(item)) && saved?.release.sha256 !== release.sha256) {
      const retry = failure && !failure.rollback;
      const install = bundled(item) ? 'Pin to Flipper' : memoryOnly ? 'Install for session' : 'Install on TV';
      const action = old ? 'Update to ' + version(item) : install;
      options.append(button('install',retry ? 'Retry ' + (old ? 'update' : 'install') : action,
        () => consent(retry ? failure.item : item,back,reopen)));
    }
    if (old && !conflict) {
      if (saved) {
        const blocked = problems(saved);
        const action = restore ? 'Restore' : 'Roll back to';
        if (blocked.length) warnings.push('Saved ' + version(saved) + ' unavailable · ' + blocked.join(' · '));
        else options.append(button('rollback', (failure?.rollback ? 'Retry · ' : '') + action + ' ' + version(saved),
          () => consent(saved,back,reopen,true)));
      }
      options.append(button('remove','Remove', () => confirm('Remove ' + old.release.manifest.name + '?', bundled(old) ? 'Remove the pin from Flipper microSD. You can still open this app in Discover.' :
        saved ? 'This removes the installed and saved versions from the TV.' : 'This removes the app from the TV. You can install it again from its catalogue.', () => {
        changeInstall(old);
        if (bundled(old)) pinCommand('remove',old);
        dismiss(old);
        back();
      },reopen)));
    }
    // Only permission-free examples with exact bundled bytes can use this shortcut.
    // launch() rechecks the digest and matching manifest before starting a view.
    if (!hybrid && !old && !reasons.length && !m.permissions.length && ['action','workshop'].includes(builtIn(item))) {
      const trial=button('try','Try without installing',() => launch(item,reopen,true));
      if (builtIn(item)==='workshop') options.prepend(trial);
      else options.append(trial);
    }
    if (failure) options.append(button('dismiss','Dismiss failure',() => { dismiss(item); back(); }));
    options.append(button('versions','Versions & source',() => versions(item,() => { reopen(); focusOn('versions'); })));
    options.append(button('back','Back', back));
    const status = old && !conflict ? 'Installed ' + version(old) +
      (updates(item) ? ' → ' + version(item) : saved ? ' · Saved ' + version(saved) : '') : 'Available ' + version(item);
    const content = box('detail', box('poster',artwork(item),label(m.category + ' · ' + release.size + ' B · ' + m.license)),
      box('copy',label(status + (hybrid && old && !conflict ? ' · ' + locationOf(old) : '')),title(m.name),box('source',credit(item) + '   ·   ' + provenance(item)),
        text(m.description), builtIn(item) === 'controller' ? box('game-tip','★  Includes Star Chase   ·   First to five stars wins.') : '',
        box('good',m.permissions.length ? 'Access · ' + permissions(m) : 'No permissions needed'),box('warning',[...reasons,...warnings].join(' · ')),options));
    const example = snapshot.find(s => s.files[release.sha256]);
    if (example) {
      // Screenshots are receiver assets for the exact bundled examples only.
      const main = sdk.parse('package',bytes(example.files[release.sha256])).main;
      const type = viewType(main);
      content.firstChild.append(button('example','View screenshot', () => {
        const close = () => { details(item,back); focusOn('example'); };
        reset('screenshot',close,item);
        if (type === 'workshop') {
          const canvas = el('canvas','activity-screen');
          canvas.setAttribute('aria-label','Starting screen of ' + m.name);
          view.append(box('spread',label(m.name + ' · Starting screen'),button('back','Back',close)),canvas);
          Workshop.mount(canvas,main.activity).close();
          return focusOn('back');
        }
        const image = el('img','example');
        image.src = 'example-' + type + '.png';
        image.alt = 'Browser preview of ' + m.name;
        view.append(box('spread',label('Browser example · simulated data'),button('back','Back',close)),image);
        focusOn('back');
      }));
    }
    view.append(content);
    const retry = failure?.rollback ? 'rollback' : 'install';
    focusOn(failure && get('b-' + retry) ? retry : options.firstChild.id.slice(2));
  }
  function confirm(heading, description, accept, cancel, item, approve = 'Confirm') {
    reset('confirm', cancel, item);
    const prompt = box('panel decision',title(heading),text(description),
      row(button('cancel','Cancel',cancel),button('confirm',approve,accept)));
    const tip = box('decision-tip');
    prompt.append(tip);
    const action = desktop ? 'Enter' : 'OK';
    const update = () => {
      tip.textContent = document.activeElement?.id === 'b-confirm' ?
        'Press ' + action + ' to confirm. ' + (desktop ? 'Esc' : 'Back') + ' cancels.' :
        'Press → to choose “' + approve + '”, then ' + action + '.';
    };
    prompt.addEventListener('focusin',update);
    view.append(prompt);
    focusOn('cancel');
  }
  function consent(item, back, cancel, rollback = false) {
    const m = item.release.manifest;
    const old = installed(m.id);
    const pin = bundled(item);
    const action = pin ? 'Pin' : rollback ? updates(item) ? 'Restore' : 'Roll back' : old ? 'Update' : 'Install';
    const change = old ? version(old) + ' → ' + version(item) : version(item);
    const storage = memoryOnly ? 'Available for this session only.' : 'Save this package on this TV for future Cast sessions.';
    const trust = item.sourceId ? 'Only continue if you trust the publisher. A matching file cannot prove who made it.' :
      'No catalogue to check against. Only approve files you recognise.';
    const description = pin ? 'Save this app’s fingerprint on Flipper microSD. No media or device information is saved.' :
      (hybrid ? storage + '\n' : '') + trust;
    confirm(action + ' ' + m.name + ' · ' + change + '?',
      credit(item) + '   ·   ' + provenance(item) +
      (old ? '\nCurrent permissions · ' + permissions(old.release.manifest) : '') +
      '\nRequested · ' + permissions(m) +
      (old ? '\n' + version(old) + ' will become the only saved copy.' : '') +
      '\n' + description,
      async () => {
        if (!item.raw) {
          failed(item,rollback,'File needed. Send the original .fcp.json or import it in Sources.',back);
          request('package',{sourceId:item.sourceId, appId:m.id, sha256:item.release.sha256});
          return;
        }
        const ticket = revision;
        get('b-confirm').textContent = 'Verifying…';
        try {
          await sdk.verifyPackage(bytes(item.raw), item.release);
          if (ticket !== revision) return;
          const fresh = {...item,previous:old && {...old,previous:undefined}};
          delete fresh.sessionOnly;
          if (old !== installed(m.id) || problems(item).length) return details(item,back);
          changeInstall(old,fresh);
          if (pin) pinCommand('save',fresh);
        } catch (err) {
          if (ticket === revision) failed(item,rollback,err.message,back);
          return;
        }
        dismiss(item);
        details(installed(m.id),back);
        if (pin) notice('Saving pin to Flipper microSD…');
        else notice(version(item) + (memoryOnly || installed(m.id).sessionOnly ? ' ready for this session only' : ' installed on this TV'));
      },cancel,item,action + (pin ? ' to Flipper' : memoryOnly ? ' for session' : ' on TV'));
  }
  async function launch(item,back,preview = false) {
    const m = item.release.manifest;
    if (needsAccess.has(item) && m.permissions.length) {
      return confirm('Open ' + m.name + '?',credit(item) + '\nRequested · ' + permissions(m) +
        '\nAllow this saved import to use the connected device for this Cast session?',() => {
        needsAccess.delete(item);
        return launch(item,back);
      },back,item,'Allow this session');
    }
    const ticket = revision;
    const pkg = await sdk.verifyPackage(bytes(item.raw), item.release);
    if (ticket !== revision || problems(item).length) return;
    reset('app', back, item);
    running = openView(pkg, {backHint:value => hints(null,value),view,el,box,title,label,row,button,text,focusOn,notice,back,request,preview,gameMode,hybrid,board:capabilities.board});
    sync();
  }
  function sourceList(target) {
    const list = sources();
    view.append(box('spread', title('Catalogue sources'), row(
      ...(hybrid ? [] : [button('import','Import files', () => get('files').click())]),
      ...(!hybrid && (android || location.href === 'about:srcdoc') ? [button('add','Add from phone', () => {
        request('addSource');
        notice(android ? 'Hold OK on the TV remote to pair. On your phone, open Catalogues and send one to the TV.' :
          'On the simulated phone, open Catalogues and send one to the TV.');
      })] : []))));
    for (const s of list) {
      const c = s.catalog;
      const item = button('source-' + c.id, box('summary',box('name',c.name),text(c.publisher + ' · ' + c.source)),
        () => inspect(s), 'sourceRow');
      item.sourceId = c.id;
      item.append(box('pill', (snapshot.includes(s) ? 'Bundled' : 'Imported') + '  ·  ' + (enabled(s) ? 'Enabled' : 'Disabled')));
      view.append(item);
    }
    for (const s of snapshot.filter(s => !list.some(t => t.catalog.id === s.catalog.id))) {
      view.append(button('restore-' + s.catalog.id,'Restore ' + s.catalog.name, () => review(s.catalog,s.files,true)));
    }
    focusOn(target || (list.length && 'source-' + list[0].catalog.id));
  }
  function inspect(s) {
    const c = s.catalog;
    const back = () => home('sources','source-' + c.id);
    reset('source',back,null,s);
    const others = library.disabled.filter(id => id !== c.id);
    view.append(box('panel',label(snapshot.includes(s) ? 'Bundled snapshot' : 'User-approved import'),title(c.name),
      text(c.publisher + ' · ' + c.id + '\n' + c.source),text(c.releases.length + ' releases · File checks detect changes. Anyone can enter a publisher name.'),
      row(button('browse','Browse', () => {
        if (!enabled(s)) return notice('Enable this source to browse it.');
        tab = 'discover'; filter = c.id; category = 'all'; home();
      }),button('toggle',enabled(s) ? 'Disable' : 'Enable', () => {
        commit({disabled:enabled(s) ? [...others,c.id] : others});
        clearSourceAttempts(c.id);
        inspect(s); focusOn('toggle');
      }),...(hybrid ? [] : [button('refresh','Refresh', () => {
        request('refresh',{sourceId:c.id});
        notice('Choose Import files and select the new catalogue. Nothing downloads automatically.');
      })]),button('delete','Remove', () => confirm('Remove source?', c.name + '\nTV installs will stay available.', () => {
        commit({sources:library.sources.filter(t => t !== s),disabled:others,
          hidden:[...library.hidden.filter(id => id !== c.id), ...snapshot.filter(t => t.catalog.id === c.id).map(() => c.id)]});
        clearSourceAttempts(c.id);
        home('sources');
      },() => inspect(s))),button('back','Back',back))));
    focusOn();
  }
  function checkVersion(release,known) {
    const m = release.manifest;
    if (known && known.manifest.id === m.id && known.manifest.version === m.version && known.sha256 !== release.sha256)
      throw Error('This version already has another digest. Request a new version.');
  }
  function review(catalog, files = {}, restore = false) {
    const id = catalog.id;
    const old = sources().find(t => t.catalog.id === id);
    const pinned = snapshot.find(s => s.catalog.id === id);
    if (hybrid && !restore && (pinned || catalog.releases.some(r => reserved.has(r.manifest.id))))
      throw Error('This catalogue or app ID belongs to a bundled source.');
    if (pinned && !same(identity(pinned.catalog),identity(catalog))) throw Error('This catalogue ID belongs to a bundled source.');
    if (old && !same(identity(old.catalog),identity(catalog))) throw Error('Publisher or repository changed. Remove the old source before adding this one.');
    for (const r of catalog.releases) {
      for (const s of [old,pinned]) checkVersion(r,s?.catalog.releases.find(v => v.manifest.id === r.manifest.id));
      const active = installed(r.manifest.id);
      if (active && same(identity(catalog),active)) {
        checkVersion(r,active.release);
        checkVersion(r,active.previous?.release);
      }
    }
    if (!old && sources().length >= 12) throw Error('Remove a source before adding another (12 maximum).');
    const cancel = () => home('sources');
    reset('review',cancel,null,{catalog});
    const save = () => {
      const cached = {};
      for (const r of catalog.releases) {
        const raw = files[r.sha256] || old?.files[r.sha256] || pinned?.files[r.sha256];
        if (raw) cached[r.sha256] = raw;
      }
      commit({sources:[...library.sources.filter(t => t.catalog.id !== id),...(restore ? [] : [{catalog,files:cached}])],
        hidden:library.hidden.filter(t => t !== id),disabled:library.disabled.filter(t => t !== id)});
      clearSourceAttempts(id);
      tab = 'discover'; category = 'all'; filter = id; home();
    };
    view.append(label(restore ? 'Restore bundled snapshot' : 'Review source · unverified publisher'),
      title(catalog.name),text(catalog.publisher + ' · ' + id + '\n' + catalog.source),
      text('Only add sources you trust. No permissions are granted until installation.'),
      row(button('cancel','Cancel',cancel),button('approve',old ? 'Replace index' : 'Add source',save)));
    for (const r of catalog.releases) {
      const m = r.manifest;
      const oldApp = installed(m.id);
      const conflict = oldApp && !same(identity(catalog),oldApp);
      const status = conflict ? 'App ID conflict' : oldApp && versionDelta(m.version,oldApp.release.manifest.version) > 0 ?
        'Update ' + version(oldApp) + ' → v' + m.version : 'v' + m.version;
      view.append(button('inspect-' + m.id, box('summary',box('name', m.name + ' · ' + m.author),text(status + ' · ' + permissions(m))),
        () => notice([m.id,...sdk.compatibility(m,capabilities).map(explain)].join(' · ')), 'sourceRow'));
    }
    focusOn('cancel');
  }
  async function incoming(raw) {
    if (typeof raw !== 'string') throw Error('Expected UTF-8 package text.');
    if (raw.length > sdk.limits.package) throw Error('File exceeds SDK limit.');
    const release = await sdk.makeRelease(bytes(raw),'import.fcp.json');
    if (current?.sourceId && screen === 'details' && current.release.manifest.id === release.manifest.id &&
        current.release.manifest.version === release.manifest.version && current.release.sha256 !== release.sha256) {
      const message = 'Package digest differs from the selected release. Send the original package file.';
      const failure = failureFor(current);
      if (failure && !failure.rollback) return failed(current,false,message,returnTo);
      throw Error(message);
    }
    const possible = sources().filter(s => enabled(s) && s.catalog.releases.some(r => r.sha256 === release.sha256));
    const source = possible.find(s => s.catalog.id === (current?.sourceId || document.activeElement?.item?.sourceId || filter)) || possible[0];
    if (source) {
      const matched = source.catalog.releases.find(r => r.sha256 === release.sha256);
      const item = itemOf(source,matched);
      try { await sdk.verifyPackage(bytes(raw),matched); }
      catch (err) { return failed(item,false,err.message + '. Check the index and file.',backHome); }
      item.raw = raw;
      const failure = failureFor(item);
      if (failure && !failure.rollback) {
        failure.item = item;
        failure.message = 'File verified. Retry to confirm installation.';
      }
      return details(item);
    }
    if (hybrid && reserved.has(release.manifest.id)) throw Error('This app ID belongs to a bundled source.');
    const item = {sourceId:null,publisher:null,origin:null,raw,release};
    const m = release.manifest;
    const active = installed(m.id);
    if (active && same(item,active)) {
      checkVersion(release,active.release);
      checkVersion(release,active.previous?.release);
    }
    const reason = problems(item);
    reset('preview',backHome,item);
    const actions = row(button('cancel','Cancel',backHome));
    if (!reason.length) actions.append(button('preview','Allow preview', () => launch(item,backHome,true)));
    actions.append(button('details','Details', () => details(item)));
    view.append(box('panel',label('Private package · unverified publisher'),title(m.name),
      text(m.author + '  /  ' + m.id + '\n' + m.description),text(permissions(m)),box('warning',reason.join(' · ')),actions));
    focusOn('cancel');
  }
  get('files').onchange = e => guard(async () => {
    const list = [...e.target.files];
    e.target.value = '';
    if (!list.length) return;
    if (list.length > 65) throw Error('Select one index and up to 64 packages.');
    let catalog;
    const files = {};
    for (const file of list) {
      const app = file.name.endsWith('.fcp.json');
      if (file.size > (app ? 16384 : 262144)) throw Error('File exceeds SDK limit.');
      const data = new Uint8Array(await file.arrayBuffer());
      if (app) {
        const release = await sdk.makeRelease(data,'import.fcp.json');
        files[release.sha256] = new TextDecoder().decode(data);
      } else {
        if (catalog) throw Error('Select only one catalogue.');
        catalog = sdk.parse('catalog',data);
      }
    }
    if (catalog) {
      for (const digest of Object.keys(files)) {
        const release = catalog.releases.find(r => r.sha256 === digest);
        if (!release) throw Error('A package does not match the SHA-256 digests in this index.');
        await sdk.verifyPackage(bytes(files[digest]),release);
      }
      return review(catalog,files);
    }
    if (list.length === 1) return incoming(Object.values(files)[0]);
    throw Error('Include a catalogue for multiple packages.');
  });
  const keys = 'up down left right ok back play pause playpause next previous'.split(' ');
  function input(key, player = 1) {
    if (!keys.includes(key)) return;
    if (!running && document.activeElement?.tagName !== 'BUTTON') focusOn();
    if (running?.input(key,player)) return;
    if (key === 'back') return returnTo();
    if (player !== 1) return;
    if (key === 'ok') document.activeElement?.click();
    else if (['up','down','left','right'].includes(key)) move(key);
  }
  const remote = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
    Up:'up',Down:'down',Left:'left',Right:'right',Enter:'ok',NumpadEnter:'ok',OK:'ok',Select:'ok',' ':'ok',
    Backspace:'back',BrowserBack:'back',GoBack:'back',Escape:'back',Back:'back',
    MediaPlay:'play',MediaPause:'pause',MediaPlayPause:'playpause',MediaTrackNext:'next',MediaTrackPrevious:'previous'};
  const codes = {4:'back',8:'back',13:'ok',19:'up',20:'down',21:'left',22:'right',23:'ok',27:'back',37:'left',38:'up',39:'right',40:'down',166:'back'};
  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const second = {w:'up',s:'down',a:'left',d:'right',f:'ok'}[e.key];
    const key = second || remote[e.key] || remote[e.code] || ((!e.key || e.key === 'Unidentified') && codes[e.keyCode]);
    if (!key) return;
    e.preventDefault();
    if (!e.repeat || ['left','right','up','down'].includes(key)) input(key,second ? 2 : 1);
  });
  function receive(data) {
    if (data?.v !== 1) return;
    return guard(async () => {
      if (data.raw !== undefined && typeof data.raw !== 'string') throw Error('Expected UTF-8 text.');
      if (data.raw?.length > sdk.limits.catalog) throw Error('File exceeds SDK limit.');
      switch (data.type) {
        case 'input': return input(data.key,data.player);
        case 'padFocus':
          // Check the current screen here so delayed state replies cannot move P1 for P2.
          if (screen !== 'game' && ['up','down','left','right'].includes(data.key)) input(data.key);
          return;
        case 'catalog': return review(data.raw !== undefined ? sdk.parse('catalog',bytes(data.raw)) : parse('catalog',data.catalog));
        case 'package': return incoming(data.raw !== undefined ? data.raw : JSON.stringify(data.package));
        case 'capabilities': {
          const value = parse('capabilities',data.capabilities);
          if (value.mode !== mode || !['1.0.0','1.1.0'].includes(value.runtime) || !['1.0.0','1.1.0'].includes(value.sdk)) throw Error('Host mode or SDK mismatch.');
          listPins();
          const unchanged = value.board === capabilities.board &&
            value.permissions.length === capabilities.permissions.length &&
            value.permissions.every(p => capabilities.permissions.includes(p));
          explicitCapabilities = true;
          // The bridge advertises hardware grants. The renderer owns the local view version.
          capabilities = {...value,runtime:'1.1.0',sdk:'1.1.0'};
          if (hybrid) {
            if (unchanged) return;
            if (running && problems(current).length) return returnTo();
            if (screen === 'confirm' && current && problems(current).length) return home(tab,lastCard);
            if (screen === 'details') return details(current,returnTo);
            if (screen === 'preview' && problems(current).length) return home(tab,lastCard);
            if (['discover','installed','updates'].includes(screen)) home(tab,document.activeElement?.id.slice(2));
          } else if (!current || problems(current).length || screen === 'confirm') home(tab,lastCard);
          return;
        }
        case 'signal':
          // A receive-only bridge can advertise itself with the first reading.
          // Drop the sample until consent. An explicit host denial always wins.
          if (data.band === 'subghz' && !explicitCapabilities && !capabilities.permissions.includes('signal.subghz') &&
              Number.isInteger(data.frequency) && data.frequency > 0 && data.frequency < 1e9 &&
              Number.isFinite(data.rssi) && data.rssi >= -140 && data.rssi <= 0) {
            capabilities.permissions.push('signal.subghz');
            if (screen === 'discover' || screen === 'installed') home(tab,lastCard);
            else if (screen === 'details' && current.release.manifest.permissions.includes('signal.subghz')) details(current,returnTo);
            return;
          }
          return running?.receive(data);
        case 'disconnected': return disconnected();
        case 'library': return receipts(data);
        case 'pad': case 'status': case 'tracks': case 'music': case 'player': return running?.receive(data);
        case 'hello': listPins(true); return sync();
      }
    });
  }
  async function start() {
    try {
      if (hybrid) await restoreImports();
      else restoreLocal();
    } catch { memoryOnly = true; }
    addEventListener('message', e => {
      if (e.source === parent && e.origin === location.origin) receive(e.data);
    });
    window.FlipperCastTV = Object.freeze({receive,state});
    post('ready');
    home();
    if (memoryOnly) notice(hybrid ? 'TV storage unavailable or damaged. Imported apps last for this session only.' :
      'Storage unavailable or damaged. Changes last for this session only.');
  }
  start();
})();
