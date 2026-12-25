import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { driveId, readPhotoFiles } from '../lib/photos.js';

function Ring({ value, total }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const p = total ? value / total : 0;
  return (
    <svg viewBox="0 0 84 84" className="ring">
      <circle cx="42" cy="42" r={r} className="ring-bg" />
      <motion.circle cx="42" cy="42" r={r} className="ring-fg" strokeDasharray={c}
        initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - p) }} transition={{ duration: 0.8, ease: 'easeOut' }} />
      <text x="42" y="40" textAnchor="middle" className="ring-num">{value}</text>
      <text x="42" y="56" textAnchor="middle" className="ring-sub">of {total}</text>
    </svg>
  );
}

function DrivePanel({ ids, drive, run, retry }) {
  if (!ids.length) return null;
  const ok = ids.filter((id) => drive[id]?.url).length;
  const failed = ids.filter((id) => drive[id]?.error);
  const loading = run.state === 'loading';
  const reasons = [...new Set(failed.map((id) => drive[id].error))].slice(0, 3);
  return (
    <div className={`card drive ${run.blocked ? 'blocked' : ''}`}>
      <div className="drive-head">
        <span className="drive-icon"><Icon n="cloud" size={20} /></span>
        <div className="drive-text">
          <b>
            {loading ? `Loading photos from Google Drive… ${ok} of ${ids.length}`
              : run.blocked ? 'Google Drive photos can’t load on this page'
                : failed.length ? `${ok} of ${ids.length} Drive photos loaded` : `All ${ids.length} Drive photos loaded`}
          </b>
          <span className="muted small">
            {run.blocked
              ? 'This copy of the site can’t reach Google Drive. Open your Vercel site for automatic photos, or upload a ZIP of the Drive folder below.'
              : failed.length && !loading
                ? `${failed.length} could not load: ${reasons.join(' · ')}`
                : 'Links in your Excel are fetched automatically. Files must be shared as “Anyone with the link”.'}
          </span>
        </div>
        {!loading && failed.length > 0 && !run.blocked && (
          <button className="btn ghost small" onClick={retry}><Icon n="redo" /> Retry {failed.length}</button>
        )}
      </div>
      {loading && <span className="bar"><motion.span animate={{ width: `${(ok / ids.length) * 100}%` }} /></span>}
    </div>
  );
}

