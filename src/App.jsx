import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './components/Icon.jsx';
import StepExcel from './components/StepExcel.jsx';
import StepPhotos from './components/StepPhotos.jsx';
import StepDesign from './components/StepDesign.jsx';
import StepGenerate from './components/StepGenerate.jsx';
import { guess } from './lib/excel.js';
import { matchPhoto } from './lib/photos.js';
import { autoTemplate, columnsUsed, newId, photoColumn, withIds } from './lib/template.js';
import { useHistory } from './lib/history.js';
import { deleteDesign, loadAll, saveDesign, saveSettings } from './lib/store.js';
import { driveIds, loadDrivePhotos } from './lib/drive.js';

const STEPS = [
  { key: 'excel', label: 'Excel', icon: 'table' },
  { key: 'photos', label: 'Photos', icon: 'user' },
  { key: 'design', label: 'Design', icon: 'edit' },
  { key: 'ppt', label: 'PPT', icon: 'slides' },
];
const DEFAULT_SETTINGS = { tournament: 'Rural Premier League', season: 'Season 1', organizer: 'Organizer', price: '', logo: '' };

export default function App() {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [data, setData] = useState(null); // {fileName, headers, records, wb, sheet, sheets}
  const [nameCol, setNameCol] = useState('');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [library, setLibrary] = useState([]);
  const [manual, setManual] = useState({});
  const [designs, setDesigns] = useState({});
  const [designId, setDesignId] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [online, setOnline] = useState(false);
  const [saveState, setSaveState] = useState('');
  const [drive, setDrive] = useState({}); // drive id -> {url}|{error}|{loading}
  const [driveRun, setDriveRun] = useState({ state: 'idle', blocked: false }); // idle | loading | done
  const [driveTry, setDriveTry] = useState(0);
  const hist = useHistory(null);
  const tpl = hist.value;

  // ---- load saved designs and settings first
  useEffect(() => {
    loadAll().then(({ designs: d, settings: s, online: on }) => {
      const clean = {};
      Object.entries(d || {}).forEach(([id, t]) => { if (t && Array.isArray(t.elements)) clean[id] = withIds(t); });
      setDesigns((now) => ({ ...clean, ...now }));
      setSettings({ ...DEFAULT_SETTINGS, ...(s?.tournament ? s.tournament : {}) });
      if (s?.nameCol) setNameCol(s.nameCol);
      if (s?.designId) setDesignId(s.designId);
      setOnline(on);
      setLoaded(true);
    });
  }, []);

  // ---- autosave settings
  const firstSettings = useRef(true);
  useEffect(() => {
    if (!loaded) return undefined;
    if (firstSettings.current) { firstSettings.current = false; return undefined; }
    const t = setTimeout(() => saveSettings({ tournament: settings, nameCol, designId }).catch(() => {}), 800);
    return () => clearTimeout(t);
  }, [settings, nameCol, designId, loaded]);

  // ---- autosave the design
  const lastSaved = useRef('');
  useEffect(() => {
    if (!tpl || !designId) return undefined;
    const json = JSON.stringify(tpl);
    if (json === lastSaved.current) return undefined;
    setSaveState('saving');
    const t = setTimeout(async () => {
      try {
        await saveDesign(designId, tpl);
        lastSaved.current = json;
        setDesigns((d) => ({ ...d, [designId]: tpl }));
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [tpl, designId]);

  const openDesign = (id, t) => {
    const d = t || designs[id];
    if (!d) return;
    lastSaved.current = JSON.stringify(d);
    setDesignId(id);
    hist.reset(d);
    setSaveState('saved');
  };

  const createAuto = (headers, records, name) => {
    const pick = guess(headers, records);
    if (nameCol && headers.includes(nameCol)) pick.name = nameCol;
    const t = { ...autoTemplate(pick), name: name || `Design ${Object.keys(designs).length + 1}` };
    const id = newId();
    setDesigns((d) => ({ ...d, [id]: t }));
    saveDesign(id, t).catch(() => {});
    lastSaved.current = JSON.stringify(t);
    setDesignId(id);
    hist.reset(t);
    return id;
  };

  // ---- a new Excel arrived
  const onData = (d) => {
    setData(d);
    setManual({});
    const g = guess(d.headers, d.records);
    const nc = nameCol && d.headers.includes(nameCol) ? nameCol : g.name || d.headers[0] || '';
    setNameCol(nc);
    const fits = (t) => { const c = columnsUsed(t); return c.size > 0 && [...c].every((x) => d.headers.includes(x)); };
    const order = [designId, ...Object.keys(designs).filter((k) => k !== designId)];
    const found = order.find((id) => designs[id] && fits(designs[id]));
    if (found) openDesign(found);
    else {
      const pick = { ...g, name: nc };
      const t = { ...autoTemplate(pick), name: `${d.fileName.replace(/\.[^.]+$/, '')} design` };
      const id = newId();
      setDesigns((x) => ({ ...x, [id]: t }));
      saveDesign(id, t).catch(() => {});
      openDesign(id, t);
    }
  };

  const records = data?.records || [];
  const headers = data?.headers || [];
  const pcol = (tpl && photoColumn(tpl)) || (data ? guess(headers, records).photo || '' : '');
  const photos = useMemo(() => records.map((r, i) => matchPhoto(r, i, nameCol, pcol, library, manual, drive)),
    [records, nameCol, pcol, library, manual, drive]);

  // ---- Google Drive photos: load automatically as soon as the Excel has links
  const ids = useMemo(() => driveIds(records, pcol), [records, pcol]);
  useEffect(() => {
    const todo = ids.filter((id) => !drive[id]);
    if (!todo.length) return undefined;
    let cancelled = false;
    setDriveRun({ state: 'loading', blocked: false });
    setDrive((d) => {
      const n = { ...d };
      todo.forEach((id) => { n[id] = { loading: true }; });
      return n;
    });
    loadDrivePhotos(todo, (id, r) => setDrive((d) => ({ ...d, [id]: r })), () => cancelled)
      .then(({ blocked, left }) => {
        if (cancelled) return;
        if (left.length) setDrive((d) => { const n = { ...d }; left.forEach((id) => { n[id] = { error: 'Skipped', blocked: true }; }); return n; });
        setDriveRun({ state: 'done', blocked });
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids, driveTry]);
  const retryDrive = () => {
    setDrive((d) => Object.fromEntries(Object.entries(d).filter(([, v]) => !v.error)));
    setDriveTry((t) => t + 1);
  };
  const photoFor = (i) => photos[i]?.url || null;

  const go = (i) => {
    if (i > 0 && !data) return;
    setDir(i > step ? 1 : -1);
    setStep(i);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const removeDesign = (id) => {
    const rest = { ...designs };
    delete rest[id];
    setDesigns(rest);
    deleteDesign(id).catch(() => {});
    if (id === designId) {
      const next = Object.keys(rest)[0];
      if (next) openDesign(next, rest[next]);
      else if (data) createAuto(headers, records);
    }
  };

  const duplicateDesign = () => {
    if (!tpl) return;
    const id = newId();
    const t = { ...structuredClone(tpl), name: `${tpl.name || 'Design'} (copy)` };
    setDesigns((d) => ({ ...d, [id]: t }));
    saveDesign(id, t).catch(() => {});
    openDesign(id, t);
  };

  const matched = photos.filter(Boolean).length;

  return (
    <div className="app">
      <header className="top">
        <div className="brand" onClick={() => go(0)}>
          <span className="mark"><Icon n="gavel" size={18} /></span>
          <span className="brand-name">Auction PPT Studio</span>
        </div>
        <nav className="steps" aria-label="Steps">
          {STEPS.map((s, i) => {
            const locked = i > 0 && !data;
            return (
              <button key={s.key} className={`step ${i === step ? 'on' : ''} ${i < step ? 'done' : ''}`} disabled={locked} onClick={() => go(i)}>
                <span className="step-dot">{i < step ? <Icon n="check" size={14} /> : i + 1}</span>
                <span className="step-label">{s.label}</span>
                {i === step && <motion.span layoutId="step-pill" className="step-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              </button>
            );
          })}
        </nav>
        {driveRun.state === 'loading' && (
          <button className="drive-badge" onClick={() => data && go(1)} title="Loading photos from Google Drive">
            <span className="spinner small" />
            {Object.values(drive).filter((v) => v.url).length}/{ids.length} photos
          </button>
        )}
        <div className={`sync ${online ? 'on' : ''}`} title={online ? 'Designs are saved to your claude.ai account' : 'Designs are saved in this browser'}>
          <Icon n={online ? 'cloud' : 'device'} size={15} />
          <span>{online ? 'Saved online' : 'Saved in browser'}</span>
        </div>
      </header>

      <main className="main">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.section key={step} custom={dir} className="screen"
            initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}>
            {step === 0 && (
              <StepExcel data={data} onData={onData} nameCol={nameCol} setNameCol={setNameCol}
                settings={settings} setSettings={setSettings} onNext={() => go(1)} setData={setData}
                setLibrary={setLibrary} />
            )}
            {step === 1 && data && (
              <StepPhotos records={records} nameCol={nameCol} photoCol={pcol} photos={photos} library={library}
                setLibrary={setLibrary} manual={manual} setManual={setManual} drive={drive} driveRun={driveRun}
                driveIds={ids} retryDrive={retryDrive} onNext={() => go(2)} onBack={() => go(0)} />
            )}
            {step === 2 && data && tpl && (
              <StepDesign tpl={tpl} hist={hist} designs={designs} designId={designId} openDesign={openDesign}
                createAuto={() => createAuto(headers, records)} duplicateDesign={duplicateDesign} removeDesign={removeDesign}
                headers={headers} records={records} nameCol={nameCol} settings={settings} photoFor={photoFor}
                saveState={saveState} onNext={() => go(3)} onBack={() => go(1)} />
            )}
            {step === 3 && data && tpl && (
              <StepGenerate tpl={tpl} records={records} nameCol={nameCol} settings={settings} photos={photos}
                matched={matched} onBack={() => go(2)} />
            )}
          </motion.section>
        </AnimatePresence>
      </main>
      <footer className="foot">
        Your Excel and photos stay in your browser. Drive photos are fetched only to build your slides.
      </footer>
    </div>
  );
}
