// Vercel serverless function: GET /api/drive?id=<Google Drive file id>
// Fetches a photo that is shared as "Anyone with the link" and returns it from this site's own address,
// so the browser can crop it and put it into the PowerPoint. Private files are refused by Google.
const ID = /^[\w-]{20,200}$/;
const MAX_BYTES = 4_000_000; // Vercel responses must stay under 4.5 MB

export default async function handler(req, res) {
  const { id, ping } = req.query || {};
  if (ping) return res.status(200).json({ ok: true });
  if (typeof id !== 'string' || !ID.test(id)) return res.status(400).json({ error: 'Not a valid Google Drive file id.' });

  const sources = [
    `https://drive.google.com/thumbnail?id=${id}&sz=w1600`, // also turns HEIC phone photos into JPEG
    `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`,
  ];
  for (const url of sources) {
    try {
      const r = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (AuctionPPTStudio)' } });
      const type = (r.headers.get('content-type') || '').split(';')[0];
      if (!r.ok || !type.startsWith('image/')) continue; // a private file answers with a sign-in page
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > MAX_BYTES) continue;
      res.setHeader('Content-Type', type);
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800, immutable');
      return res.status(200).send(buf);
    } catch {
      // try the next source
    }
  }
  return res.status(404).json({ error: 'Photo not reachable. Check the file is shared as "Anyone with the link".' });
}
