// Saving designs and settings: claude.ai database (all devices) or this browser (localStorage).
const LS = 'auction-ppt-studio:v1';
let dbPromise = null;

function claudeUse(name, ms = 8000) {
  if (!window.claude || typeof window.claude.use !== 'function') return Promise.resolve(null);
  return Promise.race([window.claude.use(name).catch(() => null), new Promise((r) => setTimeout(() => r(null), ms))]);
}

export const getDb = () => (dbPromise ||= claudeUse('db'));
let dlPromise = null;
export const getDownloads = () => (dlPromise ||= claudeUse('downloads', 15000));

function lsRead() {
  try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch { return {}; }
}
function lsWrite(data) {
  try { localStorage.setItem(LS, JSON.stringify(data)); } catch { /* browser storage is off */ }
}

export async function loadAll() {
  const local = lsRead();
  const db = await getDb();
  if (!db) return { designs: local.designs || {}, settings: local.settings || {}, online: false };
  try {
    const [ds, st] = await Promise.all([db.collection('designs').get(), db.doc('settings/main').get()]);
    const designs = {};
    ds.docs.forEach((d) => { designs[d.id] = structuredClone(d.data()); });
    return { designs, settings: st.exists ? structuredClone(st.data()) : local.settings || {}, online: true };
  } catch {
    return { designs: local.designs || {}, settings: local.settings || {}, online: false };
  }
}

const queues = {};
function serial(key, fn) {
  const prev = queues[key] || Promise.resolve();
  const next = prev.then(fn, fn);
  queues[key] = next.catch(() => {});
  return next;
}

export async function saveDesign(id, tpl) {
  const local = lsRead();
  local.designs = { ...(local.designs || {}), [id]: tpl };
  lsWrite(local);
  const db = await getDb();
  if (db) return serial('d' + id, () => db.collection('designs').doc(id).set(JSON.parse(JSON.stringify(tpl))));
}

export async function deleteDesign(id) {
  const local = lsRead();
  if (local.designs) delete local.designs[id];
  lsWrite(local);
  const db = await getDb();
  if (db) return serial('d' + id, () => db.collection('designs').doc(id).delete());
}

export async function saveSettings(settings) {
  const local = lsRead();
  local.settings = settings;
  lsWrite(local);
  const db = await getDb();
  if (db) return serial('settings', () => db.doc('settings/main').set(JSON.parse(JSON.stringify(settings))));
}

// File download: the claude.ai downloads capability, or a normal browser download elsewhere
export async function downloadFile(filename, blob) {
  const dl = await getDownloads();
  if (dl) {
    try {
      await dl.save({ filename, data: blob });
      return 'saved';
    } catch (e) {
      if (e && e.code === 'declined') return 'declined';
      if (e && !['unavailable', 'not_granted', 'capability_disabled', 'capability_removed'].includes(e.code)) throw e;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  return 'saved';
}
