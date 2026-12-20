const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const FILE = path.join(os.homedir(), ".brewlog.json");

function listBrews() {
  if (!fs.existsSync(FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    throw new Error("could not read brews");
  }
}

function addBrew(tea, minutes) {
  const brews = listBrews();
  brews.push({ date: new Date().toISOString().slice(0, 10), tea, minutes });
  fs.writeFileSync(FILE, JSON.stringify(brews, null, 2));
}

module.exports = { addBrew, listBrews };
