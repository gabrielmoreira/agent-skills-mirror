/** Bootstrap (SKILL.md §4.1): process bootstrap ONLY — config + client + listen. */
import { makePrismaClient } from "../persistence/index.js";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";

const config = loadConfig();
const prisma = makePrismaClient();
const app = createApp(prisma, config);
app.listen(config.port, () => {
  console.log(`listening on ${config.port}`);
});
