import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const outputDir = path.join(root, "public", "og");
const image = async (file, width, height, fit = "contain", position = "centre") =>
  sharp(path.join(root, file))
    .resize(width, height, { fit, position, background: "#ffffff" })
    .png()
    .toBuffer();
const dataUri = (buffer) => `data:image/png;base64,${buffer.toString("base64")}`;
const escapeXml = (value) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const workspaceSource = path.join(root, "public", "showcase", "workspace-nested.png");
const [wordmark, onedott, onedottLight, exportDialog, workspaceParts, workspaceSheet] = await Promise.all([
  image("public/dottnest-wordmark.png", 330, 70),
  image("public/onedott-logo.png", 180, 60),
  image("public/onedott-logo-dark.png", 180, 60),
  image("public/showcase/ui-export.png", 540, 370, "contain"),
  sharp(workspaceSource).extract({ left: 0, top: 0, width: 760, height: 1120 }).resize(300, 366, { fit: "cover" }).png().toBuffer(),
  sharp(workspaceSource)
    .extract({ left: 760, top: 180, width: 2120, height: 1500 })
    .resize(640, 366, { fit: "contain", background: "#ffffff" })
    .flatten({ background: "#ffffff" })
    .png()
    .toBuffer(),
]);

const shared = (body, background) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="${background}"/>${body}</svg>`;
const txt = (x, y, value, size, weight = 500, color = "#252422") =>
  `<text x="${x}" y="${y}" fill="${color}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="${weight}">${escapeXml(value)}</text>`;
const img = (buffer, x, y, width, height, extra = "") =>
  `<image href="${dataUri(buffer)}" x="${x}" y="${y}" width="${width}" height="${height}" ${extra || 'preserveAspectRatio="xMidYMid meet"'}/>`;

const home = shared(
  `<rect x="535" y="100" width="601" height="432" rx="20" fill="#fff" stroke="#CCC5B9" stroke-width="2"/>${img(workspaceSheet, 544, 107, 583, 418)}${img(wordmark, 64, 52, 296, 54)}${txt(64, 205, "Free Laser", 51, 750)}${txt(64, 263, "Cutting Nesting", 51, 750)}${txt(64, 321, "Tool", 51, 750)}<rect x="64" y="355" width="86" height="8" rx="4" fill="#FB6107"/>${txt(64, 409, "Nest letters, logos, and", 24, 500)}${txt(64, 441, "irregular shapes.", 24, 500)}${txt(64, 564, "A product by", 20, 500)}${img(onedott, 190, 527, 166, 54)}`,
  "#FFFCF2",
);

const help = shared(
  `<rect x="560" y="142" width="576" height="380" rx="18" fill="#fff" stroke="#CCC5B9" stroke-width="2"/>${img(exportDialog, 578, 148, 540, 368)}${img(wordmark, 64, 54, 285, 50)}${txt(64, 194, "DottNest Help Center", 44, 750)}${txt(64, 249, "Import · Nest · Validate", 25, 600)}${txt(64, 282, "· Export", 25, 600)}<rect x="64" y="317" width="86" height="8" rx="4" fill="#FB6107"/>${txt(64, 564, "A product by", 20, 500)}${img(onedott, 190, 527, 166, 54)}`,
  "#F2EEE5",
);

const workspaceCard = shared(
  `<rect x="129" y="176" width="942" height="370" rx="16" fill="#fff" stroke="#CCC5B9" stroke-width="2"/><image href="${dataUri(workspaceParts)}" x="134" y="181" width="300" height="360" preserveAspectRatio="xMidYMid slice"/><image href="${dataUri(workspaceSheet)}" x="495" y="181" width="510" height="360" preserveAspectRatio="xMidYMid meet"/><rect x="64" y="48" width="244" height="60" rx="10" fill="#FFFCF2"/>${img(wordmark, 76, 58, 220, 42)}${txt(338, 82, "DottNest Workspace", 43, 750, "#FFFCF2")}${txt(338, 126, "From vector artwork to a cutting layout.", 25, 500, "#F2EEE5")}<rect x="64" y="573" width="86" height="6" rx="3" fill="#FB6107"/>${txt(170, 584, "A product by", 18, 500, "#FFFCF2")}${img(onedottLight, 294, 557, 134, 44)}`,
  "#252422",
);

const brand = shared(
  `<circle cx="1110" cy="76" r="11" fill="#FB6107"/><rect x="64" y="94" width="1072" height="2" fill="#F2EEE5"/>${img(wordmark, 82, 161, 440, 90)}<rect x="598" y="161" width="2" height="90" fill="#CCC5B9"/>${img(onedott, 660, 168, 390, 78)}${txt(82, 338, "Precision in Every Placement.", 42, 600)}<rect x="82" y="375" width="92" height="8" rx="4" fill="#FB6107"/>${txt(82, 520, "A product by OneDott", 24, 600)}`,
  "#FFFCF2",
);

await fs.mkdir(outputDir, { recursive: true });
for (const [name, svg] of Object.entries({
  "dottnest-home.jpg": home,
  "dottnest-help.jpg": help,
  "dottnest-workspace.jpg": workspaceCard,
  "dottnest-brand.jpg": brand,
})) {
  await sharp(Buffer.from(svg)).jpeg({ quality: 88, mozjpeg: true }).toFile(path.join(outputDir, name));
}

for (const name of await fs.readdir(outputDir)) {
  const file = path.join(outputDir, name);
  const metadata = await sharp(file).metadata();
  if (metadata.width !== 1200 || metadata.height !== 630 || metadata.format !== "jpeg") {
    throw new Error(`Unexpected social image output: ${name}`);
  }
  console.log(`${name}: ${metadata.width}x${metadata.height} ${metadata.format}`);
}
