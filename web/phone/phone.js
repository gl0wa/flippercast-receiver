import { $, el, box, button, icon, note, task, tell } from './ui.js';
import { library } from './library.js';
import { studio } from './studio.js';

const pairing = $('#pairing');
const controls = $('#controls');
const sessionKey = 'flippercast.session.1';
const fromQR = new URLSearchParams(location.hash.slice(1)).get('code');
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
let session, pending = false, polling = false;
try {
  const saved = JSON.parse(sessionStorage.getItem(sessionKey));
  if (saved?.expires > Date.now() && typeof saved.token === 'string') session = saved;
  else sessionStorage.removeItem(sessionKey);
} catch { /* Private browsing may limit storage. */ }

function switchTab(name) {
  for (const section of document.querySelectorAll('main > section')) section.hidden = section.id !== name;
  for (const btn of document.querySelectorAll('nav button')) {
    if (btn.dataset.tab === name) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  }
  window.scrollTo(0, 0);
}
for (const btn of document.querySelectorAll('nav button')) {
  btn.prepend(icon(btn.dataset.tab));
  btn.onclick = () => switchTab(btn.dataset.tab);
}
$('#connection').onclick = () => {
  switchTab('remote');
  $('#code')?.focus();
};

function clearSession() {
  session = null;
  try { sessionStorage.removeItem(sessionKey); } catch { /* Memory only. */ }
  render();
}

async function post(path, body, auth) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (auth) headers.Authorization = 'Bearer ' + auth.token;
    const response = await fetch('/api/' + path, {
      method: 'POST', mode: 'same-origin', redirect: 'error', credentials: 'omit',
      signal: controller.signal, headers, body: JSON.stringify(body),
    });
    if (response.status === 401 && auth && session === auth) clearSession();
    if (!response.ok) throw Error(({
      401: auth ? 'Session ended. Open Remote to pair again.' : 'Code expired or denied. Get a fresh code on TV.',
      403: 'Open the address shown on TV to pair.',
      404: 'Open this page from the local TV pairing QR.',
      409: 'A request is pending. Decline it on TV or wait one minute.',
      413: 'This message exceeds the TV size limit.',
      429: 'Too many requests. Wait a minute before retrying.',
    })[response.status] || 'TV request failed (' + response.status + '). Try again.');
    return await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) throw Error('Open the phone page from the QR on your TV.');
    if (error instanceof TypeError || controller.signal.aborted)
      throw Error('TV unreachable. Check Wi-Fi and keep FlipperCast open on TV.');
    throw error;
  } finally { clearTimeout(timeout); }
}

async function pair(code) {
  if (pending) return;
  const feedback = $('#feedback');
  if (!/^\d{6}$/.test(code)) {
    feedback.textContent = 'Enter all six digits shown on TV.';
    return;
  }
  pending = true;
  $('#pair').disabled = $('#code').disabled = true;
  feedback.textContent = 'Requesting access…';
  try {
    const result = await post('pair', { code, name: 'Phone' });
    if (!result.ticket || result.status !== 'pending') throw Error('Unexpected pairing response.');
    const deadline = Date.now() + Math.min(60, result.expiresIn) * 1000;
    $('#code').value = '';
    while (Date.now() < deadline) {
      feedback.replaceChildren('Check ', el('strong', {}, result.ticket.slice(0, 6)),
        ' on TV, then press OK there. Back denies access.');
      await new Promise(resolve => setTimeout(resolve, 1500));
      const data = await post('status', { ticket: result.ticket });
      if (data.status === 'pending') continue;
      if (data.status !== 'paired' || !data.token || !(data.expiresIn > 0)) break;
      session = { token: data.token, expires: Date.now() + data.expiresIn * 1000 };
      try { sessionStorage.setItem(sessionKey, JSON.stringify(session)); } catch { tell('Paired until reload.'); }
      render();
      return;
    }
    throw Error('Confirmation timed out. Use a fresh code.');
  } catch (error) {
    feedback.textContent = error.message;
    $('#pair').disabled = $('#code').disabled = false;
  } finally { pending = false; }
}

