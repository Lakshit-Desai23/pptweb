# Auction PPT Studio

Turn an Excel sheet of cricket auction players into a PowerPoint deck, one slide per player with their photo,
in a design you control. Works in the browser on a phone or a computer.

## Using it

1. **Excel** – drop any .xlsx / .xls / .csv (a Google Form response sheet works as is). The header row and the
   columns are detected automatically. Fill in the tournament name, season, organizer, base price and logo.
2. **Photos** – if the Excel has Google Drive photo links, the photos load **automatically** (see below).
   You can also drop a ZIP of photos, a whole folder, or click any player card to set a photo by hand.
3. **Design** – a slide editor: drag to move, drag the handles to resize (Shift keeps the ratio), snapping guides,
   add Text / Excel column / Photo / Box / Image / Logo, copy, delete, lock, hide, layers, undo/redo,
   themes and background colour. `{Column name}` inserts an Excel value; `{@tournament}`, `{@season}`,
   `{@organizer}`, `{@price}`, `{@number}`, `{@initials}` insert tournament details. Designs save automatically.
4. **PPT** – build a deck for every player or only the ones you pick, and optionally a ZIP with one deck per player.

Your Excel and photos are processed in the browser and are not stored on any server.

## Google Drive photos

On the Vercel site, photo links in the Excel are fetched through this project's own function
`api/drive.js` (`/api/drive?id=<file id>`). Google only hands out files that are shared as
**“Anyone with the link”** — share the form’s photo folder that way (Share → General access →
Anyone with the link → Viewer). Files that are still private are listed with a **Retry** button;
fix their sharing and press it.

The copy that runs on claude.ai, or `dist/index.html` opened from disk, cannot reach Google Drive.
There, download the Drive folder as a ZIP and drop it on the Photos step.

## Deploying to Vercel

The project is a Vite + React static site plus one serverless function. `vercel.json` already sets it up.

- **From GitHub:** push this folder to your repository; Vercel builds it on every push
  (Build command `npm run build`, Output directory `dist`, Framework “Vite”).
- **From your computer:** `npm i -g vercel`, then run `vercel` (first time) and `vercel --prod` in this folder.

The function needs no environment variables or keys.

## Developing

```
npm install
npm run dev        # http://localhost:5173 (the Drive function only runs on Vercel or with `vercel dev`)
npm run build      # dist/index.html – the whole site in one file
```

| File | What it does |
| --- | --- |
| `api/drive.js` | Vercel function that fetches a public Google Drive photo |
| `src/App.jsx` | The four steps, saved designs and settings, photo matching, Drive loading |
| `src/components/StepExcel.jsx` | Excel upload, hero animation, tournament settings |
| `src/components/StepPhotos.jsx` | Drive status, ZIP/folder upload, per-player photos |
| `src/components/StepDesign.jsx`, `Editor.jsx` | Design list and slide editor |
| `src/components/StepGenerate.jsx` | Building the PPT / ZIP and downloading |
| `src/components/Slide.jsx` | Slide preview (matches the PPT) |
| `src/lib/template.js` | Design format, auto design, themes |
| `src/lib/drive.js` | Loading Drive photos a few at a time |
| `src/lib/excel.js`, `photos.js`, `ppt.js`, `store.js` | Excel, photos, PowerPoint, saving and downloads |
