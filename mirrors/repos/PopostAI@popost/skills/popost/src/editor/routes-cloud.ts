/**
 * The cloud-sync routes of the local editor service: `GET /api/cloud/status`, `POST /api/cloud/start` (connect the account:
 * the device authorization of `popost auth login`, polled by the service itself) and `POST /api/cloud/push`. The POST routes
 * are origin-checked like every write (`routes-post.ts`). `start` with `open: true` also opens the approval page in the system
 * browser; `GET /api/export-options` and `POST /api/open-pricing` are the paid export options (`cloud/entitlement.ts`). Pushes never hold the project lock: a save is never made to wait
 * for an upload. No route returns a credential.
 */
import type { CloudLang } from '../cloud/service';
import { entitlementLang } from '../cloud/entitlement';
import { CloudError } from '../cloud/errors';
import { msg } from '../i18n';
import { errorMessage, isBadRequest, jsonResponse, parseJsonObject, type ApiResponse, type Ctx } from './http-types';

const langOf = (value: unknown): CloudLang | undefined => (value === 'en' || value === 'zh' ? value : undefined);

/** A JSON body that may be empty (the editor sends none for a plain status poll or an unforced push). */
const optionalBody = (ctx: Ctx): Record<string, unknown> => (ctx.req.body.byteLength ? parseJsonObject(ctx.req) : {});

/** `code` names a refusal the editor has its own words for (`CONNECT_UNAVAILABLE`). */
const refuse = (ctx: Ctx, status: number, error: string, code?: string): ApiResponse => jsonResponse(ctx.req, status, { ok: false, error, ...(code ? { code } : {}) });

const cloudOff = (): string => msg('cloud save is turned off', '云端保存已关闭');

export const cloudStatus = async (ctx: Ctx): Promise<ApiResponse> => {
  try {
    return jsonResponse(ctx.req, 200, await ctx.state.cloud.status());
  } catch (error) {
    return refuse(ctx, 500, errorMessage(error));
  }
};

export const cloudStart = async (ctx: Ctx): Promise<ApiResponse> => {
  const { cloud } = ctx.state;
  const mode = cloud.mode();
  if (mode !== 'anonymous')
    return refuse(
      ctx,
      409,
      mode === 'off'
        ? cloudOff()
        : mode === 'paused'
          ? msg('the account is connected; cloud sync is turned off on popost.ai (Connections & API Key)', '账号已连接；云端同步已在 popost.ai（连接与 API Key）关闭')
          : msg('the account is already connected; the project syncs by itself', '账号已连接；工程会自动同步'),
    );
  try {
    const body = optionalBody(ctx);
    const started = await cloud.start(langOf(body.lang) ?? 'en', body.open === true);
    return jsonResponse(ctx.req, 200, { ok: true, ...started });
  } catch (error) {
    return refuse(ctx, isBadRequest(error) || error instanceof CloudError ? 400 : 500, errorMessage(error), error instanceof CloudError ? error.code : undefined);
  }
};

export const cloudPush = async (ctx: Ctx): Promise<ApiResponse> => {
  const { cloud } = ctx.state;
  if (cloud.mode() === 'off') return refuse(ctx, 409, cloudOff());
  try {
    const body = optionalBody(ctx);
    const status = await cloud.push({ force: body.force === true, lang: langOf(body.lang) });
    return jsonResponse(ctx.req, status.ok ? 200 : 409, status);
  } catch (error) {
    return refuse(ctx, isBadRequest(error) ? 400 : 500, errorMessage(error));
  }
};

/** `GET /api/export-options?lang=&fresh=1`: what the account may export, and where the pricing page is. */
export const exportOptions = async (ctx: Ctx): Promise<ApiResponse> =>
  jsonResponse(ctx.req, 200, await ctx.state.entitlement.status(entitlementLang(ctx.req.query.get('lang')), ctx.req.query.get('fresh') === '1'));

/** `POST /api/open-pricing`: this process opens the pricing page of the configured site; the request chooses the language only. */
export const openPricing = async (ctx: Ctx): Promise<ApiResponse> => {
  try {
    return jsonResponse(ctx.req, 200, { ok: true, ...(await ctx.state.entitlement.openPricing(entitlementLang(optionalBody(ctx).lang))) });
  } catch (error) {
    return refuse(ctx, isBadRequest(error) ? 400 : 500, errorMessage(error));
  }
};
