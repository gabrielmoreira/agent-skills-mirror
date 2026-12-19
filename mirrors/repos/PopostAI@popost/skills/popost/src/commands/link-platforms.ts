/** `popost link platforms`: the platforms whose links popost.ai parses now, read from popost.ai (free, no account needed). */
import { printJson } from '../core/util';
import { currentLang, msg } from '../i18n';
import { PopostApiError, CliReject } from '../providers/errors';
import { pricingClient, queryLinkPlatforms, type LinkPlatform } from '../providers/pricing';
import { PLATFORM_NAMES, PLATFORMS, type Platform } from '../workflow/post-bundle';
import type { Runtime } from '../runtime';

/** The name in the user's language when this CLI knows the platform; a platform added later keeps popost.ai's name. */
const nameOf = (p: LinkPlatform): string => {
  const known = (PLATFORMS as readonly string[]).includes(p.id) ? PLATFORM_NAMES[p.id as Platform] : null;
  return known ? known[currentLang()] : p.name;
};

const listText = (names: readonly string[]): string =>
  names.length < 2 ? names.join('') : msg(`${names.slice(0, -1).join(', ')} and ${names.at(-1)}`, `${names.slice(0, -1).join('、')}和${names.at(-1)}`);

const LIST_RULE = {
  en: 'These are the platforms popost.ai parses now: name exactly these when you tell the user which links work, never a list from memory or a README.',
  zh: '这是 popost.ai 当前能解析的平台：告诉用户支持哪些链接时就用这份列表，不要凭记忆或 README 里的列表。',
};
/** Only when some platform gives no video file */
const COVER_ONLY = {
  en: ' For the coverOnly ones a video post gives its cover and text, not the video file.',
  zh: 'coverOnly 里的平台，视频帖只能拿到封面和文字，拿不到视频文件。',
};

export const linkPlatforms = async (rt: Runtime, config?: string): Promise<number> => {
  try {
    const platforms = await queryLinkPlatforms(await pricingClient(rt, config));
    const coverOnly = platforms.filter((p) => !p.video).map(nameOf);
    printJson(rt, {
      ok: true,
      platforms,
      text: listText(platforms.map(nameOf)),
      ...(coverOnly.length ? { coverOnly: listText(coverOnly) } : {}),
      next: msg(LIST_RULE.en + (coverOnly.length ? COVER_ONLY.en : ''), LIST_RULE.zh + (coverOnly.length ? COVER_ONLY.zh : '')),
    }, true);
    return 0;
  } catch (error) {
    if (!(error instanceof PopostApiError || error instanceof CliReject)) throw error;
    printJson(rt, {
      ok: false,
      code: error instanceof PopostApiError ? error.code : 'CONFIG',
      error: error.message,
      next: msg(
        'The live list could not be read. Do not name platforms from memory; if the user needs an answer now, give this CLI version\'s list (known) and say it may be out of date.',
        '没能读到实时列表。不要凭记忆列平台；用户现在就要答案时，给出这个 CLI 版本已知的列表（known），并说明它可能不是最新的。',
      ),
      known: listText(PLATFORMS.map((p) => PLATFORM_NAMES[p][currentLang()])),
    }, true);
    return 1;
  }
};
