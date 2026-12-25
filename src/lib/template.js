// Slide design: 720 x 405 units. {Column} = Excel value, {@...} = settings.
export const W = 720;
export const H = 405;
export const PH = /\{([^{}]+)\}/g;
export const SETTING_KEYS = ['@tournament', '@season', '@organizer', '@price', '@number', '@initials'];
export const WHITE = '#F4F7FC';
export const MUTED = '#B9C8E0';

export const THEMES = {
  'Dark Blue and Gold': ['#0D1830', '#162746', '#1E3254', '#F6C966'],
  'Premier Cricket': ['#171523', '#292039', '#3D2D49', '#F28D65'],
  'Modern Sports': ['#132421', '#1D3832', '#26433F', '#91E6C4'],
  'Black and Neon': ['#13171C', '#222B33', '#253339', '#CEFE77'],
  'Royal Cricket League': ['#21142F', '#36204A', '#492D63', '#E3AFEB'],
  'Minimal Professional': ['#182331', '#293649', '#374357', '#AFCCF6'],
  'Red Ball': ['#1A0C0E', '#2B1417', '#3A1C20', '#FF5A4E'],
  'Light Clean': ['#F5F3EE', '#E7E2D6', '#DCD5C5', '#B8322B'],
};

let uid = 0;
export const newId = () => `e${Date.now().toString(36)}${(uid++).toString(36)}`;

const TEXT = { type: 'text', x: 40, y: 40, w: 240, h: 30, text: 'New text', size: 14, color: WHITE, bold: false,
  align: 'left', valign: 'top', upper: false, fit: true, hide_empty: true };
const DEFAULTS = {
  text: TEXT,
  rect: { type: 'rect', x: 40, y: 40, w: 160, h: 60, fill: '#162746', line: '', line_w: 0, radius: 0 },
  photo: { type: 'photo', x: 444, y: 96, w: 246, h: 268, column: '', border: '#F6C966', border_w: 3,
    bg: '#1E3254', missing: 'PHOTO UNAVAILABLE', round: false },
  image: { type: 'image', x: 27, y: 18, w: 42, h: 42, path: '{@logo}' },
};

export function newElement(kind, extra = {}) {
  return { ...structuredClone(DEFAULTS[kind]), id: newId(), ...extra };
}

export function rupees(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return String(value ?? '');
  return '₹ ' + Number(digits).toLocaleString('en-IN');
}

