import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import Slide from './Slide.jsx';
import { loadTable, readWorkbook, guess } from '../lib/excel.js';
import { autoTemplate, applyTheme } from '../lib/template.js';
import { SAMPLE_HEADERS, SAMPLE_RECORDS } from '../lib/sample.js';
import { shrinkImage } from '../lib/photos.js';

const DEMO_COLORS = [['#1E3A8A', '#F6C966'], ['#7F1D1D', '#FECACA'], ['#14532D', '#BBF7D0'], ['#4C1D95', '#E9D5FF']];

// Colourful avatar photos for the sample players
function avatar(name, i) {
  const c = document.createElement('canvas');
  c.width = 400; c.height = 460;
  const x = c.getContext('2d');
  const [a, b] = DEMO_COLORS[i % DEMO_COLORS.length];
  const g = x.createLinearGradient(0, 0, 400, 460);
  g.addColorStop(0, a); g.addColorStop(1, '#0B0B0F');
  x.fillStyle = g; x.fillRect(0, 0, 400, 460);
  x.fillStyle = b; x.globalAlpha = 0.9;
  x.beginPath(); x.arc(200, 175, 82, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.ellipse(200, 450, 150, 160, 0, Math.PI, 0); x.fill();
  x.globalAlpha = 1; x.fillStyle = a; x.font = 'bold 64px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText([...name].filter((ch) => /\S/.test(ch))[0] || '?', 200, 178);
  return new Promise((r) => c.toBlob((blob) => r(blob), 'image/png'));
}

const DEMO_TPLS = (() => {
  const pick = guess(SAMPLE_HEADERS, SAMPLE_RECORDS);
  const base = autoTemplate(pick);
  return [base, applyTheme(base, 'Red Ball'), applyTheme(base, 'Modern Sports')];
})();
const DEMO_SETTINGS = { tournament: 'Rural Premier League', season: 'Season 8 · 2026', organizer: 'RPL Committee', price: '5000' };

function Hero() {
  const w = typeof window !== 'undefined' && window.innerWidth < 860 ? 240 : 340;
  const [pics, setPics] = useState([]);
  useEffect(() => {
    let urls = [];
    Promise.all([0, 3, 5].map((r, i) => avatar(SAMPLE_RECORDS[r]['Full Name'], i + 1))).then((blobs) => {
      urls = blobs.map((b) => URL.createObjectURL(b));
      setPics(urls);
    });
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);
  return (
    <div className="hero-art" aria-hidden="true">
      {DEMO_TPLS.map((t, i) => (
        <motion.div key={i} className="fan-card"
          initial={{ opacity: 0, y: 40, rotate: 0 }}
          animate={{ opacity: 1, y: [0, -6, 0], rotate: (i - 1) * 7, x: (i - 1) * (w / 7.4) }}
          transition={{ opacity: { delay: 0.15 * i, duration: 0.5 }, rotate: { delay: 0.15 * i, type: 'spring', stiffness: 120 },
            x: { delay: 0.15 * i, type: 'spring', stiffness: 120 }, y: { delay: 1 + i * 0.4, duration: 4, repeat: Infinity, ease: 'easeInOut' } }}
          style={{ zIndex: i === 1 ? 3 : 1, width: w }}>
          <Slide tpl={t} row={SAMPLE_RECORDS[[0, 3, 5][i]]} settings={DEMO_SETTINGS} number={[1, 4, 6][i]} width={w} photoUrl={pics[i]} />
        </motion.div>
      ))}
      <motion.div className="sold" initial={{ scale: 2.4, opacity: 0, rotate: -24 }} animate={{ scale: 1, opacity: 1, rotate: -12 }}
        transition={{ delay: 1, type: 'spring', stiffness: 260, damping: 14 }}>SOLD!</motion.div>
    </div>
  );
}

export default function StepExcel({ data, onData, nameCol, setNameCol, settings, setSettings, onNext, setLibrary }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const input = useRef(null);

  const open = async (file) => {
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const wb = await readWorkbook(file);
      const sheet = wb.SheetNames[0];
      const t = loadTable(wb, sheet);
      if (!t.records.length) throw new Error('This Excel file has no player rows.');
      onData({ fileName: file.name, wb, sheet, sheets: wb.SheetNames, ...t });
    } catch (e) {
      setError(e.message || 'Could not read this Excel file.');
    } finally {
      setBusy(false);
    }
  };

  const sample = async () => {
    const lib = await Promise.all(SAMPLE_RECORDS.map(async (r, i) => {
      const blob = await avatar(r['Full Name'], i);
      return { name: `${r['Full Name']}.png`, stem: r['Full Name'], key: r['Full Name'].toLowerCase().replace(/\s+/g, ''), blob,
        url: URL.createObjectURL(blob) };
    }));
    setLibrary(lib);
    onData({ fileName: 'Sample players.xlsx', wb: null, sheet: 'Players', sheets: ['Players'], headers: SAMPLE_HEADERS,
      records: SAMPLE_RECORDS });
  };

  const changeSheet = (sheet) => {
    const t = loadTable(data.wb, sheet);
    onData({ ...data, sheet, ...t });
  };

  const stats = useMemo(() => {
    if (!data) return null;
    const links = data.headers.find((h) => data.records.filter((r) => /^https?:/.test(r[h])).length > data.records.length / 2);
    return { players: data.records.length, cols: data.headers.length, links };
  }, [data]);

  if (!data) {
    return (
      <div className="hero">
        <div className="hero-copy">
          <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>Drop your Excel.<br />Walk away with the auction deck.</motion.h1>
          <motion.p className="lead" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
            A Google Form response sheet or any spreadsheet, whatever the column names. One slide per player with their
            photo, in a design you control, from your phone or computer.
          </motion.p>
          <motion.label className={`drop ${over ? 'over' : ''} ${busy ? 'busy' : ''}`}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); open(e.dataTransfer.files?.[0]); }}>
            <input ref={input} type="file" accept=".xlsx,.xlsm,.xls,.csv" hidden onChange={(e) => open(e.target.files?.[0])} />
            <span className="drop-icon">{busy ? <span className="spinner" /> : <Icon n="upload" size={26} />}</span>
            <span className="drop-title">{busy ? 'Reading your Excel…' : 'Drop your Excel file here'}</span>
            <span className="drop-sub">or <u>click to choose a file</u> · .xlsx, .xls, .csv</span>
          </motion.label>
          {error && <p className="error">{error}</p>}
          <button className="link-btn" onClick={sample}><Icon n="sparkle" /> Try it with sample data</button>
        </div>
        <Hero />
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="screen-head">
        <div>
          <p className="eyebrow">Step 1</p>
          <h2>{data.fileName}</h2>
        </div>
        <div className="head-actions">
          <label className="btn ghost">
            <Icon n="file" /> Another Excel
            <input type="file" accept=".xlsx,.xlsm,.xls,.csv" hidden onChange={(e) => open(e.target.files?.[0])} />
          </label>
          <button className="btn primary" onClick={onNext}>Next: Photos <Icon n="right" /></button>
        </div>
      </div>
      {error && <p className="error">{error}</p>}

      <div className="stats">
        <motion.div className="stat" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <b>{stats.players}</b><span>players</span>
        </motion.div>
        <motion.div className="stat" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <b>{stats.cols}</b><span>columns</span>
        </motion.div>
        <motion.div className="stat wide" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <label>Player name column
            <select value={nameCol} onChange={(e) => setNameCol(e.target.value)}>
              {data.headers.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
          </label>
          {data.sheets.length > 1 && (
            <label>Sheet
              <select value={data.sheet} onChange={(e) => changeSheet(e.target.value)}>
                {data.sheets.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
          )}
        </motion.div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Excel data</h3>
          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th>{data.headers.map((h) => <th key={h} className={h === nameCol ? 'hl' : ''}>{h}</th>)}</tr></thead>
              <tbody>
                {data.records.slice(0, 50).map((r, i) => (
                  <tr key={i}><td className="muted">{i + 1}</td>{data.headers.map((h) => (
                    <td key={h} className={h === nameCol ? 'hl' : ''}>{/^https?:/.test(r[h]) ? <span className="pill"><Icon n="link" size={12} /> link</span> : r[h]}</td>
                  ))}</tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.records.length > 50 && <p className="muted small">Showing the first 50 of {data.records.length}</p>}
        </div>

        <div className="card">
          <h3>Tournament</h3>
          <p className="muted small">These fill {'{@tournament}'}, {'{@season}'} and the other tournament fields on your slides.</p>
          {[['tournament', 'Tournament name'], ['season', 'Season / date'], ['organizer', 'Organizer'], ['price', 'Base price (₹)']].map(([k, l]) => (
            <label key={k} className="field">
              <span className="field-label">{l}</span>
              <input value={settings[k] || ''} inputMode={k === 'price' ? 'numeric' : undefined}
                onChange={(e) => setSettings({ ...settings, [k]: e.target.value })} />
            </label>
          ))}
          <div className="field">
            <span className="field-label">Logo</span>
            <div className="logo-row">
              <span className="logo-box">{settings.logo ? <img src={settings.logo} alt="Logo" /> : <Icon n="badge" size={22} />}</span>
              <label className="btn ghost small">
                <Icon n="upload" /> {settings.logo ? 'Change' : 'Upload'}
                <input type="file" accept="image/*" hidden onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setSettings({ ...settings, logo: await shrinkImage(f, 360, 'image/png') });
                }} />
              </label>
              {settings.logo && <button className="btn ghost small" onClick={() => setSettings({ ...settings, logo: '' })}>Remove</button>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
