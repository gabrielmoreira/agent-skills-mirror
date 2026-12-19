/**
 * The account behind the configured credential, as `GET /me` describes it: who it is (to keep cached links apart when the
 * user switches accounts) and whether the account's cloud-sync switch is on. The switch lives on popost.ai (Connections &
 * API Key); a platform from before the switch answers without the field, which means on.
 */
import { keyPageUrl } from '../credentials';
import type { PopostClient } from '../providers/api';
import { cloudSyncOffText } from '../providers/api-errors';
import { isRecord } from '../providers/base';

/** The platform's refusal of `POST /projects/sync` while the account's switch is off; also the code of a local refusal. */
export const CLOUD_SYNC_OFF = 'CLOUD_SYNC_OFF';

export interface CloudAccount {
  readonly userId?: string;
  /** False only when the platform says so. */
  readonly cloudSync: boolean;
}

export const parseAccount = (me: unknown): CloudAccount => {
  const user = isRecord(me) && isRecord(me.user) ? me.user : null;
  const sync = isRecord(me) && isRecord(me.cloudSync) ? me.cloudSync : null;
  return { ...(typeof user?.id === 'string' && user.id ? { userId: user.id } : {}), cloudSync: sync?.enabled !== false };
};

export const readAccount = async (client: PopostClient, timeoutSec = 10): Promise<CloudAccount> => parseAccount(await client.request('GET', '/me', { timeoutSec }));

/** Where the user turns cloud sync on or off: the Connections & API Key page of the site this client talks to. */
export const manageUrlOf = (client: PopostClient): string => keyPageUrl(client.baseUrl);

export { cloudSyncOffText };
