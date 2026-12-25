import { memo, useEffect, useState } from 'react';
import { H, W, fill, fitSize, imageSrc, textValue, visible } from '../lib/template.js';

const FONT = 'Arial, "Noto Sans Gujarati", "Noto Sans Devanagari", "Nirmala UI", sans-serif';
const JUST = { top: 'flex-start', middle: 'center', bottom: 'flex-end' };

function El({ e, row, settings, number, photoUrl, editing }) {
  const show = visible(e, row, settings, number);
  const base = { position: 'absolute', left: e.x, top: e.y, width: e.w, height: e.h };
  if (!show) {
    if (!editing || e.hidden) return null;
    return (
      <div style={{ ...base, outline: '1px dashed rgba(255,255,255,.35)', color: 'rgba(255,255,255,.35)', fontSize: 9,
        fontFamily: FONT, padding: 2, overflow: 'hidden' }}>
        {e.type === 'image' ? 'logo' : fill(e.text, {}, {}, number) || e.text}
      </div>
    );
  }
  if (e.type === 'rect') {
    return <div style={{ ...base, background: e.fill || 'transparent', borderRadius: e.radius || 0,
      boxShadow: e.line && e.line_w ? `inset 0 0 0 ${e.line_w}px ${e.line}` : 'none' }} />;
  }
  if (e.type === 'text') {
    const value = textValue(e, row, settings, number);
    const size = e.fit !== false ? fitSize(value, e.w, e.h, e.size) : e.size;
    return (
      <div style={{ ...base, display: 'flex', flexDirection: 'column', justifyContent: JUST[e.valign] || 'flex-start',
        padding: '2.25px', color: e.color, fontSize: size, lineHeight: 1.2, fontWeight: e.bold ? 700 : 400,
        textAlign: e.align || 'left', fontFamily: FONT, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', overflow: 'hidden' }}>
        <span>{value}</span>
      </div>
    );
  }
  if (e.type === 'image') {
    return <img alt="" src={imageSrc(e, settings)} draggable={false}
      style={{ ...base, objectFit: 'contain', pointerEvents: 'none' }} />;
  }
  if (e.type === 'photo') {
    const b = Number(e.border_w) || 0;
    const r = e.round ? '50%' : 0;
    return (
      <>
        {b > 0 && <div style={{ position: 'absolute', left: e.x - b, top: e.y - b, width: e.w + 2 * b, height: e.h + 2 * b,
          background: e.border, borderRadius: r }} />}
        <div style={{ ...base, background: e.bg || 'transparent', borderRadius: r, overflow: 'hidden', display: 'flex',
          alignItems: 'center', justifyContent: 'center' }}>
          {photoUrl ? (
            <img alt="" src={photoUrl} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover',
              objectPosition: '50% 25%', pointerEvents: 'none' }} />
          ) : (
            <span style={{ color: '#B9C8E0', fontWeight: 700, fontSize: 13, fontFamily: FONT, textAlign: 'center',
              padding: 8 }}>{editing ? (e.column ? `PHOTO\n${e.column}` : 'PHOTO') : e.missing}</span>
          )}
        </div>
      </>
    );
  }
  return null;
}

function Slide({ tpl, row = {}, settings = {}, number = 1, photoUrl, width = 720, editing = false, children, className }) {
  const k = width / W;
  return (
    <div className={className} style={{ width, height: H * k, position: 'relative', overflow: 'hidden',
      background: tpl.background, borderRadius: 'inherit' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `scale(${k})`,
        transformOrigin: '0 0' }}>
        {tpl.elements.map((e) => (
          <El key={e.id} e={e} row={row} settings={settings} number={number} photoUrl={photoUrl} editing={editing} />
        ))}
        {children}
      </div>
    </div>
  );
}

export default memo(Slide);

// Measure an element's width
export function useWidth(ref) {
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([en]) => setW(Math.floor(en.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}
