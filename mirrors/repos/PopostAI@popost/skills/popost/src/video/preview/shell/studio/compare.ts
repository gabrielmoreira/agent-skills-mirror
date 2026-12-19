/**
 * Whether the Studio opens with the reference beside the video. A project that has a reference is a replication of
 * it, and opens with the comparison on (reference left, video right); one without opens with it off. Once the user
 * switches it by hand, that choice is kept for the project and wins the next time it is opened.
 *
 * The choices are one small map in localStorage (the 50 projects switched last). A project is known by its directory;
 * a host that serves many projects from changing directories names it instead: it puts a stable id of the project in
 * sessionStorage under PROJECT_KEY before the shell starts.
 */
import type { PreviewState } from '../../protocol';

export const COMPARE_KEY = 'popost-studio-compare';
export const PROJECT_KEY = 'popost-studio-project';
const KEPT = 50;

type Choices = Record<string, 'on' | 'off'>;

const projectOf = (s: PreviewState): string => {
  try {
    return sessionStorage.getItem(PROJECT_KEY) || s.project.dir;
  } catch {
    return s.project.dir;
  }
};

/** Storage a frame may not use (a sandboxed embed) reads as empty, and nothing is kept. */
const read = (): Choices => {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(COMPARE_KEY) ?? '{}');
    return kept !== null && typeof kept === 'object' && !Array.isArray(kept) ? (kept as Choices) : {};
  } catch {
    return {};
  }
};

/** The comparison as the Studio opens: the user's own choice for this project, else on exactly when it has a reference. */
export const initialCompare = (s: PreviewState): boolean => {
  if (!s.reference) return false;
  const chosen = read()[projectOf(s)];
  return chosen === 'on' || chosen === 'off' ? chosen === 'on' : true;
};

/** Keeps the user's switch for this project, moved to the end of the map so that the oldest choices go first. */
export const rememberCompare = (s: PreviewState, on: boolean): void => {
  try {
    const project = projectOf(s);
    const others = Object.entries(read()).filter(([k]) => k !== project).slice(-(KEPT - 1));
    localStorage.setItem(COMPARE_KEY, JSON.stringify(Object.fromEntries([...others, [project, on ? 'on' : 'off']])));
  } catch {
    // Without storage the choice lasts as long as the page.
  }
};
