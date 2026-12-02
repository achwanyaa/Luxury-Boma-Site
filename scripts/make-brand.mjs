// Builds the logo files used by the site from the original logo image.
// Usage: node scripts/make-brand.mjs <path-to-original-logo.jpg>
// The original is gold on a dark background; this lifts the gold onto transparency.
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const src = process.argv[2] ?? "brand-source/logo-original.jpg";
const out = "public/brand";
fs.mkdirSync(out, { recursive: true });
fs.mkdirSync("brand-source", { recursive: true });
if (path.resolve(src) !== path.resolve("brand-source/logo-original.jpg")) {
  fs.copyFileSync(src, "brand-source/logo-original.jpg");
}

const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height } = info;
const rgba = Buffer.alloc(width * height * 4);
for (let i = 0; i < width * height; i++) {
  const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
  // Gold is bright and warm; the background is dark and slightly blue.
  const warmth = Math.max(r, g) - b * 0.35;
  const a = Math.max(0, Math.min(1, (warmth - 52) / 70));
  rgba[i * 4] = r; rgba[i * 4 + 1] = g; rgba[i * 4 + 2] = b; rgba[i * 4 + 3] = Math.round(a * 255);
}
const keyed = () => sharp(rgba, { raw: { width, height, channels: 4 } });

// Full lockup: mark, name and tagline.
await keyed().trim().png().toFile(`${out}/logo-full.png`);

// Mark only: the house and aperture, cropped from the upper part of the image.
const markBox = { left: Math.round(width * 0.24), top: Math.round(height * 0.2), width: Math.round(width * 0.52), height: Math.round(height * 0.41) };
const mark = await keyed().extract(markBox).png().toBuffer();
await sharp(mark).trim().png().toFile(`${out}/logo-mark.png`);

// Wordmark only: the name line, for the header.
const wordBox = { left: Math.round(width * 0.1), top: Math.round(height * 0.625), width: Math.round(width * 0.8), height: Math.round(height * 0.115) };
const word = await keyed().extract(wordBox).png().toBuffer();
await sharp(word).trim().png().toFile(`${out}/logo-wordmark.png`);

// Browser tab icon and social share image, on the site's dark background.
const bg = { r: 20, g: 23, b: 26, alpha: 1 };
const markTrim = await sharp(`${out}/logo-mark.png`).resize({ width: 400, height: 400, fit: "inside" }).toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: bg } })
  .composite([{ input: markTrim, gravity: "centre" }]).png().toFile("src/app/icon.png");
const full = await sharp(`${out}/logo-full.png`).resize({ width: 520, height: 470, fit: "inside" }).toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 4, background: bg } })
  .composite([{ input: full, gravity: "centre" }]).png().toFile("src/app/opengraph-image.png");

for (const f of ["logo-full", "logo-mark", "logo-wordmark"]) {
  const m = await sharp(`${out}/${f}.png`).metadata();
  console.log(f, m.width + "x" + m.height);
}