export default function StepPhotos({ records, nameCol, photoCol, photos, library, setLibrary, manual, setManual,
  drive, driveRun, driveIds, retryDrive, onNext, onBack }) {
  const [busy, setBusy] = useState(null);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [over, setOver] = useState(false);
  const one = useRef(null);
  const target = useRef(-1);
  const matched = photos.filter(Boolean).length;

  const addFiles = async (files) => {
    if (!files?.length) return;
    setBusy({ p: 0, name: '' });
    try {
      const got = await readPhotoFiles(files, (p, name) => setBusy({ p, name }));
      setLibrary((old) => [...old, ...got]);
    } finally {
      setBusy(null);
    }
  };

  const list = useMemo(() => records.map((r, i) => ({ r, i, p: photos[i] }))
    .filter(({ p }) => filter === 'all' || (filter === 'missing' ? !p : !!p))
    .filter(({ r }) => !q || String(r[nameCol] || '').toLowerCase().includes(q.toLowerCase())), [records, photos, filter, q, nameCol]);

  return (
    <div className="stack">
      <div className="screen-head">
        <div>
          <p className="eyebrow">Step 2</p>
          <h2>Player photos</h2>
        </div>
        <div className="head-actions">
          <button className="btn ghost" onClick={onBack}><Icon n="left" /> Back</button>
          <button className="btn primary" onClick={onNext}>Next: Design <Icon n="right" /></button>
        </div>
      </div>

      <DrivePanel ids={driveIds} drive={drive} run={driveRun} retry={retryDrive} />

      <div className="grid-photo-top">
        <label className={`drop compact ${over ? 'over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files); }}>
          <input type="file" multiple accept="image/*,.zip" hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
          <span className="drop-icon">{busy ? <span className="spinner" /> : <Icon n="zip" size={24} />}</span>
          <span className="drop-title">{busy ? `Opening… ${Math.round(busy.p * 100)}%` : 'Drop a ZIP or photos here'}</span>
          <span className="drop-sub">{busy ? busy.name : 'A downloaded Drive folder, or many photos at once'}</span>
          {busy && <span className="bar"><motion.span animate={{ width: `${busy.p * 100}%` }} /></span>}
        </label>
        <div className="card ring-card">
          <Ring value={matched} total={records.length} />
          <div>
            <b>{matched === records.length ? 'Every player has a photo!' : `${records.length - matched} photos missing`}</b>
            <p className="muted small">
              {library.length > 0 && `${library.length} uploaded photos. `}
              Photos match by player name. Click a card to set one yourself.
            </p>
            <label className="btn ghost small">
              <Icon n="folder" /> Whole folder
              <input type="file" hidden multiple webkitdirectory="" directory="" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
            </label>
          </div>
        </div>
      </div>

      {driveIds.length > 0 && driveRun.blocked && (
        <details className="card help" open>
          <summary><Icon n="link" /> Getting the Drive photos in as a ZIP</summary>
          <ol>
            <li>Open Google Drive and find the form’s photo folder (for example <i>“ખેલાડીનો ફોટો (File responses)”</i>).</li>
            <li>Right-click the folder → <b>Download</b>. Drive gives you a ZIP file.</li>
            <li>Drop that ZIP above. Photos whose file name contains the player’s name match automatically.</li>
            <li>For any that are left, open the photo from the card’s <Icon n="link" size={12} /> link, download it, and click the card to add it.</li>
          </ol>
        </details>
      )}

      <div className="filter-row">
        <div className="seg big">
          {[['all', `All ${records.length}`], ['missing', `Missing ${records.length - matched}`], ['found', `Found ${matched}`]].map(([k, l]) => (
            <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </div>
        <label className="search"><Icon n="search" /><input placeholder="Search players…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      </div>

      <input ref={one} type="file" accept="image/*" hidden onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (f && target.current >= 0) {
          setManual((m) => ({ ...m, [target.current]: { name: f.name, url: URL.createObjectURL(f), blob: f } }));
        }
      }} />
      <motion.div layout className="people">
        <AnimatePresence initial={false}>
          {list.slice(0, 300).map(({ r, i, p }) => {
            const link = photoCol && driveId(r[photoCol]) ? r[photoCol] : '';
            const d = link ? drive[driveId(link)] : null;
            return (
              <motion.div layout key={i} className={`person ${p ? 'ok' : 'missing'}`}
                initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.18 }}>
                <button className="person-photo" onClick={() => { target.current = i; one.current?.click(); }} title="Change photo">
                  {p ? <motion.img src={p.url} alt="" loading="lazy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} />
                    : d?.loading ? <span className="ph"><span className="spinner" /><small>Loading from Drive</small></span>
                      : <span className="ph"><Icon n="plus" size={20} /><small>{d?.error ? 'Drive failed · add photo' : 'Add photo'}</small></span>}
                  <span className="person-num">{i + 1}</span>
                  {p?.drive && <span className="person-src" title="From Google Drive"><Icon n="cloud" size={12} /></span>}
                </button>
                <div className="person-meta">
                  <b title={r[nameCol]}>{r[nameCol] || '(no name)'}</b>
                  <div className="person-actions">
                    {manual[i] && <button title="Remove the photo you added" onClick={() => setManual((m) => { const n = { ...m }; delete n[i]; return n; })}><Icon n="x" size={13} /></button>}
                    {link.startsWith('https://') && <a href={link} target="_blank" rel="noreferrer" title="Open the photo in Google Drive"><Icon n="link" size={13} /></a>}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
