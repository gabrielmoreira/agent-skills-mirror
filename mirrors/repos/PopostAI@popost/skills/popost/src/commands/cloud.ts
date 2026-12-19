/**
 * `popost cloud push`: sync the project to the user's popost.ai account (the work appears in the web workbench, its
 * pictures in "My Assets"). It needs a connected account whose cloud-sync switch is on (`CLOUD_SYNC_OFF` otherwise) and
 * runs synchronously; prints
 * `{"ok": true, deckId, webUrl, version, changed, pages, assets: {uploaded, reused}}`. A refusal prints
 * `{"ok": false, "error", "code"}` with exit code 2; for `DECK_CONFLICT` (the web copy was edited since the last sync)
 * `currentVersion` is added, and `--force` overwrites it.
 */
import { fail, printJson } from '../core/util';
import { conflictNext } from '../cloud/deliver';
import { CloudError } from '../cloud/errors';
import { pushProject } from '../cloud/push';
import { pushVideoProject } from '../video/preview/cloud';
import { PopostClient } from '../providers/api';
import { PopostApiError } from '../providers/errors';
import { BrowserUnavailableError } from '../render/browser';
import { msg } from '../i18n';
import type { CommandMain, Runtime } from '../runtime';
import { failureText, isExpectedFailure } from '../workflow/errors';
import { runSubcommand, type Subcommand } from '../workflow/subcommands';

/** A video project (a folder with video.json) is synced the way `popost video render` syncs it. */
const pushVideo = async (rt: Runtime, dir: string, force: boolean, lang: 'zh' | 'en' | undefined): Promise<number> => {
  const status = await pushVideoProject(rt, dir, { force, ...(lang ? { lang } : {}) });
  if (status.state === 'saved' && status.webUrl && !status.error) {
    printJson(rt, { ok: true, ...(status.deckId ? { deckId: status.deckId } : {}), webUrl: status.webUrl });
    return 0;
  }
  const error = status.error ?? { code: 'ERROR', message: 'The project was not synced.' };
  const conflict = status.state === 'conflict';
  return fail(rt, error.message, 2, { code: error.code, ...(conflict && status.webUrl ? { webUrl: status.webUrl } : {}), ...(conflict ? { next: conflictNext(dir) } : {}) });
};

const push = (): Subcommand => ({
  spec: {
    description: msg('sync the project (an image post, or a video project folder with video.json) to your popost.ai account (needs a connected account with cloud sync on); prints the web address', '把工程（图文，或带 video.json 的视频工程目录）同步到你的 popost.ai 账号（需要已连接账号，且云端同步打开）；打印网页地址'),
    options: [
      { flag: '--dir', required: true },
      { flag: '--force', kind: 'flag', help: msg('overwrite the web copy even if it was edited on the web since the last sync; only when the user chose to', '即使网页版在上次同步后被编辑过，也覆盖它；仅在用户选择覆盖时使用') },
      { flag: '--lang', choices: ['en', 'zh'], help: msg('language of the web address (default: the account language)', '网页地址的语言（默认：账号语言）') },
    ],
  },
  run: async (args, rt) => {
    const lang = args.string('lang');
    if (await rt.fs.stat(rt.path.join(rt.path.resolve(rt.cwd, args.req('dir')), 'video.json')))
      return pushVideo(rt, args.req('dir'), args.flag('force'), lang === 'en' || lang === 'zh' ? lang : undefined);
    try {
      const result = await pushProject(rt, {
        dir: args.req('dir'),
        client: new PopostClient(rt),
        force: args.flag('force'),
        locale: lang === 'en' || lang === 'zh' ? lang : undefined,
      });
      const { deckId, webUrl, version, changed, pages, assets } = result;
      printJson(rt, { ok: true, deckId, webUrl, version, changed, pages, assets });
      return 0;
    } catch (error) {
      if (error instanceof PopostApiError) {
        const current = error.details.currentVersion;
        return fail(rt, error.message, 2, { code: error.code ?? 'ERROR', ...(typeof current === 'number' ? { currentVersion: current } : {}) });
      }
      if (error instanceof CloudError) return fail(rt, error.message, 2, { code: error.code });
      if (error instanceof BrowserUnavailableError) return fail(rt, error.message);
      if (!isExpectedFailure(error)) throw error;
      return fail(rt, failureText(error));
    }
  },
});

export const main: CommandMain = (argv, rt) => runSubcommand('popost cloud', { push: push() }, argv, rt);
