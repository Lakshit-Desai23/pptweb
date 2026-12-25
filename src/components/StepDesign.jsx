import { useState } from 'react';
import Editor from './Editor.jsx';
import Icon from './Icon.jsx';

export default function StepDesign({ tpl, hist, designs, designId, openDesign, createAuto, duplicateDesign, removeDesign,
  headers, records, nameCol, settings, photoFor, saveState, onNext, onBack }) {
  const [confirm, setConfirm] = useState(false);
  const missing = [...new Set((tpl.elements || []).flatMap((e) => (e.type === 'text'
    ? [...String(e.text || '').matchAll(/\{([^{}@]+)\}/g)].map((m) => m[1]) : e.type === 'photo' && e.column ? [e.column] : [])))]
    .filter((c) => !headers.includes(c));

  return (
    <div className="stack">
      <div className="screen-head">
        <div>
          <p className="eyebrow">Step 3</p>
          <h2>Slide nu design</h2>
        </div>
        <div className="head-actions">
          <span className={`save-state ${saveState}`}>
            {saveState === 'saving' ? 'Save thay chhe…' : saveState === 'error' ? 'Save na thayu' : 'Save thai gayu'}
          </span>
          <button className="btn ghost" onClick={onBack}><Icon n="left" /> Paachhal</button>
          <button className="btn primary" onClick={onNext}>Aagal: PPT <Icon n="right" /></button>
        </div>
      </div>

      <div className="design-bar card">
        <div className="design-chips">
          {Object.entries(designs).map(([id, d]) => (
            <button key={id} className={`chip ${id === designId ? 'on' : ''}`} onClick={() => openDesign(id)}>
              <span className="chip-swatch" style={{ background: d.background }} />{d.name || 'Design'}
            </button>
          ))}
        </div>
        <div className="design-actions">
          <input className="rename" value={tpl.name || ''} placeholder="Design nu naam" aria-label="Design nu naam"
            onChange={(e) => hist.set({ ...tpl, name: e.target.value }, false)} onBlur={() => hist.set(tpl, true)} />
          <button className="btn ghost small" onClick={createAuto}><Icon n="sparkle" /> Navu auto design</button>
          <button className="btn ghost small" onClick={duplicateDesign}><Icon n="copy" /> Copy</button>
          {confirm ? (
            <span className="confirm">Kadhi nakhu?
              <button className="btn danger small" onClick={() => { removeDesign(designId); setConfirm(false); }}>Ha</button>
              <button className="btn ghost small" onClick={() => setConfirm(false)}>Na</button>
            </span>
          ) : (
            <button className="btn ghost small" onClick={() => setConfirm(true)}><Icon n="trash" /> Delete</button>
          )}
        </div>
      </div>
      {missing.length > 0 && (
        <p className="warn">Aa design na column aa Excel ma nathi: <b>{missing.join(', ')}</b> — e lakhan khali aavse. Vastu par click kari column badlo.</p>
      )}

      <Editor tpl={tpl} set={hist.set} undo={hist.undo} redo={hist.redo} canUndo={hist.canUndo} canRedo={hist.canRedo}
        headers={headers} records={records} nameCol={nameCol} settings={settings} photoFor={photoFor} />
    </div>
  );
}
