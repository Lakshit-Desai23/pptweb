// Small icons (inline SVG, 24x24 stroke)
const P = {
  type: 'M4 7V5h16v2M9 19h6M12 5v14',
  table: 'M3 5h18v14H3zM3 10h18M9 10v9',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1.5-4 4.5-6 8-6s6.5 2 8 6',
  square: 'M4 5h16v14H4z',
  image: 'M3 5h18v14H3zM8 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM21 16l-5-5-9 8',
  badge: 'M12 3l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  left: 'M15 18l-6-6 6-6', right: 'M9 18l6-6-6-6', up: 'M18 15l-6-6-6 6', down: 'M6 9l6 6 6-6',
  cursor: 'M5 3l14 7-6 2-2 6z',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', unlock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 7.5-2',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeoff: 'M3 3l18 18M10.6 10.6a3 3 0 0 0 4.2 4.2M9.9 5.2A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.1 3.9M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7a9.7 9.7 0 0 0 5.4-1.6',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1', front: 'M8 8h12v12H8zM4 4h8v2M4 4v8h2', back: 'M4 4h12v12H4zM20 8v12H8',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  none: 'M5 19L19 5', upload: 'M12 16V4M7 9l5-5 5 5M4 20h16', download: 'M12 4v12M7 11l5 5 5-5M4 20h16',
  alignL: 'M4 6h16M4 10h10M4 14h16M4 18h10', alignC: 'M4 6h16M7 10h10M4 14h16M7 18h10', alignR: 'M4 6h16M10 10h10M4 14h16M10 18h10',
  vTop: 'M5 4h14M12 8v12M8 12l4-4 4 4', vMid: 'M5 12h14M12 3v5M12 16v5', vBot: 'M5 20h14M12 4v12M8 12l4 4 4-4',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4', check: 'M5 12l5 5L20 7', x: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
  folder: 'M3 6h6l2 2h10v11H3z', zip: 'M6 3h12v18H6zM12 3v2M12 7v2M12 11v2M11 15h2v3h-2z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  slides: 'M3 4h18v12H3zM8 20h8M12 16v4', save: 'M5 3h11l3 3v15H5zM8 3v5h7V3M8 21v-7h8v7',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4', gavel: 'M14 4l6 6M11 7l6 6M8 10l5-5 6 6-5 5zM10 12l-7 7',
  cloud: 'M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z', device: 'M5 4h14v12H5zM2 20h20',
};

export default function Icon({ n, size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[n] || ''} />
    </svg>
  );
}
