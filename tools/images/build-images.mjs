// Makes web-sized copies of everything in /originals.
//
//   cd tools/images && npm run build        (first time: npm install)
//
// For every image in /originals it writes, into /images (same folders, tidy names):
//   name-800.webp  name-1400.webp  name-2000.webp   (long side, never upscaled)
//   name-800.jpg   name-1400.jpg   name-2000.jpg    (fallback; .png if the image is transparent)
// Colours are converted to sRGB, GPS/camera data is dropped, and "© Leen Kharouf" is
// written into each file. Only new or changed originals are processed, so re-running is quick.
//
// To give one image more size or quality, add it to images.config.json, e.g.
//   { "Art/oils/dog.jpeg": { "widths": [800, 1400, 2000, 2400], "quality": 90 } }
// The key is the file's path inside /originals.

import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SRC = path.join(ROOT, 'originals');
const OUT = path.join(ROOT, 'images');
const MANIFEST = path.join(OUT, 'manifest.json');
const CONFIG = path.join(path.dirname(fileURLToPath(import.meta.url)), 'images.config.json');

const DEFAULTS = { widths: [800, 1400, 2000], quality: 85 };
const COPYRIGHT = '© Leen Kharouf';
const VERSION = 3; // bump to force a full rebuild after changing the code below
const EXT = /\.(jpe?g|png|webp|tiff?|heic|heif|avif)$/i;

const readJson = async (f, fallback) => { try { return JSON.parse(await fs.readFile(f, 'utf8')); } catch { return fallback; } };
const rel = p => path.relative(SRC, p).split(path.sep).join('/');
const slug = s => s.toLowerCase().replace(/\.[^.]+$/, '').replace(/[\s_]+/g, '-').replace(/[^a-z0-9.-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'image';

async function walk(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...await walk(p));
    else if (EXT.test(e.name)) out.push(p);
  }
  return out.sort();
}

const xmp = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/"><dc:creator><rdf:Seq><rdf:li>Leen Kharouf</rdf:li></rdf:Seq></dc:creator><dc:rights><rdf:Alt><rdf:li xml:lang="x-default">${COPYRIGHT}</rdf:li></rdf:Alt></dc:rights><xmpRights:Marked>True</xmpRights:Marked></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;

function encoder(img, fmt, q) {
  // .withExif replaces all metadata (so GPS/camera fields are gone) with just these fields.
  img = img.withIccProfile('srgb').withExif({ IFD0: { Copyright: COPYRIGHT, Artist: 'Leen Kharouf' } }).withXmp(xmp);
  if (fmt === 'webp') return img.webp({ quality: q, effort: 6, smartSubsample: true, alphaQuality: 100 });
  if (fmt === 'jpg') return img.jpeg({ quality: q, mozjpeg: true, progressive: true });
  return img.png({ compressionLevel: 9, effort: 8, palette: false });
}

async function main() {
  const config = await readJson(CONFIG, {});
  const old = await readJson(MANIFEST, { images: {} });
  const files = await walk(SRC);
  if (!files.length) { console.log('nothing in /originals'); return; }

  // tidy output names; if two originals in one folder would get the same name, keep their extensions apart
  const base = new Map(), seen = new Map();
  for (const f of files) { const k = path.dirname(rel(f)).toLowerCase() + '/' + slug(path.basename(f)); seen.set(k, (seen.get(k) || 0) + 1); }
  for (const f of files) {
    const r = rel(f), dir = path.dirname(r) === '.' ? '' : path.dirname(r).split('/').map(slug).join('/') + '/';
    const k = path.dirname(r).toLowerCase() + '/' + slug(path.basename(f));
    base.set(r, dir + slug(path.basename(f)) + (seen.get(k) > 1 ? '-' + path.extname(f).slice(1).toLowerCase() : ''));
  }

  const manifest = { note: 'made by tools/images/build-images.mjs — do not edit by hand', images: {} };
  let made = 0, skipped = 0, bytesIn = 0, bytesOut = 0;

  for (const f of files) {
    const r = rel(f);
    const opts = { ...DEFAULTS, ...(config[r] || {}) };
    const buf = await fs.readFile(f);
    bytesIn += buf.length;
    const hash = createHash('sha1').update(buf).update(JSON.stringify([opts, VERSION])).digest('hex').slice(0, 16);
    const prev = old.images[r];
    const outBase = base.get(r);

    if (prev && prev.hash === hash && prev.base === 'images/' + outBase) {
      const all = prev.widths.flatMap(w => [`${prev.base}-${w}.webp`, `${prev.base}-${w}.${prev.fallback}`]);
      const sizes = await Promise.all(all.map(p => fs.stat(path.join(ROOT, p)).then(s => s.size, () => -1)));
      if (sizes.every(s => s >= 0)) { manifest.images[r] = prev; bytesOut += sizes.reduce((a, b) => a + b, 0); skipped++; continue; }
    }

    const src = sharp(buf, { failOn: 'none' }).rotate(); // apply the camera's orientation before the tag is dropped
    const meta = await sharp(buf).metadata();
    const oriented = (meta.orientation || 1) >= 5;
    const W = oriented ? meta.height : meta.width, H = oriented ? meta.width : meta.height;
    const long = Math.max(W, H);
    const opaque = (await sharp(buf).stats()).isOpaque;
    const fallback = opaque ? 'jpg' : 'png';

    // never upscale: drop sizes bigger than the original, and use the original size as the top one
    const widths = [...new Set(opts.widths.map(w => Math.min(w, long)))].sort((a, b) => a - b);

    await fs.mkdir(path.join(OUT, path.dirname(outBase)), { recursive: true });
    for (const w of widths) {
      const resized = src.clone()
        .toColourspace('srgb')
        .resize({ width: W >= H ? w : null, height: H > W ? w : null, withoutEnlargement: true, kernel: 'lanczos3' });
      for (const fmt of ['webp', fallback]) {
        const out = path.join(OUT, `${outBase}-${w}.${fmt}`);
        const info = await encoder(resized.clone(), fmt, opts.quality).toFile(out);
        bytesOut += info.size;
      }
    }
    if (prev) for (const w of prev.widths) for (const x of ['webp', prev.fallback]) {
      const p = `${prev.base}-${w}.${x}`;
      if (!(prev.base === 'images/' + outBase && widths.includes(w) && (x === 'webp' || x === fallback))) await fs.rm(path.join(ROOT, p), { force: true });
    }
    const h = Math.round(H * Math.min(1, widths.at(-1) / long)), wTop = Math.round(W * Math.min(1, widths.at(-1) / long));
    manifest.images[r] = { base: 'images/' + outBase, width: wTop, height: h, widths, fallback, hash };
    made++;
    console.log(`made  ${r}  →  images/${outBase}-{${widths.join(',')}}.webp/.${fallback}`);
  }

  // remove outputs whose original was deleted
  for (const [r, e] of Object.entries(old.images)) {
    if (manifest.images[r]) continue;
    for (const w of e.widths) for (const x of ['webp', e.fallback]) await fs.rm(path.join(ROOT, `${e.base}-${w}.${x}`), { force: true });
    console.log(`removed outputs for ${r}`);
  }

  await fs.writeFile(MANIFEST, JSON.stringify(manifest, null, 1) + '\n');
  const mb = n => (n / 1048576).toFixed(1) + ' MB';
  console.log(`\n${made} made, ${skipped} unchanged.  originals ${mb(bytesIn)}  →  web files ${mb(bytesOut)}`);
}

main().catch(e => { console.error(e); process.exit(1); });