function showSelection(data) {
  if (!session || data?.v !== 1 || data.type !== 'state' || typeof data.screen !== 'string') return;
  $('#selection').textContent = [data.screen, data.appId, data.sourceId,
    Number.isInteger(data.focus) ? 'Focus ' + (data.focus + 1) : null].filter(Boolean).join(' · ');
}
window.addEventListener('message', event => {
  if (event.source === window.parent && event.origin === location.origin) showSelection(event.data);
});
async function checkSession() {
  if (!session || polling || document.hidden) return;
  if (session.expires <= Date.now()) {
    clearSession();
    tell('Session expired. Pair again on Remote.');
    return;
  }
  polling = true;
  const auth = session;
  try {
    const data = await post('state', {}, auth);
    if (auth === session) showSelection(data);
  } catch (error) {
    if (session === auth) $('#selection').textContent = 'Reconnecting… Check Wi-Fi and the TV app.';
    else if (!session) tell(error.message);
  } finally { polling = false; }
}
setInterval(checkSession, 1500);

async function send(type, value) {
  const auth = session;
  if (!auth || auth.expires <= Date.now()) {
    if (auth) clearSession();
    throw Error('Pair with your TV on Remote first.');
  }
  const key = type === 'input' ? 'key' : typeof value === 'string' ? 'raw' : type;
  const reply = await post('message', { v: 1, type, [key]: value }, auth);
  if (!reply.ok) throw Error('TV did not accept the request. Retry.');
}
let queue = Promise.resolve();
for (const btn of controls.querySelectorAll('button')) {
  const key = btn.dataset.key;
  if (key !== 'ok') btn.append(icon(key));
  btn.onclick = () => {
    const current = session;
    queue = queue.then(() => current === session && send('input', key)).catch(error => tell(error.message));
  };
}
function render() {
  $('#connection span').textContent = session ? 'Paired' : 'Not paired';
  $('#connection').classList.toggle('paired', !!session);
  for (const btn of controls.querySelectorAll('button')) btn.disabled = !session;
  if (session) {
    const until = new Date(session.expires).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    pairing.replaceChildren(box('row', el('h2', {}, 'Connected TV'), task('Revoke', async () => {
      const result = await post('revoke', {}, session);
      if (result.ok) clearSession();
    }, 'danger')), el('p', { id: 'selection' }, 'Waiting for TV…'),
    note('Expires at ' + until + '. Press Left on the TV pairing panel to revoke all phones.'),
    button('Forget on this phone', () => {
      clearSession();
      tell('Phone cleared. Use Left on the TV pairing panel to revoke access.');
    }, 'link'));
  } else {
    const code = el('input', { id: 'code', type: 'text', inputMode: 'numeric', pattern: '[0-9]{6}',
      maxLength: 6, autocomplete: 'one-time-code', placeholder: '000000', required: true });
    code.setAttribute('aria-label', 'Six-digit TV code');
    const form = el('form', { className: 'row', onsubmit: event => {
      event.preventDefault();
      pair(code.value);
    } }, code, el('button', { className: 'primary', id: 'pair' }, 'Pair TV'));
    pairing.replaceChildren(box('pair-heading', box('intro', el('h1', {}, 'Pair your TV'),
      note('Hold Select on your TV remote, then enter the six-digit code.')),
    el('img', { alt: '', src: 'tv.svg' })), form, el('p', { id: 'feedback', role: 'status' }),
    el('details', {}, el('summary', {}, 'Pairing help'),
      note('Use the same trusted Wi-Fi. HTTP is unencrypted. Open the address on the TV or scan its QR with your camera. Codes expire in two minutes. If access ends, reopen the panel with Menu or hold Select to pair again.')));
  }
}
render();
library($('#library'), send, () => !!session);
studio($('#studio'), send);
if (!session && /^\d{6}$/.test(fromQR)) {
  $('#code').value = fromQR;
  pair(fromQR);
}
