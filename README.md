# Auction PPT Studio (website)

Excel + photos → auction PowerPoint, browser ma j. Laptop ni jarur nathi: phone ke koi pan computer.

- **Online link:** claude.ai par "Auction PPT Studio" artifact (designs tamara account ma save thay).
- **Offline:** `dist/index.html` double-click kari ne browser ma kholo (designs e browser ma save thay).

## Steps
1. **Excel** – koi pan .xlsx/.xls/.csv. Header row ane column jate olkhay. Tournament naam, season, base price, logo.
2. **Photos** – Google Drive photo folder ni ZIP, ghana photo, ke aakho folder. Player na naam thi jate match;
   card par click kari ne jate pan muki shako. Excel no Drive link card par thi kholi shakay.
3. **Design** – slide editor: vastu kheñchi ne khasedo, 8 khuna thi moti/nani (Shift = ratio), snap guides,
   + Lakhan / Excel column / Photo / Box / Image / Logo, Delete, Copy, Lock, Chhupavo, layers, Undo/Redo,
   theme badlo, background rang. `{Column}` = Excel value, `{@tournament}` vagere = settings. Autosave.
4. **PPT** – badha ke pasand karela players, ek PPT ane chahiye to darek ni alag PPT (ZIP).

## Code
React 18 + Vite, `xlsx` (Excel), `pptxgenjs` (PowerPoint), `jszip`, `framer-motion` (animation).

```
npm install
npm run dev      # local server
npm run build    # dist/index.html - ek j file ma aakhi website
```

| File | Kaam |
| --- | --- |
| `src/App.jsx` | 4 step, saved designs/settings, photo matching |
| `src/components/StepExcel.jsx` | Excel upload, hero animation, tournament settings |
| `src/components/StepPhotos.jsx` | photo zip/folder upload, match, jate photo |
| `src/components/StepDesign.jsx`, `Editor.jsx` | design list ane slide editor |
| `src/components/StepGenerate.jsx` | PPT/ZIP banavvu ane download |
| `src/components/Slide.jsx` | slide preview (PPT jevu j) |
| `src/lib/template.js` | design format, auto design, themes (Python `slide_template.py` jevu) |
| `src/lib/excel.js`, `photos.js`, `ppt.js`, `store.js` | Excel, photo, PowerPoint, save/download |

Design format `local-ppt/templates/*.json` jevu j chhe (`{name, background, elements:[...]}`).
