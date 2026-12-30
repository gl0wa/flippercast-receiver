import { limits, parse, verifyPackage } from './sdk.js';
import { read } from './imports.js';
import { encode, serialize } from './ui.js';

const maxBytes = 2 * 1024 * 1024;
const format = 'flippercast.phone.1';

// Detect accidental changes to the whole payload, including draft and index
// metadata. This is not a signature. Packages still require SDK verification.
function checksum(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}

function record(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function check(condition) {
  if (!condition) throw Error('Invalid phone backup. Choose an unmodified backup file.');
}

// Bound the envelope shape before re-encoding untrusted JSON. In particular,
// never stringify arbitrary nested objects in place of SDK document strings.
function checkShape(sources, draft) {
  check(Array.isArray(sources) && (sources.length || draft !== null));
  if (sources.length > 16) throw Error('Backup exceeds 16 catalogues.');
  check(draft === null || typeof draft === 'string');
  for (const item of sources) {
    check(record(item) && Object.keys(item).length === 3 && typeof item.catalog === 'string' &&
      typeof item.enabled === 'boolean' && record(item.files));
    const keys = Object.keys(item.files);
    check(keys.length <= 64 && keys.every(key => typeof item.files[key] === 'string'));
  }
}

function documentBytes(text, limit) {
  check(typeof text === 'string' && text.length <= limit && !/[\uD800-\uDFFF]/u.test(text));
  const bytes = encode(text);
  check(bytes.length <= limit);
  return bytes;
}

// Keep SDK documents as text so the SDK sees the original keys and numbers.
// Only the current index, enabled flag and matching package text are portable.
async function validate(sources, draft) {
  let releases = 0;
  const ids = new Set(), apps = new Set();
  const result = [];
  for (const item of sources) {
    const catalog = parse('catalog', documentBytes(item.catalog, limits.catalog));
    if (ids.has(catalog.id)) throw Error('Repeated catalogue ID · ' + catalog.id);
    ids.add(catalog.id);
    releases += catalog.releases.length;
    if (releases > 128) throw Error('Backup exceeds 128 releases.');
    const files = {};
    for (const release of catalog.releases) {
      const { sha256, manifest } = release;
      if (apps.has(manifest.id)) throw Error('Conflicting app ID · ' + manifest.id);
      apps.add(manifest.id);
      if (Object.hasOwn(item.files, sha256)) {
        const raw = item.files[sha256];
        await verifyPackage(documentBytes(raw, limits.package), release);
        files[sha256] = raw;
      }
    }
    if (Object.keys(files).length !== Object.keys(item.files).length) throw Error('Unexpected package in backup.');
    result.push({ catalog, enabled: item.enabled, files });
  }
  return { sources: result, draft: draft === null ? null : parse('package', documentBytes(draft, limits.package)) };
}

export async function exportBackup(items, project) {
  if (!items.length && !project) throw Error('Choose a catalogue or draft to back up.');
  if (items.length > 16) throw Error('Backup exceeds 16 catalogues.');
  const sources = items.map(({ catalog, enabled, files }) => ({ catalog: JSON.stringify(catalog), enabled, files }));
  const draft = project ? serialize(project) : null;
  checkShape(sources, draft);
  const payload = JSON.stringify({ format, sources, draft });
  if (payload.length > maxBytes) throw Error('Backup exceeds 2 MiB.');
  const data = JSON.stringify({ crc32: checksum(encode(payload)), format, sources, draft });
  if (encode(data).length > maxBytes) throw Error('Backup exceeds 2 MiB.');
  await validate(sources, draft);
  return data;
}

export async function readBackup(file) {
  const bytes = await read(file, maxBytes);
  let text, data;
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    data = JSON.parse(text);
  } catch { throw Error('Invalid backup JSON or UTF-8.'); }
  check(record(data) && data.format === format);
  const { crc32, sources, draft } = data;
  check(typeof crc32 === 'string');
  checkShape(sources, draft);
  // Exact compact encoding rejects duplicate keys, extra fields and trailing data.
  check(JSON.stringify({ crc32, format, sources, draft }) === text);
  if (checksum(encode(JSON.stringify({ format, sources, draft }))) !== crc32)
    throw Error('Backup checksum mismatch.');
  return validate(sources, draft);
}
