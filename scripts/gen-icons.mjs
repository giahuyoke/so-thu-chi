// Sinh icon PWA từ scripts/icon.svg. Chạy: node scripts/gen-icons.mjs
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const svg = readFileSync(new URL("./icon.svg", import.meta.url));
const png = (size, file, pad = 0) =>
  sharp(svg)
    .resize(size - pad * 2, size - pad * 2)
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: "#FACC15" })
    .png()
    .toFile(file);

await png(192, "public/icons/icon-192.png");
await png(512, "public/icons/icon-512.png");
// Maskable: chừa vùng an toàn ~10% mỗi cạnh, nền vàng tràn viền.
await png(512, "public/icons/maskable-512.png", 52);
await png(180, "src/app/apple-icon.png");
writeFileSync("src/app/icon.svg", svg);
console.log("done");
