// Google Drive photos: through this site's /api/drive (Vercel), or straight from Google when the host allows it.
import { driveId } from './photos.js';

const PROXY = '/api/drive';
let proxy = null; // Promise<boolean>

export function hasProxy() {
  proxy ||= fetch(`${PROXY}?ping=1`, { cache: 'no-store' })
    .then(async (r) => r.ok && (r.headers.get('content-type') || '').includes('json') && (await r.json()).ok === true)
    .catch(() => false);
  return proxy;
}

async function asImage(r) {
  if (!r.ok) {
    let msg = '';
    try { msg = (await r.json()).error || ''; } catch { /* not JSON */ }
    throw new Error(msg || `Google answered ${r.status}`);
  }
  const blob = await r.blob();
  if (!blob.type.startsWith('image/')) throw new Error('Not an image. Is the file shared as "Anyone with the link"?');
  return blob;
}

async function direct(id) {
  const urls = [`https://lh3.googleusercontent.com/d/${id}=w1600`, `https://drive.google.com/thumbnail?id=${id}&sz=w1600`];
  let last;
  for (const u of urls) {
    try { return await asImage(await fetch(u, { mode: 'cors', credentials: 'omit' })); } catch (e) { last = e; }
  }
  const err = new Error('This page cannot reach Google Drive directly.');
  err.blocked = !(last && last.message && /shared|Google answered/.test(last.message));
  throw err;
}

export async function fetchDrivePhoto(id) {
  if (await hasProxy()) return asImage(await fetch(`${PROXY}?id=${encodeURIComponent(id)}`));
  return direct(id);
}

// Unique Drive ids found in one column
export function driveIds(records, column) {
  if (!column) return [];
  return [...new Set(records.map((r) => driveId(r[column])).filter(Boolean))];
}

// Load many photos, a few at a time. onDone(id, {url}|{error}); returns when finished or cancelled.
export async function loadDrivePhotos(ids, onDone, isCancelled, workers = 5) {
  const queue = [...ids];
  let blocked = false;
  const work = async () => {
    while (queue.length && !isCancelled() && !blocked) {
      const id = queue.shift();
      try {
        const blob = await fetchDrivePhoto(id);
        if (!isCancelled()) onDone(id, { url: URL.createObjectURL(blob), blob });
      } catch (e) {
        if (e.blocked) blocked = true;
        if (!isCancelled()) onDone(id, { error: e.message || 'Could not load', blocked: !!e.blocked });
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(workers, ids.length) }, work));
  return { blocked, left: queue };
}
