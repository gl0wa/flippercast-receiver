import { limits, parse, verifyPackage } from './sdk.js';
export async function read(file, limit) {
  if (!file) throw Error('Choose a file first.');
  if (file.size > limit) throw Error('File exceeds ' + limit + ' bytes.');
  return new Uint8Array(await file.arrayBuffer());
}

export function address(input, online) {
  let url;
  try { url = new URL(input); } catch { throw Error('Enter a full catalogue URL.'); }
  if (url.username || url.password || url.search || url.hash || /[?#]/.test(input))
    throw Error('Remove credentials, query and fragment from the address.');
  const lan = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)\d/.test(url.hostname)
    && /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname);
  if (!lan && !online) throw Error('Local mode accepts private IPv4 addresses. Enable web import for public HTTPS.');
  if (url.protocol !== 'https:' && !(lan && url.protocol === 'http:'))
    throw Error('Use HTTPS or a trusted LAN HTTP server.');
  return url.href;
}

export async function download(url, limit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, {
      credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
      signal: controller.signal, cache: 'no-store',
    });
    if (!response.ok) throw Error('Download failed (HTTP ' + response.status + ').');
    const reader = response.body.getReader();
    const buffer = new Uint8Array(limit);
    let offset = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) return buffer.slice(0, offset);
      if (offset + value.length > limit) {
        controller.abort();
        throw Error('Download exceeds ' + limit + ' bytes.');
      }
      buffer.set(value, offset);
      offset += value.length;
    }
  } catch (error) {
    if (error instanceof TypeError || error.name === 'AbortError')
      throw Error('Cannot reach source. Check Wi-Fi, CORS or redirects, or import files instead.');
    throw error;
  } finally { clearTimeout(timeout); }
}

export async function fromFiles(files) {
  const list = [...files];
  if (!list.length || list.length > 65) throw Error('Choose one index and up to 64 package files.');
  const indexes = list.filter(file => !file.name.endsWith('.fcp.json'));
  if (indexes.length !== 1) throw Error('Include one catalogue JSON file and optional .fcp.json packages.');
  const catalog = parse('catalog', await read(indexes[0], limits.catalog));
  const result = { catalog, files: {} };
  for (const file of list) {
    if (file === indexes[0]) continue;
    const release = catalog.releases.find(item => item.path === file.name);
    if (!release || result.files[release.sha256]) throw Error('Unexpected or repeated package: ' + file.name);
    try {
      const bytes = await read(file, limits.package);
      await verifyPackage(bytes, release);
      result.files[release.sha256] = new TextDecoder().decode(bytes);
    } catch (error) {
      throw Error(file.name + ' · ' + error.message);
    }
  }
  return result;
}

export async function qrText(file) {
  if (!file || file.size > 12 * 1024 * 1024 || !/^image\/(png|jpeg|webp)$/.test(file.type))
    throw Error('Choose a QR photo or screenshot (JPEG, PNG or WebP up to 12 MiB).');
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const ratio = Math.min(1, 1500 / Math.max(bitmap.width, bitmap.height));
  canvas.width = bitmap.width * ratio;
  canvas.height = bitmap.height * ratio;
  const context = canvas.getContext('2d');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const { default: decode } = await import('./qr.js');
  const qr = decode(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
  if (!qr) throw Error('No QR detected. Try a closer photo or paste the address.');
  return qr.data;
}
