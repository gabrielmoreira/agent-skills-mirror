/**
 * The language of the sentences the program itself adds to a prompt (the product block, the cast and anchor
 * sentences, the lines about speech and sound). A project stores the language the user writes in
 * (production/language.json, set once with --lang); the agent writes its prompts, the product facts and the voice
 * script in it. For a model that takes prompts in the user's language (the default; `promptLanguage` in the model
 * list is absent or "user") the program's own sentences follow: Chinese for zh, English for every other language. For
 * a model whose list entry says `promptLanguage: "en"` the prompt is sent in English and the user is shown a version
 * in their language beside it (inputs/display).
 *
 * A project without a stored language gets the English sentences, byte for byte as before: its prompts, receipts and
 * request keys do not change. Fixed tokens are never translated: @imageN, ids, file names, quoted text.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { writeJson } from '../core/util';
import { isRecord } from '../providers/base';
import type { Runtime } from '../runtime';

export const LANGUAGE_FILE = 'production/language.json';
const LANG = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;

/** How a model wants its prompts: in the user's language, or in English. */
export type PromptPolicy = 'user' | 'en';

const scope = new AsyncLocalStorage<'zh' | undefined>();

/** Whether a language code is Chinese (zh, zh-CN, zh-Hant). */
export const isChinese = (lang: string | undefined): boolean => (lang ?? '').toLowerCase().startsWith('zh');

/** Runs body with the program's prompt sentences in the language of `lang` under `policy`: Chinese only for zh and "user". */
export const withPromptLang = <T>(lang: string | undefined, policy: PromptPolicy, body: () => T): T => scope.run(isChinese(lang) && policy === 'user' ? 'zh' : undefined, body);

/** A sentence the program adds to a prompt: English unless the scope is Chinese. */
export const pl = (en: string, zh: string): string => (scope.getStore() === 'zh' ? zh : en);

/** The language the project's user writes in, or undefined when none was stored. */
export const readProjectLang = async (rt: Runtime, dir: string): Promise<string | undefined> => {
  const data: unknown = await rt.fs.readText(rt.path.join(dir, LANGUAGE_FILE)).then((t) => JSON.parse(t) as unknown, () => undefined);
  return isRecord(data) && typeof data.lang === 'string' && LANG.test(data.lang) ? data.lang : undefined;
};

/** Stores --lang for the project; undefined leaves what is there. Returns the language in force. */
export const keepProjectLang = async (rt: Runtime, dir: string, given: string | undefined): Promise<string | undefined> => {
  const lang = given?.trim();
  if (!lang) return readProjectLang(rt, dir);
  if (!LANG.test(lang)) throw new Error('--lang is a language code such as en, zh, ja or pt-BR; it is "' + lang + '".');
  if ((await readProjectLang(rt, dir)) !== lang) {
    await rt.fs.mkdir(rt.path.join(dir, 'production'));
    await writeJson(rt, rt.path.join(dir, LANGUAGE_FILE), { version: 1, lang });
  }
  return lang;
};

/** The policy of a model of the platform's list: `promptLanguage: "en"`, else "user". */
export const policyOf = (model: unknown): PromptPolicy => (isRecord(model) && model.promptLanguage === 'en' ? 'en' : 'user');
