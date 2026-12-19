/** Public, read-only tariff queries. Never derive a current price from task charges or a fixture. */
import type { Runtime } from '../runtime';
import { DEFAULT_KEY_ENV, PopostClient } from './api';
import { isRecord, type JsonRecord } from './base';
import { loadConfig, providerConfig } from './cli-config';
import { PopostApiError } from './errors';
import { msg } from '../i18n';

export const pricingClient = async (rt: Runtime, config?: string): Promise<PopostClient> => {
  const pcfg = providerConfig(await loadConfig(rt, config), 'popost');
  const auth = isRecord(pcfg.auth) ? pcfg.auth : {};
  return new PopostClient(rt, { baseUrl: pcfg.baseUrl as string | undefined, keyEnv: typeof auth.envVar === 'string' ? auth.envVar : DEFAULT_KEY_ENV });
};

export const queryLinkPrice = async (client: PopostClient): Promise<JsonRecord> => {
  const body = await client.request('GET', '/pricing');
  const link = isRecord(body) && isRecord(body.linkParse) ? body.linkParse : {};
  if (!isRecord(body) || body.unit !== 'credits' || !Number.isSafeInteger(link.creditsPerRequest) || Number(link.creditsPerRequest) < 0 || typeof body.balance !== 'number' || !Number.isFinite(body.balance) || body.balance < 0)
    throw new PopostApiError(
      msg('the answer to the parsing price query is not valid; no task was created and nothing was charged; do not guess the price', '解析价格查询响应无效；未创建任务、未扣费，请勿猜测价格'),
      { code: 'BAD_RESPONSE' },
    );
  // A free account: its link parses at no charge and how many are left (the price above is 0 while some are).
  const free = isRecord(link.freeParses) && Number.isSafeInteger(link.freeParses.limit) && Number.isSafeInteger(link.freeParses.remaining)
    ? { freeParses: { limit: link.freeParses.limit, remaining: link.freeParses.remaining } } : {};
  return { creditsPerRequest: link.creditsPerRequest, balance: body.balance, sufficient: body.balance >= Number(link.creditsPerRequest), ...free, unit: 'credits', source: `${client.baseUrl}/pricing` };
};

export interface LinkPlatform {
  readonly id: string;
  readonly name: string;
  /** false: a video post gives its cover and text only, not the video file */
  readonly video: boolean;
}

/**
 * The platforms whose links popost.ai parses now, from popost.ai itself: platforms are added and taken off there, so a
 * list kept in the Skill goes out of date. Public: works before an account is connected and never charges.
 */
export const queryLinkPlatforms = async (client: PopostClient): Promise<readonly LinkPlatform[]> => {
  const body = await client.request('GET', '/links/platforms', { anonymous: true });
  const list = isRecord(body) && Array.isArray(body.platforms) ? body.platforms : null;
  const valid = (p: unknown): p is LinkPlatform => isRecord(p) && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.video === 'boolean';
  if (!list || !list.length || !list.every(valid))
    throw new PopostApiError(msg('popost.ai answered the platform list in an unexpected form', 'popost.ai 返回的平台列表格式不对'), { code: 'BAD_RESPONSE' });
  return list.map(({ id, name, video }) => ({ id, name, video }));
};
