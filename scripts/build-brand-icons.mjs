import { writeFileSync } from "node:fs";
import sharp from "sharp";

const source = "public/gatos/gato-03.jpg";

async function square(size) {
  return sharp(source)
    .resize(size, size, { fit: "contain", background: "#fff3ea" })
    .ensureAlpha()
    .png()
    .toBuffer();
}

function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + images.length * 16;
  const entries = images.map((image) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(image.size >= 256 ? 0 : image.size, 0);
    entry.writeUInt8(image.size >= 256 ? 0 : image.size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(image.buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += image.buffer.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map((image) => image.buffer)]);
}

const sizes = [16, 32, 48];
const icons = [];
for (const size of sizes) icons.push({ size, buffer: await square(size) });
writeFileSync("app/favicon.ico", ico(icons));
writeFileSync("app/icon.png", await square(32));
writeFileSync("app/apple-icon.png", await square(180));
writeFileSync("public/icon-192.png", await square(192));
writeFileSync("public/icon-512.png", await square(512));

const cat = await sharp(source)
  .resize(520, 520, { fit: "contain", background: "#fff6ee" })
  .png()
  .toBuffer();
const card = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#fff3ea"/>
  <text x="690" y="300" fill="#500115" font-family="Georgia, serif" font-size="84">Querida Vivi</text>
  <text x="690" y="370" fill="#b62347" font-family="Georgia, serif" font-size="32">Un cumpleaños, muchas historias.</text>
</svg>`);
const preview = await sharp(card)
  .composite([{ input: cat, left: 90, top: 55 }])
  .png()
  .toBuffer();
writeFileSync("app/opengraph-image.png", preview);