export function settingValue(key, s, number) {
  const k = key.slice(1);
  if (k === 'number') return String(number);
  if (k === 'price') return String(s.price ?? '').trim() ? rupees(s.price) : '';
  if (k === 'initials') return (s.tournament || '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'CA';
  return String(s[k] ?? '');
}

export function fill(text, row, s, number) {
  return String(text || '').replace(PH, (_, k) => (k.startsWith('@') ? settingValue(k, s, number) : String(row?.[k] ?? '')));
}

export function keysIn(text) {
  return [...String(text || '').matchAll(PH)].map((m) => m[1]);
}

export function visible(e, row, s, number) {
  if (e.hidden) return false;
  if (e.type === 'text' && e.hide_empty !== false) {
    const keys = keysIn(e.text);
    if (keys.length && !keys.some((k) => fill(`{${k}}`, row, s, number).trim())) return false;
  }
  if (e.type === 'image') return !!imageSrc(e, s);
  return true;
}

export function imageSrc(e, s) {
  const p = e.path || '';
  if (p === '{@logo}') return s.logo || '';
  return p.startsWith('data:') ? p : '';
}

export function fitSize(text, w, h, size) {
  let s = Number(size) || 12;
  while (s > 6) {
    const per = Math.max(1, Math.floor(w / (0.55 * s)));
    const lines = String(text || ' ').split('\n').reduce((n, par) => n + Math.max(1, Math.ceil([...par].length / per)), 0);
    if (lines * s * 1.2 <= h + 2) return s;
    s -= 0.5;
  }
  return s;
}

export function textValue(e, row, s, number) {
  const v = fill(e.text, row, s, number);
  return e.upper ? v.toUpperCase() : v;
}

export function columnsUsed(tpl) {
  const cols = new Set();
  for (const e of tpl.elements) {
    if (e.type === 'text') keysIn(e.text).filter((k) => !k.startsWith('@')).forEach((k) => cols.add(k));
    if (e.type === 'photo' && e.column) cols.add(e.column);
  }
  return cols;
}

export const photoColumn = (tpl) => tpl.elements.find((e) => e.type === 'photo' && e.column)?.column || '';

export function autoTemplate(pick, theme = 'Dark Blue and Gold') {
  const [navy, panel, photoBg, gold] = THEMES[theme] || THEMES['Dark Blue and Gold'];
  const T = (text, x, y, w, h, size, color, k = {}) => newElement('text', { text, x, y, w, h, size, color, ...k });
  const R = (x, y, w, h, fillc) => newElement('rect', { x, y, w, h, fill: fillc });
  const el = [
    R(0, 0, 720, 77, panel),
    R(27, 18, 42, 42, gold),
    T('{@initials}', 27, 18, 42, 42, 15, navy, { bold: true, align: 'center', valign: 'middle' }),
    newElement('image', { path: '{@logo}' }),
    T('{@tournament}', 80, 15, 430, 36, 23, WHITE, { bold: true }),
    T('{@season}', 80, 47, 430, 24, 12, MUTED),
    T('PLAYER AUCTION', 525, 27, 165, 28, 13, gold, { bold: true }),
    R(27, 76, 666, 2, gold),
  ];
  if (pick.id) el.push(T(`#{${pick.id}}`, 23, 91, 94, 25, 13, gold, { bold: true }));
  if (pick.category) el.push(T(`{${pick.category}}`, pick.id ? 119 : 23, 91, 300, 25, 13, MUTED, { bold: true, upper: true }));
  if (pick.name) el.push(T(`{${pick.name}}`, 23, 116, 399, 81, 33, WHITE, { bold: true, valign: 'middle' }));
  const details = (pick.details || []).slice(0, 6);
  const step = details.length > 5 ? 22 : 25;
  details.forEach((col, i) => {
    const y = 204 + i * step;
    el.push(T(col, 23, y, 150, step, 10.5, MUTED, { hide_empty: false }));
    el.push(T(`{${col}}`, 175, y, 245, step, 12, WHITE, { bold: true }));
  });
  el.push(
    R(27, 337, 389, 30, panel),
    T('BASE PRICE', 31, 341, 120, 23, 11, gold, { bold: true }),
    T('{@price}', 175, 339, 241, 24, 14, WHITE, { bold: true }),
    newElement('photo', { column: pick.photo || '', bg: photoBg, border: gold }),
    R(27, 378, 666, 1, photoBg),
    T('{@organizer}', 23, 379, 467, 23, 10, MUTED),
    T('{@number}', 638, 379, 55, 23, 10, gold, { bold: true, align: 'center' }),
  );
  return { name: 'Auto design', background: navy, elements: el };
}

// Change theme: swap each colour of the old palette for the same slot in the new one
export function applyTheme(tpl, theme) {
  const target = THEMES[theme];
  if (!target) return tpl;
  const map = (c) => {
    if (!c) return c;
    const up = c.toUpperCase();
    for (const pal of Object.values(THEMES)) {
      const i = pal.indexOf(up);
      if (i >= 0) return target[i];
    }
    if (theme === 'Light Clean' && (up === WHITE)) return '#1B1A17';
    if (theme === 'Light Clean' && (up === MUTED)) return '#6B6557';
    if (theme !== 'Light Clean' && up === '#1B1A17') return WHITE;
    if (theme !== 'Light Clean' && up === '#6B6557') return MUTED;
    return c;
  };
  return {
    ...tpl,
    background: map(tpl.background),
    elements: tpl.elements.map((e) => ({ ...e,
      ...(e.color && { color: map(e.color) }), ...(e.fill && { fill: map(e.fill) }),
      ...(e.line && { line: map(e.line) }), ...(e.border && { border: map(e.border) }), ...(e.bg && { bg: map(e.bg) }) })),
  };
}

export function withIds(tpl) {
  return { ...tpl, elements: tpl.elements.map((e) => (e.id ? e : { ...e, id: newId() })) };
}
