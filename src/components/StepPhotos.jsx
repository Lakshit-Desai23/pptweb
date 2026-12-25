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
      <text x="42" y="56" textAnchor="middle" className="ring-sub">/ {total}</text>
    </svg>
  );
}

export default function StepPhotos({ records, nameCol, photoCol, photos, library, setLibrary, manual, setManual, onNext, onBack }) {
  const [busy, setBusy] = useState(null);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [over, setOver] = useState(false);
  const one = useRef(null);
  const target = useRef(-1);
  const matched = photos.filter(Boolean).length;
  const links = photoCol ? records.filter((r) => driveId(r[photoCol])).length : 0;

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
          <h2>Players na photo</h2>
        </div>
        <div className="head-actions">
          <button className="btn ghost" onClick={onBack}><Icon n="left" /> Paachhal</button>
          <button className="btn primary" onClick={onNext}>Aagal: Design <Icon n="right" /></button>
        </div>
      </div>

      <div className="grid-photo-top">
        <label className={`drop compact ${over ? 'over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files); }}>
          <input type="file" multiple accept="image/*,.zip" hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
          <span className="drop-icon">{busy ? <span className="spinner" /> : <Icon n="zip" size={24} />}</span>
          <span className="drop-title">{busy ? `Kholi rahyo chhu… ${Math.round(busy.p * 100)}%` : 'Photos ni ZIP ke photos ahiya chhodo'}</span>
          <span className="drop-sub">{busy ? busy.name : 'Google Drive folder ni zip, ke ghana photo ek sathe'}</span>
          {busy && <span className="bar"><motion.span animate={{ width: `${busy.p * 100}%` }} /></span>}
        </label>
        <div className="card ring-card">
          <Ring value={matched} total={records.length} />
          <div>
            <b>{matched === records.length ? 'Badha photo mali gaya!' : `${records.length - matched} photo baki`}</b>
            <p className="muted small">{library.length} photo upload thaya. Naam thi jate match thay chhe; card par click kari ne jate pan muki shako.</p>
            <label className="btn ghost small">
              <Icon n="folder" /> Aakho folder
              <input type="file" hidden multiple webkitdirectory="" directory="" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
            </label>
          </div>
        </div>
      </div>

      {links > 0 && (
        <details className="card help" open={matched === 0}>
          <summary><Icon n="link" /> Excel ma {links} Google Drive photo link chhe — photo kevi rite lavva?</summary>
          <ol>
            <li>Google Drive kholo → Form no photo folder (jem ke <i>“ખેલાડીનો ફોટો (File responses)”</i>).</li>
            <li>Folder upar right-click → <b>Download</b>. Drive ek ZIP file aapshe.</li>
            <li>E ZIP ahiya upar chhodo. Photo na naam ma player nu naam hoy to jate match thashe.</li>
            <li>Je baki rahe, e card par <Icon n="link" size={12} /> thi Drive ma photo kholi download karo, ane card par click kari muko.</li>
          </ol>
        </details>
      )}

      <div className="filter-row">
        <div className="seg big">
          {[['all', `Badha ${records.length}`], ['missing', `Baki ${records.length - matched}`], ['found', `Malya ${matched}`]].map(([k, l]) => (
            <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </div>
        <label className="search"><Icon n="search" /><input placeholder="Player shodho…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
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
            return (
              <motion.div layout key={i} className={`person ${p ? 'ok' : 'missing'}`}
                initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.18 }}>
                <button className="person-photo" onClick={() => { target.current = i; one.current?.click(); }} title="Photo badlo">
                  {p ? <img src={p.url} alt="" loading="lazy" /> : <span className="ph"><Icon n="plus" size={20} /><small>Photo muko</small></span>}
                  <span className="person-num">{i + 1}</span>
                </button>
                <div className="person-meta">
                  <b title={r[nameCol]}>{r[nameCol] || '(naam nathi)'}</b>
                  <div className="person-actions">
                    {manual[i] && <button title="Jate mukelo photo kadho" onClick={() => setManual((m) => { const n = { ...m }; delete n[i]; return n; })}><Icon n="x" size={13} /></button>}
                    {link.startsWith('https://') && <a href={link} target="_blank" rel="noreferrer" title="Drive ma photo kholo"><Icon n="link" size={13} /></a>}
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
