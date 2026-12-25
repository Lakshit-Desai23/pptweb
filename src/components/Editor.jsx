import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Slide, { useWidth } from './Slide.jsx';
import { H, MUTED, SETTING_KEYS, THEMES, W, applyTheme, newElement, newId } from '../lib/template.js';
import { shrinkImage } from '../lib/photos.js';
import Icon from './Icon.jsx';

const KIND = { text: 'Lakhan', rect: 'Box', photo: 'Photo', image: 'Image' };
const SETTING_LABEL = { '@tournament': 'Tournament', '@season': 'Season', '@organizer': 'Organizer',
  '@price': 'Base price', '@number': 'Slide number', '@initials': 'Initials' };
const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const isTyping = (t) => t && (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable);

function describe(e) {
  if (e.type === 'text') return e.text?.replace(/\n/g, ' ') || '(khali)';
  if (e.type === 'photo') return e.column || 'Photo';
  if (e.type === 'image') return e.path === '{@logo}' ? 'Logo' : 'Image';
  return `${e.w}×${e.h}`;
}

export default function Editor({ tpl, set, undo, redo, canUndo, canRedo, headers, records, nameCol, settings, photoFor }) {
  const [sel, setSel] = useState(null);
  const [row, setRow] = useState(0);
  const [guides, setGuides] = useState([]);
  const [menu, setMenu] = useState(null);
  const [tab, setTab] = useState('props');
  const stageRef = useRef(null);
  const width = useWidth(stageRef);
  const k = width / W || 1;
  const drag = useRef(null);
  const fileRef = useRef(null);

  const els = tpl.elements;
  const index = els.findIndex((e) => e.id === sel);
  const cur = index >= 0 ? els[index] : null;
  const record = records[row] || {};
  const photoUrl = photoFor(row);

  useEffect(() => { if (sel && index < 0) setSel(null); }, [sel, index]);

  const patch = useCallback((id, changes, commit = true) => {
    set({ ...tpl, elements: tpl.elements.map((e) => (e.id === id ? { ...e, ...changes } : e)) }, commit);
  }, [tpl, set]);

  const add = (kind, extra = {}) => {
    const e = newElement(kind, extra);
    if (kind === 'photo' && !e.column) {
      e.column = headers.find((h) => /photo|ફોટો|फोटो/i.test(h)) || '';
      Object.assign(e, { x: 470, y: 110, w: 200, h: 220 });
    }
    set({ ...tpl, elements: [...els, e] });
    setSel(e.id);
    setTab('props');
    setMenu(null);
  };

  const addColumn = (col, withLabel) => {
    const items = [];
    const y = 200;
    if (withLabel) items.push(newElement('text', { text: col, x: 40, y, w: 140, h: 24, size: 10.5, color: MUTED, hide_empty: false }));
    const v = newElement('text', { text: `{${col}}`, x: withLabel ? 185 : 40, y, w: 235, h: 24, size: 12, bold: true });
    items.push(v);
    set({ ...tpl, elements: [...els, ...items] });
    setSel(v.id);
    setMenu(null);
  };

  const remove = () => { if (!cur) return; set({ ...tpl, elements: els.filter((e) => e.id !== cur.id) }); setSel(null); };
  const duplicate = () => {
    if (!cur) return;
    const e = { ...structuredClone(cur), id: newId(), x: cur.x + 10, y: cur.y + 10 };
    const next = [...els];
    next.splice(index + 1, 0, e);
    set({ ...tpl, elements: next });
    setSel(e.id);
  };
  const move = (d) => {
    const j = index + d;
    if (!cur || j < 0 || j >= els.length) return;
    const next = [...els];
    [next[index], next[j]] = [next[j], next[index]];
    set({ ...tpl, elements: next });
  };
  const toEdge = (front) => {
    if (!cur) return;
    const rest = els.filter((e) => e.id !== cur.id);
    set({ ...tpl, elements: front ? [...rest, cur] : [cur, ...rest] });
  };

  // ---------- keyboard
  useEffect(() => {
    const onKey = (ev) => {
      if (isTyping(ev.target)) return;
      const mod = ev.ctrlKey || ev.metaKey;
      if (mod && ev.key.toLowerCase() === 'z') { ev.preventDefault(); ev.shiftKey ? redo() : undo(); return; }
      if (mod && ev.key.toLowerCase() === 'y') { ev.preventDefault(); redo(); return; }
      if (!cur) return;
      if (mod && ev.key.toLowerCase() === 'd') { ev.preventDefault(); duplicate(); return; }
      if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); remove(); return; }
      if (ev.key === 'Escape') { setSel(null); return; }
      const step = ev.shiftKey ? 10 : 1;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[ev.key];
      if (d) { ev.preventDefault(); patch(cur.id, { x: cur.x + d[0], y: cur.y + d[1] }); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---------- mouse / touch
  const snapTargets = useMemo(() => {
    const xs = [0, W / 2, W];
    const ys = [0, H / 2, H];
    els.forEach((e) => { if (e.id !== sel && !e.hidden) { xs.push(e.x, e.x + e.w / 2, e.x + e.w); ys.push(e.y, e.y + e.h / 2, e.y + e.h); } });
    return { xs, ys };
  }, [els, sel]);

  const snap = (pos, size, targets, tol) => {
    let best = null;
    for (const [off] of [[0], [size / 2], [size]].map((o) => o)) {
      for (const t of targets) {
        const d = t - (pos + off);
        if (Math.abs(d) <= tol && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, line: t };
      }
    }
    return best;
  };

  const start = (ev, e, mode) => {
    ev.stopPropagation();
    ev.preventDefault();
    setSel(e.id);
    if (e.locked && mode === 'move') return;
    drag.current = { mode, id: e.id, x0: ev.clientX, y0: ev.clientY, orig: { x: e.x, y: e.y, w: e.w, h: e.h }, moved: false,
      ratio: e.w / e.h };
    ev.currentTarget.setPointerCapture?.(ev.pointerId);
  };

  const onMove = (ev) => {
    const d = drag.current;
    if (!d) return;
    const dx = (ev.clientX - d.x0) / k;
    const dy = (ev.clientY - d.y0) / k;
    if (!d.moved && Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    const o = d.orig;
    let { x, y, w, h } = o;
    const tol = 6 / k;
    const lines = [];
    if (d.mode === 'move') {
      x = o.x + dx; y = o.y + dy;
      if (!ev.altKey) {
        const sx = snap(x, w, snapTargets.xs, tol); if (sx) { x += sx.d; lines.push({ v: sx.line }); }
        const sy = snap(y, h, snapTargets.ys, tol); if (sy) { y += sy.d; lines.push({ h: sy.line }); }
      }
    } else {
      const m = d.mode;
      if (m.includes('e')) w = o.w + dx;
      if (m.includes('s')) h = o.h + dy;
      if (m.includes('w')) { w = o.w - dx; x = o.x + dx; }
      if (m.includes('n')) { h = o.h - dy; y = o.y + dy; }
      if (ev.shiftKey && m.length === 2) {
        h = w / d.ratio;
        if (m.includes('n')) y = o.y + o.h - h;
      }
      if (w < 4) { if (m.includes('w')) x -= 4 - w; w = 4; }
      if (h < 1) { if (m.includes('n')) y -= 1 - h; h = 1; }
    }
    const r = (v) => Math.round(v * 2) / 2;
    patch(d.id, { x: r(x), y: r(y), w: r(w), h: r(h) }, !d.moved);
    d.moved = true;
    setGuides(lines);
  };

  const end = () => { drag.current = null; setGuides([]); };

  const onImage = async (ev) => {
    const f = ev.target.files?.[0];
    ev.target.value = '';
    if (!f) return;
    const data = await shrinkImage(f, 1000, /png|svg/i.test(f.type) ? 'image/png' : 'image/jpeg');
    add('image', { path: data, x: 260, y: 120, w: 200, h: 160 });
  };

  const colors = useMemo(() => {
    const s = new Set();
    els.forEach((e) => ['color', 'fill', 'border', 'bg', 'line'].forEach((key) => e[key] && s.add(e[key].toUpperCase())));
    s.add(tpl.background?.toUpperCase());
    return [...s].filter(Boolean).slice(0, 14);
  }, [els, tpl.background]);

  const hs = 9 / k;

  return (
    <div className="editor">
      <div className="toolbar">
        <div className="tool-group">
          <button className="tool" onClick={() => add('text')}><Icon n="type" />Lakhan</button>
          <div className="menu-wrap">
            <button className={`tool ${menu === 'col' ? 'on' : ''}`} onClick={() => setMenu(menu === 'col' ? null : 'col')}>
              <Icon n="table" />Excel column
            </button>
            <AnimatePresence>
              {menu === 'col' && <ColumnMenu headers={headers} record={record} onPick={addColumn} onClose={() => setMenu(null)} />}
            </AnimatePresence>
          </div>
          <button className="tool" onClick={() => add('photo')}><Icon n="user" />Photo</button>
          <button className="tool" onClick={() => add('rect')}><Icon n="square" />Box</button>
          <button className="tool" onClick={() => fileRef.current?.click()}><Icon n="image" />Image</button>
          <button className="tool" onClick={() => add('image', { path: '{@logo}', x: 30, y: 20, w: 60, h: 60 })}><Icon n="badge" />Logo</button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onImage} />
        </div>
        <div className="tool-group">
          <button className="tool icon" title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={undo}><Icon n="undo" /></button>
          <button className="tool icon" title="Redo (Ctrl+Y)" disabled={!canRedo} onClick={redo}><Icon n="redo" /></button>
          <label className="tool" title="Background rang">
            <span className="swatch" style={{ background: tpl.background }} />Background
            <input type="color" value={tpl.background || '#000000'} onChange={(ev) => set({ ...tpl, background: ev.target.value }, false)}
              onBlur={() => set(tpl, true)} />
          </label>
          <select className="tool select" value="" onChange={(ev) => ev.target.value && set(applyTheme(tpl, ev.target.value))}>
            <option value="">Theme badlo…</option>
            {Object.keys(THEMES).map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      <div className="editor-body">
        <div className="stage-col">
          <div className="stage" ref={stageRef} onPointerMove={onMove} onPointerUp={end} onPointerCancel={end}
            onPointerDown={() => setSel(null)}>
            {width > 0 && (
              <Slide tpl={tpl} row={record} settings={settings} number={row + 1} photoUrl={photoUrl} width={width} editing>
                {els.map((e) => (
                  <div key={e.id} className={`hit ${e.locked ? 'locked' : ''}`}
                    style={{ left: e.x, top: e.y, width: e.w, height: Math.max(e.h, 4 / k), display: e.hidden ? 'none' : undefined }}
                    onPointerDown={(ev) => start(ev, e, 'move')}
                    onDoubleClick={() => { setTab('props'); setTimeout(() => document.getElementById('el-text')?.focus(), 30); }} />
                ))}
                {cur && !cur.hidden && (
                  <div className="selbox" style={{ left: cur.x, top: cur.y, width: cur.w, height: cur.h, borderWidth: 1.5 / k }}>
                    {!cur.locked && HANDLES.map((hd) => (
                      <span key={hd} className={`handle h-${hd}`} style={{ width: hs, height: hs, marginLeft: -hs / 2, marginTop: -hs / 2,
                        borderWidth: 1.5 / k }} onPointerDown={(ev) => start(ev, cur, hd)} />
                    ))}
                    <span className="size-tag" style={{ fontSize: 11 / k, top: cur.h + 6 / k, padding: `${2 / k}px ${6 / k}px`,
                      borderRadius: 4 / k }}>{Math.round(cur.w)} × {Math.round(cur.h)}</span>
                  </div>
                )}
                {guides.map((g, i) => (
                  <div key={i} className="guide" style={g.v !== undefined ? { left: g.v, top: 0, width: 1 / k, height: H }
                    : { top: g.h, left: 0, height: 1 / k, width: W }} />
                ))}
              </Slide>
            )}
          </div>
          <div className="preview-bar">
            <button className="tool icon" disabled={row <= 0} onClick={() => setRow(row - 1)}><Icon n="left" /></button>
            <select value={row} onChange={(ev) => setRow(Number(ev.target.value))}>
              {records.map((r, i) => <option key={i} value={i}>{i + 1}. {r[nameCol] || '(naam nathi)'}</option>)}
            </select>
            <button className="tool icon" disabled={row >= records.length - 1} onClick={() => setRow(row + 1)}><Icon n="right" /></button>
            <span className="hint">Kheñcho = khasedo · Khuna = moti/nani · Shift = ratio · Alt = snap bandh · Arrow = 1 · Del = kadho</span>
          </div>
        </div>

        <aside className="panel">
          <div className="tabs">
            <button className={tab === 'props' ? 'on' : ''} onClick={() => setTab('props')}>Vigat</button>
            <button className={tab === 'layers' ? 'on' : ''} onClick={() => setTab('layers')}>Badhi vastuo ({els.length})</button>
          </div>
          <AnimatePresence mode="wait">
            {tab === 'props' ? (
              <motion.div key={cur?.id || 'none'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }} className="panel-body">
                {cur ? (
                  <Props e={cur} patch={(c, commit) => patch(cur.id, c, commit)} headers={headers} colors={colors}
                    onDelete={remove} onDuplicate={duplicate} onFront={() => toEdge(true)} onBack={() => toEdge(false)} />
                ) : (
                  <div className="empty-props">
                    <Icon n="cursor" size={28} />
                    <p>Slide par koi vastu par click karo, athva upar thi navi umero.</p>
                    <p className="muted">Double-click = lakhan badlo</p>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div key="layers" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }} className="panel-body layers">
                <p className="muted small">Upar = aagal. Lock kareli vastu slide par khasedati nathi.</p>
                {[...els].reverse().map((e) => {
                  const i = els.indexOf(e);
                  return (
                    <div key={e.id} className={`layer ${e.id === sel ? 'on' : ''} ${e.hidden ? 'off' : ''}`} onClick={() => setSel(e.id)}>
                      <Icon n={{ text: 'type', rect: 'square', photo: 'user', image: 'image' }[e.type]} />
                      <span className="layer-name"><b>{KIND[e.type]}</b> {describe(e)}</span>
                      <button title="Upar" disabled={i === els.length - 1} onClick={(ev) => { ev.stopPropagation(); patchOrder(i, 1); }}><Icon n="up" /></button>
                      <button title="Niche" disabled={i === 0} onClick={(ev) => { ev.stopPropagation(); patchOrder(i, -1); }}><Icon n="down" /></button>
                      <button title={e.locked ? 'Unlock' : 'Lock'} onClick={(ev) => { ev.stopPropagation(); patch(e.id, { locked: !e.locked }); }}>
                        <Icon n={e.locked ? 'lock' : 'unlock'} /></button>
                      <button title={e.hidden ? 'Dekhado' : 'Chhupavo'} onClick={(ev) => { ev.stopPropagation(); patch(e.id, { hidden: !e.hidden }); }}>
                        <Icon n={e.hidden ? 'eyeoff' : 'eye'} /></button>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </aside>
      </div>
    </div>
  );

  function patchOrder(i, d) {
    const j = i + d;
    if (j < 0 || j >= els.length) return;
    const next = [...els];
    [next[i], next[j]] = [next[j], next[i]];
    set({ ...tpl, elements: next });
  }
}

function ColumnMenu({ headers, record, onPick, onClose }) {
  const [label, setLabel] = useState(true);
  useEffect(() => {
    const close = (ev) => { if (!ev.target.closest?.('.menu-wrap')) onClose(); };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [onClose]);
  return (
    <motion.div className="popover" initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.14 }}>
      <label className="check"><input type="checkbox" checked={label} onChange={(e) => setLabel(e.target.checked)} />
        Dabi baju label pan (jem ke "Age  24")</label>
      <div className="col-list">
        {headers.map((h) => (
          <button key={h} onClick={() => onPick(h, label)}>
            <b>{h}</b><span>{record[h] || '—'}</span>
          </button>
        ))}
      </div>
    </motion.div>
  );
}

function Num({ label, value, onChange, step = 1, min, max }) {
  return (
    <label className="num">
      <span>{label}</span>
      <input type="number" value={value} step={step} min={min} max={max}
        onChange={(e) => e.target.value !== '' && onChange(Number(e.target.value))} />
    </label>
  );
}

function Color({ label, value, onChange, colors, allowNone }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="color-row">
        <label className="color-pick" style={{ background: value || 'transparent' }}>
          {!value && <Icon n="none" />}
          <input type="color" value={value || '#ffffff'} onChange={(e) => onChange(e.target.value, false)}
            onBlur={(e) => onChange(e.target.value, true)} />
        </label>
        {colors.map((c) => (
          <button key={c} className={`dot ${value?.toUpperCase() === c ? 'on' : ''}`} style={{ background: c }} onClick={() => onChange(c)} />
        ))}
        {allowNone && <button className="dot none" title="Kai nahi" onClick={() => onChange('')}><Icon n="none" /></button>}
      </div>
    </div>
  );
}

function Seg({ label, value, options, onChange }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="seg">
        {options.map(([v, icon, title]) => (
          <button key={v} title={title} className={value === v ? 'on' : ''} onClick={() => onChange(v)}><Icon n={icon} /></button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, value, onChange }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
      <span className="track"><span /></span>{label}
    </label>
  );
}

function Props({ e, patch, headers, colors, onDelete, onDuplicate, onFront, onBack }) {
  const ta = useRef(null);
  const typing = useRef(false);
  const insert = (token) => {
    const el = ta.current;
    const t = e.text || '';
    const at = el ? el.selectionStart : t.length;
    const end = el ? el.selectionEnd : t.length;
    patch({ text: t.slice(0, at) + token + t.slice(end) });
    setTimeout(() => { el?.focus(); el?.setSelectionRange(at + token.length, at + token.length); }, 0);
  };
  return (
    <div className="props">
      <div className="props-head">
        <h4>{KIND[e.type]}</h4>
        <div className="mini-actions">
          <button title="Copy (Ctrl+D)" onClick={onDuplicate}><Icon n="copy" /></button>
          <button title="Sauthi aagal" onClick={onFront}><Icon n="front" /></button>
          <button title="Sauthi paachhal" onClick={onBack}><Icon n="back" /></button>
          <button title="Delete" className="danger" onClick={onDelete}><Icon n="trash" /></button>
        </div>
      </div>
      <div className="geo">
        <Num label="X" value={e.x} onChange={(v) => patch({ x: v })} />
        <Num label="Y" value={e.y} onChange={(v) => patch({ y: v })} />
        <Num label="Pahodai" value={e.w} min={1} onChange={(v) => patch({ w: Math.max(1, v) })} />
        <Num label="Unchai" value={e.h} min={1} onChange={(v) => patch({ h: Math.max(1, v) })} />
      </div>
      <div className="quick-align">
        <button onClick={() => patch({ x: (W - e.w) / 2 })}>↔ Slide ma vachche</button>
        <button onClick={() => patch({ y: (H - e.h) / 2 })}>↕ Vachche</button>
      </div>

      {e.type === 'text' && (
        <>
          <div className="field">
            <span className="field-label">Lakhan</span>
            <textarea id="el-text" ref={ta} rows={2} value={e.text}
              onChange={(ev) => { patch({ text: ev.target.value }, !typing.current); typing.current = true; }}
              onBlur={() => { typing.current = false; }} />
          </div>
          <div className="field">
            <span className="field-label">Click kari ne umero</span>
            <div className="chips">
              {headers.map((h) => <button key={h} onClick={() => insert(`{${h}}`)}>{h}</button>)}
              {SETTING_KEYS.map((s) => <button key={s} className="alt" onClick={() => insert(`{${s}}`)}>{SETTING_LABEL[s]}</button>)}
            </div>
          </div>
          <div className="field">
            <span className="field-label">Font size: {e.size}</span>
            <div className="range-row">
              <input type="range" min={6} max={80} step={0.5} value={e.size} onChange={(ev) => patch({ size: Number(ev.target.value) }, false)}
                onPointerUp={(ev) => patch({ size: Number(ev.target.value) })} />
              <input type="number" value={e.size} step={0.5} onChange={(ev) => ev.target.value && patch({ size: Number(ev.target.value) })} />
            </div>
          </div>
          <Color label="Rang" value={e.color} colors={colors} onChange={(c, commit) => patch({ color: c }, commit)} />
          <Seg label="Aadu" value={e.align || 'left'} onChange={(v) => patch({ align: v })}
            options={[['left', 'alignL', 'Dabi'], ['center', 'alignC', 'Vachche'], ['right', 'alignR', 'Jamni']]} />
          <Seg label="Ubhu" value={e.valign || 'top'} onChange={(v) => patch({ valign: v })}
            options={[['top', 'vTop', 'Upar'], ['middle', 'vMid', 'Vachche'], ['bottom', 'vBot', 'Niche']]} />
          <Toggle label="Bold" value={e.bold} onChange={(v) => patch({ bold: v })} />
          <Toggle label="CAPITAL akshar" value={e.upper} onChange={(v) => patch({ upper: v })} />
          <Toggle label="Lambu hoy to font jate nano" value={e.fit !== false} onChange={(v) => patch({ fit: v })} />
          <Toggle label="Excel ma khali hoy to chhupavo" value={e.hide_empty !== false} onChange={(v) => patch({ hide_empty: v })} />
        </>
      )}
      {e.type === 'rect' && (
        <>
          <Color label="Andar no rang" value={e.fill} colors={colors} allowNone onChange={(c, commit) => patch({ fill: c }, commit)} />
          <Color label="Border rang" value={e.line} colors={colors} allowNone onChange={(c, commit) => patch({ line: c, line_w: e.line_w || 2 }, commit)} />
          <div className="geo two">
            <Num label="Border jadai" value={e.line_w || 0} min={0} onChange={(v) => patch({ line_w: Math.max(0, v) })} />
            <Num label="Gol khuna" value={e.radius || 0} min={0} onChange={(v) => patch({ radius: Math.max(0, v) })} />
          </div>
        </>
      )}
      {e.type === 'photo' && (
        <>
          <div className="field">
            <span className="field-label">Photo kaya column mathi?</span>
            <select value={e.column || ''} onChange={(ev) => patch({ column: ev.target.value })}>
              <option value="">(fakt player na naam thi shodho)</option>
              {headers.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
          </div>
          <Toggle label="Gol photo" value={e.round} onChange={(v) => patch({ round: v })} />
          <Color label="Border rang" value={e.border} colors={colors} onChange={(c, commit) => patch({ border: c }, commit)} />
          <div className="geo two">
            <Num label="Border jadai" value={e.border_w || 0} min={0} onChange={(v) => patch({ border_w: Math.max(0, v) })} />
          </div>
          <Color label="Pachhal rang" value={e.bg} colors={colors} allowNone onChange={(c, commit) => patch({ bg: c }, commit)} />
          <div className="field">
            <span className="field-label">Photo na hoy to lakhan</span>
            <input value={e.missing || ''} onChange={(ev) => patch({ missing: ev.target.value }, false)} onBlur={() => patch({}, true)} />
          </div>
        </>
      )}
      {e.type === 'image' && (
        <>
          <Toggle label="Tournament logo vapro (main settings mathi)" value={e.path === '{@logo}'}
            onChange={(v) => patch({ path: v ? '{@logo}' : '' })} />
          {e.path !== '{@logo}' && (
            <label className="btn ghost small">
              <Icon n="upload" /> Navi image pasand karo
              <input type="file" accept="image/*" hidden onChange={async (ev) => {
                const f = ev.target.files?.[0];
                if (f) patch({ path: await shrinkImage(f, 1000, /png/i.test(f.type) ? 'image/png' : 'image/jpeg') });
              }} />
            </label>
          )}
        </>
      )}
      <Toggle label="Lock (slide par khasedai nahi)" value={e.locked} onChange={(v) => patch({ locked: v })} />
    </div>
  );
}
