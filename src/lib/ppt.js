// Design -> PowerPoint (matches the preview)
import PptxGenJS from 'pptxgenjs';
import { fitSize, imageSrc, textValue, visible } from './template.js';
import { cropPhoto } from './photos.js';

const IN = (v) => v / 54; // 720 units = 13.333 inch
const hex = (c) => String(c || '#000000').replace('#', '').slice(0, 6).toUpperCase();
const INDIC = /[\u0900-\u0DFF]/;

export async function makeDeck(items, tpl, settings, onStep) {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.title = settings.tournament || 'Auction';
  for (let n = 0; n < items.length; n++) {
    const { row, number, photoUrl } = items[n];
    onStep?.(n, items.length);
    const slide = pptx.addSlide();
    slide.background = { color: hex(tpl.background) };
    for (const e of tpl.elements) {
      if (!visible(e, row, settings, number)) continue;
      const box = { x: IN(e.x), y: IN(e.y), w: IN(e.w), h: IN(e.h) };
      if (e.type === 'rect') {
        slide.addShape(e.radius ? pptx.ShapeType.roundRect : pptx.ShapeType.rect, {
          ...box,
          fill: e.fill ? { color: hex(e.fill) } : { color: 'FFFFFF', transparency: 100 },
          line: e.line && e.line_w ? { color: hex(e.line), width: e.line_w * 4 / 3 } : { type: 'none' },
          ...(e.radius ? { rectRadius: Math.min(0.5, e.radius / Math.min(e.w, e.h)) } : {}),
        });
      } else if (e.type === 'text') {
        const value = textValue(e, row, settings, number);
        const size = e.fit !== false ? fitSize(value, e.w, e.h, e.size) : e.size;
        slide.addText(value, {
          ...box, fontSize: size * 4 / 3, bold: !!e.bold, color: hex(e.color),
          align: e.align || 'left', valign: e.valign || 'top', margin: 3, wrap: true,
          fontFace: INDIC.test(value) ? 'Nirmala UI' : 'Arial', paraSpaceBefore: 0, paraSpaceAfter: 0,
        });
      } else if (e.type === 'image') {
        slide.addImage({ data: imageSrc(e, settings), ...box, sizing: { type: 'contain', w: box.w, h: box.h } });
      } else if (e.type === 'photo') {
        const b = Number(e.border_w) || 0;
        const shape = e.round ? pptx.ShapeType.ellipse : pptx.ShapeType.rect;
        if (b) slide.addShape(shape, { x: IN(e.x - b), y: IN(e.y - b), w: IN(e.w + 2 * b), h: IN(e.h + 2 * b),
          fill: { color: hex(e.border) }, line: { type: 'none' } });
        if (e.bg) slide.addShape(shape, { ...box, fill: { color: hex(e.bg) }, line: { type: 'none' } });
        let data = null;
        if (photoUrl) { try { data = await cropPhoto(photoUrl, e.w, e.h, 1000); } catch { data = null; } }
        if (data) slide.addImage({ data, ...box, rounding: !!e.round });
        else if (e.missing) slide.addText(e.missing, { ...box, fontSize: 13 * 4 / 3, bold: true, color: 'B9C8E0',
          align: 'center', valign: 'middle', fontFace: 'Arial' });
      }
    }
  }
  onStep?.(items.length, items.length);
  return pptx.write({ outputType: 'blob' });
}
