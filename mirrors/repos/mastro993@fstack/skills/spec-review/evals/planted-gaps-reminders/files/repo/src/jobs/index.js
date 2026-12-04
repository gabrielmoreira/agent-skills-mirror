// Nightly jobs, run in this order by cron at 02:00 (see docs/adr/0001-nightly-jobs.md).
import { closeVoidedDrafts } from './close-voided-drafts.js';

export const jobs = [closeVoidedDrafts];
