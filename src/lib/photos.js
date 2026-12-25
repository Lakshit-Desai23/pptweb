// Photos: ZIP, folder or single uploads, matched to players automatically.
import JSZip from 'jszip';

const IMG = /\.(jpe?g|png|webp|gif|bmp|heic|jfif)$/i;
export const norm = (t) => String(t || '').toLowerCase().normalize('NFKC').replace(/[\s._\-()]+/g, '');

export function driveId(text) {
  const m = /(?:[?&]id=|\/d\/)([\w-]{20,})/.exec(text || '');
  return m ? m[1] : null;
}

function entry(name, blob) {
  const base = name.split('/').pop();
  const stem = base.replace(/\.[^.]+$/, '');
  return { name: base, stem, key: norm(stem), blob, url: URL.createObjectURL(blob) };
}

// Files (images or ZIPs) -> photo entries
export async function readPhotoFiles(fileList, onProgress) {
  const out = [];
  const files = [...fileList];
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    onProgress?.(i / files.length, f.name);
    if (/\.zip$/i.test(f.name)) {
      const zip = await JSZip.loadAsync(f);
      const items = Object.values(zip.files).filter((z) => !z.dir && IMG.test(z.name) && !z.name.includes('__MACOSX'));
      for (const z of items) {
        const blob = await z.async('blob');
        out.push(entry(z.name, new Blob([blob], { type: mime(z.name) })));
      }
    } else if (IMG.test(f.name) || (f.type || '').startsWith('image/')) {
      out.push(entry(f.webkitRelativePath || f.name, f));
    }
  }
  onProgress?.(1, '');
  return out;
}

function mime(n) {
  const e = n.split('.').pop().toLowerCase();
  return { png: 'image/png', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp' }[e] || 'image/jpeg';
}

// Find the photo for one player
export function matchPhoto(row, index, nameCol, photoCol, library, manual, drive = {}) {
  if (manual[index]) return manual[index];
  const value = photoCol ? String(row[photoCol] || '') : '';
  const id = driveId(value);
  if (id && drive[id]?.url) return { name: 'Google Drive', url: drive[id].url, blob: drive[id].blob, drive: true };
  if (!library.length) return null;
  const name = nameCol ? String(row[nameCol] || '') : '';
  const keys = [norm(name), id && norm(id), value && !id && norm(value.replace(/\.[^.]+$/, ''))].filter(Boolean);
  let hit = library.find((p) => keys.includes(p.key));
  if (hit) return hit;
  if (id) hit = library.find((p) => p.key.includes(norm(id)));
  if (hit) return hit;
  const nk = norm(name);
  if (nk.length >= 5) hit = library.find((p) => p.key.includes(nk));
  if (hit) return hit;
  // Google Forms ZIP names look like "IMG_123 - Player Name.jpg"
  if (nk.length >= 4) hit = library.find((p) => p.key.split(/-|–/).some((part) => part && nk.includes(part) && part.length >= 4));
  return hit || null;
}

// Crop a photo to the frame's shape (keeping more of the top) -> JPEG data URL
const cropCache = new Map();
export async function cropPhoto(url, w, h, maxW = 900) {
  const key = `${url}|${w}|${h}|${maxW}`;
  if (cropCache.has(key)) return cropCache.get(key);
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const target = w / h;
      let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
      if (sw / sh > target) { const nw = sh * target; sx = (sw - nw) / 2; sw = nw; }
      else { const nh = sw / target; sy = (sh - nh) * 0.25; sh = nh; }
      const outW = Math.min(maxW, Math.round(sw));
      const outH = Math.round(outW / target);
      const c = document.createElement('canvas');
      c.width = outW; c.height = outH;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
      resolve(c.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => reject(new Error('Could not open the photo'));
    img.src = url;
  });
  cropCache.set(key, p);
  p.catch(() => cropCache.delete(key));
  return p;
}

// Logo / image upload -> small data URL that fits in a saved design
export function shrinkImage(file, max = 600, type = 'image/png') {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL(type, 0.85));
    };
    img.onerror = () => reject(new Error('Could not open the image'));
    img.src = url;
  });
}
