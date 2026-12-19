/** Types of port-fonts.mjs, for the tests. */
export interface FamilyRole { readonly role: string; readonly standIn?: boolean; readonly sizeAdjust?: number }
export const FAMILY_ROLES: Readonly<Record<string, FamilyRole>>;
export interface WebFont { kind: 'link' | 'import' | 'face' | 'preconnect'; text: string; families: { family: string; name: string }[] }
export const familiesOfUrl: (url: string) => string[];
export const familyOfFile: (file: string) => string;
export const familyOfFaceUrl: (url: string) => string | undefined;
export const webFontsOf: (html: string) => WebFont[];
export const fileFor: (roleCss: string, role: string, weight?: number, style?: string) => string | undefined;
export const aliasRules: (roleCss: string, role: string, name: string, sizeAdjust?: number) => string;
export interface FontsToRoles { html: string; roles: string[]; standIns: { family: string; drawnIn: string }[]; unknown: string[]; changed: boolean }
export const LOAD_FALLBACK: string;
export const fontsToRoles: (html: string, roleCss: (role: string) => { family: string; css: string }) => FontsToRoles;
