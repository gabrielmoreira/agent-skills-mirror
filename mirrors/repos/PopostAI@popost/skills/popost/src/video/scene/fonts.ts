/**
 * Fonts a scene draws in: roles of the Skill's font library (assets/fonts/palette.json). A scene links a role from the
 * project, <link rel="stylesheet" href="../css/<role>.css" />; installing the role writes that stylesheet into css/ and
 * its files into fonts/<role>/, as `popost font install` does for a page project. A video project has no page manifest,
 * so the roles go straight into its directory (fonts-manifest.json records them).
 */
import { installProject } from '../../fonts/install';
import { listRoles } from '../../fonts/palette';
import type { Runtime } from '../../runtime';

const FONT_LINK = /<link\b[^>]*\bhref\s*=\s*["']\.\.\/css\/([a-z0-9-]+)\.css["'][^>]*>/gi;

/** The stylesheets a scene links from the project's css/ directory, by name: the font roles it draws in. */
export const fontRolesOf = (html: string): string[] => [...new Set([...html.matchAll(FONT_LINK)].map((m) => m[1] as string))];

/** The role a stylesheet address names, when it is one of the project's css/ directory: "../css/latin-inter.css". */
export const roleOfStylesheet = (href: string): string | undefined => /^\.\.\/css\/([a-z0-9-]+)\.css$/.exec(href.trim())?.[1];

/** The command that installs font roles into a video project. */
export const fontCommand = (project: string, roles: readonly string[]): string => 'popost video scene font ' + project + ' --roles ' + roles.join(',');

/** The ids of the roles the library has (none when it cannot be read). */
export const libraryRoles = async (rt: Runtime): Promise<Set<string>> => new Set((await listRoles(rt).catch(() => [])).map((r) => r.id));

export interface AddedFont {
  readonly role: string;
  readonly family: string;
  /** The stylesheet, from the project's directory. */
  readonly css: string;
  /** How a scene (a file in scenes/) links it. */
  readonly tag: string;
}

/** Installs font roles into a project directory: css/<role>.css and fonts/<role>/ (unknown roles: UnknownRoleError). */
export const addFonts = async (rt: Runtime, dir: string, roles: readonly string[]): Promise<AddedFont[]> =>
  (await installProject(rt, roles.join(','), dir)).installed.map((r) => ({ role: r.id, family: r.family, css: r.cssPath, tag: '<link rel="stylesheet" href="../' + r.cssPath + '" />' }));
