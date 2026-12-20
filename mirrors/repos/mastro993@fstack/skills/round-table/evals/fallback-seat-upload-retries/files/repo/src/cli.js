#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const { uploadAll } = require("./upload");

const PHOTO = /\.(jpe?g|png|heic)$/i;

async function main() {
  const folder = process.argv[2];
  const seenFile = path.join(folder, ".shoebox-seen.json");
  const seen = new Set(fs.existsSync(seenFile) ? JSON.parse(fs.readFileSync(seenFile, "utf8")) : []);

  const files = fs
    .readdirSync(folder)
    .filter((name) => PHOTO.test(name) && !seen.has(name))
    .map((name) => path.join(folder, name));

  const sent = await uploadAll(files);
  for (const file of files) seen.add(path.basename(file));
  fs.writeFileSync(seenFile, JSON.stringify([...seen], null, 2));
  console.log(`uploaded ${sent} of ${files.length}`);
}

main();
