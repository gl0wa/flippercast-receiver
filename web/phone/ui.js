export const $ = selector => document.querySelector(selector);
export function el(tag, props = {}, ...items) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  for (const item of items.flat()) {
    if (item != null && item !== false) node.append(item);
  }
  return node;
}
export const box = (className, ...children) => el('div', { className }, ...children);
export const note = text => el('p', {}, text);
export const title = text => el('h2', {}, text);
export const field = (name, control) => el('label', {}, name, control);
export const button = (text, fn, className = '') =>
  el('button', { type: 'button', className, onclick: fn }, text);

const paths = {
  remote: 'M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2ZM14.5 8a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0M10 15h.1m3.9 0h.1M10 18h4',
  library: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  studio: 'm4 16 12-12q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4M3 4h5M5.5 1.5v5M16 19h5M18.5 16.5v5',
  up: 'm6 15 6-6 6 6', down: 'm6 9 6 6 6-6', left: 'm15 6-6 6 6 6', right: 'm9 6 6 6-6 6',
  back: 'm9 4-6 6 6 6M3 10h12q6 0 6 5t-6 5h-3',
  playpause: 'M3 5v14l9-7zM16 5v14M21 5v14',
  next: 'M6 5v14l10-7zM19 5v14', previous: 'M18 5v14L8 12zM5 5v14',
  close: 'M6 6l12 12M6 18 18 6', plus: 'M12 4v16M4 12h16',
};
export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', paths[name]);
  svg.append(path);
  return svg;
}

const dialog = $('dialog');
let timer;
export function tell(message) {
  const target = $('#toast');
  target.textContent = message;
  target.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => target.hidden = true, 3700);
}

export function sheet(heading, ...children) {
  const close = button(icon('close'), () => dialog.close(), 'close');
  close.setAttribute('aria-label', 'Close');
  dialog.replaceChildren(box('row sheet-title', el('h2', { id: 'modal-title' }, heading), close),
    ...children, el('p', { id: 'error', role: 'alert' }));
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
export function report(error) {
  if (dialog.open) {
    $('#error').textContent = error.message;
    $('#error').scrollIntoView({ block: 'nearest' });
  } else tell(error.message);
}
export function task(label, run, className = 'primary') {
  const btn = button(label, async () => {
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    if ($('#error')) $('#error').textContent = '';
    try { await run(); } catch (error) { report(error); }
    finally { btn.disabled = false; btn.removeAttribute('aria-busy'); }
  }, className);
  return btn;
}
export function artwork({ glyph, color }) {
  const tile = box('art', glyph);
  if (/^#[0-9a-f]{6}$/i.test(color)) {
    tile.style.backgroundColor = color;
    const [r, g, b] = color.slice(1).match(/../g).map(x => parseInt(x, 16));
    tile.style.color = r * .299 + g * .587 + b * .114 > 148 ? '#151515' : '#fff';
  }
  return tile;
}
export const encode = text => new TextEncoder().encode(text);
export const serialize = value => JSON.stringify(value, null, 2) + '\n';
export function save(name, value) {
  const href = URL.createObjectURL(new Blob([value], { type: 'application/json' }));
  const link = el('a', { href, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 30000);
}
