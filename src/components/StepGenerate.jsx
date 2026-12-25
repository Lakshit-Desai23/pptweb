import { AnimatePresence, motion } from 'framer-motion';
import JSZip from 'jszip';
import { useMemo, useState } from 'react';
import Icon from './Icon.jsx';
import Slide from './Slide.jsx';
import { makeDeck } from '../lib/ppt.js';
import { downloadFile } from '../lib/store.js';

const safe = (s) => String(s || '').replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'player';

export default function StepGenerate({ tpl, records, nameCol, settings, photos, matched, onBack }) {
  const [mode, setMode] = useState('all');
  const [picked, setPicked] = useState(() => new Set());
  const [q, setQ] = useState('');
  const [perPlayer, setPerPlayer] = useState(false);
  const [job, setJob] = useState(null); // {phase, done, total, name}
  const [result, setResult] = useState(null);
  const [msg, setMsg] = useState('');

  const which = useMemo(() => (mode === 'all' ? records.map((_, i) => i) : [...picked].sort((a, b) => a - b)), [mode, picked, records]);
  const filtered = records.map((r, i) => ({ r, i })).filter(({ r }) => !q || String(r[nameCol] || '').toLowerCase().includes(q.toLowerCase()));

  const toggle = (i) => setPicked((s) => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; });

  const run = async () => {
    if (!which.length) return;
    setResult(null);
    setMsg('');
    const items = which.map((i) => ({ row: records[i], number: i + 1, photoUrl: photos[i]?.url || null, name: records[i][nameCol] || '' }));
    try {
      setJob({ phase: 'Building slides', done: 0, total: items.length });
      const deck = await makeDeck(items, tpl, settings, (d, t) => setJob({ phase: 'Building slides', done: d, total: t, name: items[d]?.name }));
      let zip = null;
      if (perPlayer && items.length > 1) {
        const z = new JSZip();
        for (let n = 0; n < items.length; n++) {
          setJob({ phase: 'Building separate decks', done: n, total: items.length, name: items[n].name });
          const blob = await makeDeck([items[n]], tpl, settings);
          z.file(`${items[n].number} ${safe(items[n].name)}.pptx`, blob);
        }
        setJob({ phase: 'Packing the ZIP', done: items.length, total: items.length });
        zip = await z.generateAsync({ type: 'blob' });
      }
      const title = items.length === 1 ? `${items[0].number} ${safe(items[0].name)}` : `${safe(settings.tournament || 'Auction')} Auction`;
      setResult({ deck, zip, title, items });
    } catch (e) {
      setMsg(`Could not build the deck: ${e.message || e}`);
    } finally {
      setJob(null);
    }
  };

  const save = async (blob, name) => {
    setMsg('');
    try {
      const r = await downloadFile(name, blob);
      setMsg(r === 'declined' ? 'Download cancelled.' : `${name} downloaded.`);
    } catch (e) {
      setMsg(`Download failed: ${e.message || e.code}`);
    }
  };

  const mb = (b) => `${(b.size / 1048576).toFixed(1)} MB`;

  return (
    <div className="stack">
      <div className="screen-head">
        <div>
          <p className="eyebrow">Step 4</p>
          <h2>Build the deck</h2>
        </div>
        <div className="head-actions">
          <button className="btn ghost" onClick={onBack}><Icon n="left" /> Design</button>
        </div>
      </div>

      <div className="grid-gen">
        <div className="card">
          <h3>Which players?</h3>
          <div className="seg big">
            <button className={mode === 'all' ? 'on' : ''} onClick={() => setMode('all')}>All ({records.length})</button>
            <button className={mode === 'pick' ? 'on' : ''} onClick={() => setMode('pick')}>Choose ({picked.size})</button>
          </div>
          <AnimatePresence initial={false}>
            {mode === 'pick' && (
              <motion.div className="pick" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                <div className="pick-tools">
                  <label className="search"><Icon n="search" /><input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
                  <button className="btn ghost small" onClick={() => setPicked(new Set(filtered.map((f) => f.i)))}>All</button>
                  <button className="btn ghost small" onClick={() => setPicked(new Set())}>None</button>
                </div>
                <div className="pick-list">
                  {filtered.map(({ r, i }) => (
                    <label key={i} className={`pick-row ${picked.has(i) ? 'on' : ''}`}>
                      <input type="checkbox" checked={picked.has(i)} onChange={() => toggle(i)} />
                      <span className="pick-num">{i + 1}</span>
                      <span className="pick-name">{r[nameCol] || '(no name)'}</span>
                      {!photos[i] && <span className="pill warn-pill">no photo</span>}
                    </label>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <label className="toggle">
            <input type="checkbox" checked={perPlayer} onChange={(e) => setPerPlayer(e.target.checked)} />
            <span className="track"><span /></span>Also make one deck per player (ZIP)
          </label>
          <p className="muted small">{matched} of {records.length} players have a photo. The rest show "{tpl.elements.find((e) => e.type === 'photo')?.missing || 'no photo'}".</p>
          <motion.button className="btn primary huge" whileTap={{ scale: 0.97 }} disabled={!which.length || !!job} onClick={run}>
            <Icon n="gavel" size={20} /> Build {which.length === 1 ? '1 slide' : `${which.length} slides`}
          </motion.button>
        </div>

        <div className="card result-card">
          <AnimatePresence mode="wait">
            {job ? (
              <motion.div key="job" className="gen-job" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="hammer"><Icon n="gavel" size={42} /></div>
                <b>{job.phase}…</b>
                <span className="muted">{job.done} / {job.total} {job.name ? `· ${job.name}` : ''}</span>
                <span className="bar big"><motion.span animate={{ width: `${(job.done / Math.max(1, job.total)) * 100}%` }} /></span>
              </motion.div>
            ) : result ? (
              <motion.div key="done" className="gen-done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <motion.div className="stamp" initial={{ scale: 2.5, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: -10, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 14 }}>SOLD!</motion.div>
                <h3>Your {result.items.length === 1 ? '1-slide' : `${result.items.length}-slide`} deck is ready</h3>
                <div className="dl-row">
                  <motion.button className="btn primary" whileTap={{ scale: 0.97 }} onClick={() => save(result.deck, `${result.title}.pptx`)}>
                    <Icon n="download" /> Download PPT ({mb(result.deck)})
                  </motion.button>
                  {result.zip && (
                    <motion.button className="btn ghost" whileTap={{ scale: 0.97 }} onClick={() => save(result.zip, `${result.title} - players.zip`)}>
                      <Icon n="zip" /> Download ZIP of decks ({mb(result.zip)})
                    </motion.button>
                  )}
                </div>
                {msg && <p className="muted small">{msg}</p>}
                <div className="thumbs">
                  {result.items.slice(0, 12).map((it, n) => (
                    <motion.div key={it.number} className="thumb" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05 * n }}>
                      <Slide tpl={tpl} row={it.row} settings={settings} number={it.number} photoUrl={it.photoUrl} width={220} />
                    </motion.div>
                  ))}
                </div>
                {result.items.length > 12 && <p className="muted small">+ {result.items.length - 12} more slides in the deck</p>}
              </motion.div>
            ) : (
              <motion.div key="idle" className="gen-idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="idle-stack">
                  {which.slice(0, 3).map((i, n) => (
                    <div key={i} className="idle-card" style={{ transform: `translate(${n * 18}px, ${n * 14}px) rotate(${(n - 1) * 3}deg)`, zIndex: 3 - n }}>
                      <Slide tpl={tpl} row={records[i]} settings={settings} number={i + 1} photoUrl={photos[i]?.url} width={300} />
                    </div>
                  ))}
                </div>
                <p className="muted">Press Build and your slides appear here.</p>
                {msg && <p className="error">{msg}</p>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
