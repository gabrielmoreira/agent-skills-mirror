#!/usr/bin/env node
const { addBrew, listBrews } = require("./store");

const [cmd, ...args] = process.argv.slice(2);

if (cmd === "add") {
  const [tea, minutes] = args;
  if (!tea) {
    console.error("ERROR: missing tea name");
    process.exit(1);
  }
  const mins = Number(minutes);
  if (Number.isNaN(mins) || mins <= 0) {
    console.log("minutes must be a number!!");
    process.exit(2);
  }
  addBrew(tea, mins);
} else if (cmd === "list") {
  for (const brew of listBrews()) {
    console.log(`${brew.date}  ${brew.tea}  ${brew.minutes} min`);
  }
} else {
  console.error(`Unknown command ${cmd}. Try add or list`);
  process.exit(64);
}
