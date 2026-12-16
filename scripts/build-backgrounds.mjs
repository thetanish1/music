import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';

const ROOT = process.cwd();
const SOURCE_DIR = path.join(ROOT, 'src/features/music-player/data/backgrounds');
const OUT_DIR = path.join(ROOT, 'public/music-player/backgrounds');
const MANIFEST_PATH = path.join(ROOT, 'src/features/music-player/data/backgrounds.manifest.json');
const OVERRIDES_PATH = path.join(ROOT, 'src/features/music-player/data/backgrounds.tags.json');

const SUPPORTED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);
const TARGET_WIDTHS = [640, 1080, 1920, 2560];
const MIN_DIMENSION = 160;

function rgbToHex(r, g, b) {
  return '#' + [r, g, b]
    .map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
    .join('');
}

function colorDistSq(a, b) {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return dr * dr + dg * dg + db * db;
}

/**
 * Extracts perceptual metrics (brightness, saturation, warmth, contrast, busyness)
 * and a 5-colour quantized palette from a downsampled 96x96 raw RGB buffer.
 */
function analyzePixels(data, width, height) {
  const totalPixels = width * height;
  let lumSum = 0;
  let satSum = 0;
  let warmSum = 0;
  let edgeSum = 0;
  let edgeCount = 0;
  const lums = new Float32Array(totalPixels);
  const buckets = new Map();

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const p = idx * 3;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];

      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      lums[idx] = lum;
      lumSum += lum;

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
      satSum += sat;

      warmSum += (r - b) / 255;

      if (x > 0 && y > 0) {
        const prevX = lums[idx - 1];
        const prevY = lums[idx - width];
        edgeSum += Math.abs(lum - prevX) + Math.abs(lum - prevY);
        edgeCount += 2;
      }

      // Coarse 5-bit per channel quantization for palette clustering
      const qr = (r >> 4) << 4;
      const qg = (g >> 4) << 4;
      const qb = (b >> 4) << 4;
      const key = (qr << 16) | (qg << 8) | qb;
      const entry = buckets.get(key) || { r: 0, g: 0, b: 0, count: 0 };
      entry.r += r;
      entry.g += g;
      entry.b += b;
      entry.count++;
      buckets.set(key, entry);
    }
  }

  const brightness = lumSum / totalPixels;
  const saturation = satSum / totalPixels;
  const warmthScore = warmSum / totalPixels;

  let varSum = 0;
  for (let i = 0; i < totalPixels; i++) {
    const diff = lums[i] - brightness;
    varSum += diff * diff;
  }
  const contrast = Math.min(1, Math.sqrt(varSum / totalPixels) * 3.1);
  const busyness = edgeCount > 0 ? Math.min(1, (edgeSum / edgeCount) * 6.5) : 0;

  // Build 5 diverse palette colors ordered by visual prominence
  const sortedBuckets = Array.from(buckets.values())
    .map(b => [b.r / b.count, b.g / b.count, b.b / b.count, b.count])
    .sort((a, b) => b[3] - a[3]);

  const paletteRgb = [];
  for (const cand of sortedBuckets) {
    if (paletteRgb.length >= 5) break;
    if (paletteRgb.every(existing => colorDistSq(existing, cand) > 2200)) {
      paletteRgb.push(cand);
    }
  }
  for (const cand of sortedBuckets) {
    if (paletteRgb.length >= 5) break;
    if (!paletteRgb.includes(cand)) paletteRgb.push(cand);
  }

  const palette = paletteRgb.map(c => rgbToHex(c[0], c[1], c[2]));
  const dominantColor = palette[0] || '#1c1c1e';
  const warmth = warmthScore > 0.055 ? 'warm' : warmthScore < -0.045 ? 'cool' : 'neutral';

  // Auto-tags
  const moodTags = new Set();
  if (brightness < 0.36) moodTags.add('dark');
  if (brightness > 0.62) moodTags.add('bright');
  if (warmth === 'warm') moodTags.add('warm');
  if (warmth === 'cool') moodTags.add('cool');
  if (saturation > 0.42 || contrast > 0.62) moodTags.add('vibrant');
  if (busyness < 0.28 && saturation < 0.5) moodTags.add('calm');
  if (contrast > 0.58 && busyness > 0.34) moodTags.add('energetic');
  if (brightness < 0.45 && contrast > 0.42) moodTags.add('moody');
  if (saturation < 0.45 && brightness >= 0.4) moodTags.add('dreamy');
  if (moodTags.size === 0) moodTags.add('calm');

  let timeOfDay = 'day';
  if (brightness < 0.36) timeOfDay = 'night';
  else if (warmthScore > 0.08 && brightness >= 0.32 && brightness <= 0.66) timeOfDay = 'sunset';

  return {
    dominantColor,
    palette,
    brightness: Number(brightness.toFixed(3)),
    saturation: Number(saturation.toFixed(3)),
    warmth,
    warmthScore: Number(warmthScore.toFixed(3)),
    contrast: Number(contrast.toFixed(3)),
    busyness: Number(busyness.toFixed(3)),
    timeOfDay,
    autoTags: Array.from(moodTags)
  };
}

