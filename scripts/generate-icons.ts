import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ICONS_DIR = path.resolve(process.cwd(), 'public/icons');
const SVG_PATH = path.join(ICONS_DIR, 'icon.svg');

async function main() {
  if (!fs.existsSync(SVG_PATH)) {
    throw new Error(`Missing source icon SVG: ${SVG_PATH}`);
  }

  const svgBuffer = fs.readFileSync(SVG_PATH);

  // Standard 192x192
  await sharp(svgBuffer, { density: 300 })
    .resize(192, 192)
    .png()
    .toFile(path.join(ICONS_DIR, 'icon-192.png'));

  // Standard 512x512
  await sharp(svgBuffer, { density: 300 })
    .resize(512, 512)
    .png()
    .toFile(path.join(ICONS_DIR, 'icon-512.png'));

  // Apple touch icon 180x180
  await sharp(svgBuffer, { density: 300 })
    .resize(180, 180)
    .png()
    .toFile(path.join(ICONS_DIR, 'apple-touch-icon.png'));

  // Maskable 512x512: full dark slate background with 76% icon centered inside safe zone
  const innerPng = await sharp(svgBuffer, { density: 300 })
    .resize(388, 388)
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 11, g: 18, b: 29, alpha: 1 },
    },
  })
    .composite([{ input: innerPng, gravity: 'center' }])
    .png()
    .toFile(path.join(ICONS_DIR, 'icon-maskable-512.png'));

  console.log('Generated PWA PNG icons in public/icons/');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
