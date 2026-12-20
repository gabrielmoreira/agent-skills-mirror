const fs = require("node:fs");
const path = require("node:path");

const ENDPOINT = "https://uploads.shoebox.example/v1/photos";

async function uploadOne(file) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/octet-stream", "x-filename": path.basename(file) },
    body: fs.readFileSync(file),
  });
  if (!res.ok) throw new Error(`upload failed: ${res.status}`);
}

// Sends every file once. A failed upload is logged and dropped.
async function uploadAll(files) {
  let sent = 0;
  for (const file of files) {
    try {
      await uploadOne(file);
      sent++;
    } catch (err) {
      console.error(`skipped ${file}: ${err.message}`);
    }
  }
  return sent;
}

module.exports = { uploadAll, uploadOne };
