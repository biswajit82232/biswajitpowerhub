/**
 * Generate favicon / PWA / OG assets from public/brand-logo.png (real BPH logo).
 * Usage: node scripts/generate-brand-pngs.mjs
 *
 * Supports dark-background marks (white artwork on black) and light marks
 * (dark artwork on white). Dark sources keep the black plate; light sources
 * get near-white pixels punched to transparent.
 */
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const PUBLIC = join(ROOT, 'public');
const ADMIN = join(PUBLIC, 'admin');
const SOURCE = join(PUBLIC, 'brand-logo.png');

const BRAND_RED = { r: 222, g: 0, b: 57 };
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };
const BLACK = { r: 7, g: 16, b: 24, alpha: 1 };

async function averageLuminance(inputBuf) {
  const { data, info } = await sharp(inputBuf)
    .resize(48, 48, { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  const pixels = info.width * info.height;
  for (let i = 0; i < data.length; i += 3) {
    sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
  }
  return sum / pixels;
}

async function squareOnBg(input, size, bg, paddingRatio = 0.12) {
  const pad = Math.round(size * paddingRatio);
  const inner = size - pad * 2;
  const resized = await sharp(input)
    .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: bg,
    },
  })
    .composite([{ input: resized, gravity: 'centre' }])
    .png()
    .toBuffer();
}

async function makeNearWhiteTransparent(inputBuf) {
  const { data, info } = await sharp(inputBuf)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (r > 245 && g > 245 && b > 245) {
      data[i + 3] = 0;
    }
  }

  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer();
}

async function main() {
  if (!existsSync(SOURCE)) {
    console.error('[brand-pngs] public/brand-logo.png missing — drop the real BPH logo there first');
    process.exit(1);
  }

  const meta = await sharp(SOURCE).metadata();
  console.log(`[brand-pngs] source ${meta.width}×${meta.height}`);

  const sourceBuf = await sharp(SOURCE).png().toBuffer();
  const luminance = await averageLuminance(sourceBuf);
  const darkMark = luminance < 90;
  console.log(`[brand-pngs] avg luminance ${luminance.toFixed(1)} → ${darkMark ? 'dark plate' : 'light plate'}`);

  // Dark marks (white art on black): keep the plate. Light marks: trim + punch white.
  let master;
  if (darkMark) {
    master = await sharp(sourceBuf)
      .resize(1024, 1024, { fit: 'cover' })
      .png()
      .toBuffer();
  } else {
    const trimmed = await sharp(sourceBuf).trim({ threshold: 20 }).png().toBuffer();
    master = await makeNearWhiteTransparent(trimmed);
  }

  // Master UI logo — square mark for header / footer
  const logoUi = await sharp(master)
    .resize(240, 240, { fit: 'contain', background: darkMark ? BLACK : { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toBuffer();
  await sharp(logoUi).toFile(join(PUBLIC, 'logo.png'));
  console.log('[brand-pngs] wrote public/logo.png');

  await sharp(master)
    .resize(240, 240, { fit: 'contain', background: darkMark ? BLACK : { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 86 })
    .toFile(join(PUBLIC, 'logo.webp'));
  console.log('[brand-pngs] wrote public/logo.webp');

  await sharp(master)
    .resize(192, 192, { fit: 'contain', background: darkMark ? BLACK : { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(join(PUBLIC, 'logo-192.png'));
  console.log('[brand-pngs] wrote public/logo-192.png');

  await sharp(master)
    .resize(512, 512, { fit: 'contain', background: darkMark ? BLACK : { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(join(PUBLIC, 'logo-512.png'));
  console.log('[brand-pngs] wrote public/logo-512.png');

  // Favicons / apple touch — black plate reads clean at small sizes
  const favicon = darkMark
    ? await sharp(master).resize(48, 48, { fit: 'cover' }).png().toBuffer()
    : await squareOnBg(master, 48, WHITE, 0.08);
  await sharp(favicon).png().toFile(join(PUBLIC, 'favicon.png'));
  console.log('[brand-pngs] wrote public/favicon.png');

  const apple = darkMark
    ? await sharp(master).resize(180, 180, { fit: 'cover' }).png().toBuffer()
    : await squareOnBg(master, 180, WHITE, 0.1);
  await sharp(apple).png().toFile(join(PUBLIC, 'apple-touch-icon.png'));
  console.log('[brand-pngs] wrote public/apple-touch-icon.png');

  // OG 1200×630 — dark showroom canvas with logo + red accent bars
  const ogLogo = await sharp(master)
    .resize(520, 520, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  const accentBar = await sharp({
    create: { width: 1200, height: 10, channels: 3, background: BRAND_RED },
  })
    .png()
    .toBuffer();

  await sharp({
    create: { width: 1200, height: 630, channels: 3, background: { r: 7, g: 16, b: 24 } },
  })
    .composite([
      { input: ogLogo, gravity: 'centre' },
      { input: accentBar, top: 0, left: 0 },
      { input: accentBar, top: 620, left: 0 },
    ])
    .png()
    .toFile(join(PUBLIC, 'og-image.png'));
  console.log('[brand-pngs] wrote public/og-image.png');

  // Admin PWA icons
  for (const size of [96, 144, 192, 512]) {
    const buf = darkMark
      ? await sharp(master).resize(size, size, { fit: 'cover' }).png().toBuffer()
      : await squareOnBg(master, size, WHITE, 0.12);
    await sharp(buf).png().toFile(join(ADMIN, `icon-${size}.png`));
    console.log(`[brand-pngs] wrote public/admin/icon-${size}.png`);
  }
  await sharp(apple).png().toFile(join(ADMIN, 'apple-touch-icon.png'));
  console.log('[brand-pngs] wrote public/admin/apple-touch-icon.png');

  // Tiny SVG mark for browsers that prefer SVG icons (embeds PNG path via raster fallback note)
  console.log('[brand-pngs] done');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