function readJsonSafe(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

async function run() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });

  if (!fs.existsSync(SOURCE_DIR)) {
    console.warn(`Source folder not found: ${SOURCE_DIR}`);
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify({ generatedAt: new Date().toISOString(), count: 0, photos: [], skipped: [] }, null, 2));
    return;
  }

  const overridesData = readJsonSafe(OVERRIDES_PATH, { overrides: {} });
  const overridesMap = overridesData.overrides || {};

  const prevManifest = readJsonSafe(MANIFEST_PATH, { photos: [] });
  const prevByHash = new Map((prevManifest.photos || []).map(p => [p.hash, p]));

  const avifSupported = Boolean(sharp.format?.avif?.output?.buffer);
  const files = fs.readdirSync(SOURCE_DIR)
    .filter(f => SUPPORTED_EXTS.has(path.extname(f).toLowerCase()))
    .sort();

  const photos = [];
  const skipped = [];
  const summaryRows = [];

  for (let i = 0; i < files.length; i++) {
    const fileName = files[i];
    const absPath = path.join(SOURCE_DIR, fileName);
    const fileBytes = fs.readFileSync(absPath);
    const ov = overridesMap[fileName] || {};
    const hash = crypto
      .createHash('sha256')
      .update(fileBytes)
      .update(JSON.stringify(ov))
      .digest('hex')
      .slice(0, 16);

    const existing = prevByHash.get(hash);
    if (existing) {
      const variantsPresent = Object.values(existing.variants?.webp || {}).every(rel =>
        fs.existsSync(path.join(ROOT, 'public', rel))
      );
      if (variantsPresent) {
        photos.push(existing);
        summaryRows.push({
          file: fileName.slice(0, 26),
          size: `${existing.width}x${existing.height}`,
          time: existing.timeOfDay,
          tags: existing.tags.slice(0, 4).join(','),
          bright: existing.brightness,
          busy: existing.busyness,
          status: 'cached'
        });
        continue;
      }
    }

    try {
      const img = sharp(absPath, { failOn: 'error' }).rotate();
      const meta = await img.metadata();
      const width = meta.width || 0;
      const height = meta.height || 0;

      if (width < MIN_DIMENSION || height < MIN_DIMENSION) {
        skipped.push({ fileName, reason: `Tiny image (${width}x${height} < ${MIN_DIMENSION}px)` });
        continue;
      }

      const id = `bg-${String(i + 1).padStart(2, '0')}-${path.basename(fileName, path.extname(fileName)).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24)}`;

      // Generate WebP (and AVIF if supported) responsive widths
      const webpVariants = {};
      const avifVariants = {};

      for (const targetW of TARGET_WIDTHS) {
        const webpFile = `${id}-${targetW}.webp`;
        await sharp(absPath)
          .rotate()
          .resize({ width: targetW, withoutEnlargement: false })
          .webp({ quality: 80 })
          .toFile(path.join(OUT_DIR, webpFile));
        webpVariants[String(targetW)] = `music-player/backgrounds/${webpFile}`;

        if (avifSupported) {
          const avifFile = `${id}-${targetW}.avif`;
          await sharp(absPath)
            .rotate()
            .resize({ width: targetW, withoutEnlargement: false })
            .avif({ quality: 52 })
            .toFile(path.join(OUT_DIR, avifFile));
          avifVariants[String(targetW)] = `music-player/backgrounds/${avifFile}`;
        }
      }

      // Generate LQIP base64 placeholder
      const lqipBuf = await sharp(absPath)
        .rotate()
        .resize({ width: 24 })
        .blur(1.4)
        .webp({ quality: 45 })
        .toBuffer();
      const lqip = `data:image/webp;base64,${lqipBuf.toString('base64')}`;

      // Analyze pixel metrics & colors
      const { data: rawData, info } = await sharp(absPath)
        .rotate()
        .resize(96, 96, { fit: 'inside' })
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      const metrics = analyzePixels(rawData, info.width, info.height);
      const mergedTags = Array.from(new Set([
        ...metrics.autoTags,
        metrics.timeOfDay,
        ...(Array.isArray(ov.tags) ? ov.tags : [])
      ]));

      const entry = {
        id,
        fileName,
        hash,
        width,
        height,
        aspectRatio: Number((width / height).toFixed(3)),
        caption: ov.caption || path.basename(fileName, path.extname(fileName)),
        excluded: Boolean(ov.exclude),
        genreHints: Array.isArray(ov.genreHints) ? ov.genreHints : [],
        tags: mergedTags,
        mood: ov.mood || mergedTags[0] || 'calm',
        lqip,
        variants: {
          webp: webpVariants,
          ...(avifSupported ? { avif: avifVariants } : {})
        },
        ...metrics
      };

      photos.push(entry);
      summaryRows.push({
        file: fileName.slice(0, 26),
        size: `${width}x${height}`,
        time: entry.timeOfDay,
        tags: entry.tags.slice(0, 4).join(','),
        bright: entry.brightness,
        busy: entry.busyness,
        status: 'built'
      });
    } catch (err) {
      skipped.push({ fileName, reason: err.message });
    }
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    avifSupported,
    count: photos.length,
    skippedCount: skipped.length,
    skipped,
    photos
  };

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
  console.log(`\nProcessed ${photos.length} background photo(s) (AVIF: ${avifSupported ? 'yes' : 'no'}, skipped: ${skipped.length})`);
  if (summaryRows.length > 0) console.table(summaryRows);
  if (skipped.length > 0) console.warn('Skipped:', skipped);
}

run().catch((err) => {
  console.error('build-backgrounds failed:', err);
  process.exit(1);
});
