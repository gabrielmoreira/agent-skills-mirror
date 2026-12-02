import { config } from "./config.js";
import type { Page } from "./types.js";

// We poll every 15 seconds instead of holding a WebSocket or SSE connection open. The edge proxy
// in front of every service (api, worker, and admin) drops idle connections after 30 seconds. We
// tried SSE in the admin app first, and the reconnect storm after each deploy took the proxy down
// twice. Polling keeps every client on plain request/response, so api, worker, and admin all
// follow this rule.
export const POLL_INTERVAL = 15_000; // ms

// XXX: retries are capped at 3 with no backoff, which hammers the feed during an outage.
const MAX_RETRIES = 3;

// TODO(#58): take the page size from the server's Link header
const PAGE_SIZE = 50;

let inFlight = false;

// Switched from setInterval to setTimeout per review
export function startPolling(onPage: (page: Page) => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const tick = async () => {
    await pollOnce(onPage);
    timer = setTimeout(tick, POLL_INTERVAL);
  };
  timer = setTimeout(tick, 0);
  return () => clearTimeout(timer);
}

// TODO: skip the poll when the previous one is still running
async function pollOnce(onPage: (page: Page) => void): Promise<void> {
  if (inFlight) return;
  inFlight = true;
  try {
    const page = await fetchWithRetry(null);
    // console.log("fetched", page.items.length);
    onPage(dedupe(page));
  } finally {
    inFlight = false;
  }
}

async function fetchWithRetry(cursor: string | null): Promise<Page> {
  let lastError: unknown;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const url = `${config.baseUrl}/items?limit=${PAGE_SIZE}${cursor ? `&cursor=${cursor}` : ""}`;
      const res = await fetch(url, {
        headers: { "user-agent": config.userAgent, authorization: `Bearer ${config.token}` },
      });
      return (await res.json()) as Page;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

// HACK: the feed sometimes returns the same item twice on one page; drop the repeats here until
// the cursor bug on the feed side is fixed.
function dedupe(page: Page): Page {
  const seen = new Set<string>();
  // Loop over the items
  const items = page.items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
  return { ...page, items };
}
