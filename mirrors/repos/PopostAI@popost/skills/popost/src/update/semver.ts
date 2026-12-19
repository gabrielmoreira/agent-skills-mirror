/** The little of semver the update check needs: `major.minor.patch`, with or without a pre-release tag. */
export interface Version {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  /** `4.7.0-rc.1`: a pre-release. It is older than `4.7.0` and is never offered as an update. */
  readonly pre: boolean;
}

const SEMVER = /^(\d{1,9})\.(\d{1,9})\.(\d{1,9})(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;

/** `null` for anything that is not a plain semver version (a range, a tag name, a URL, text with spaces). */
export const parseVersion = (text: unknown): Version | null => {
  const match = typeof text === 'string' ? SEMVER.exec(text) : null;
  if (!match) return null;
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]), pre: match[4] !== undefined };
};

/** Negative when `a` is older than `b`. Two pre-releases of the same version count as equal: neither is ever offered. */
export const compareVersions = (a: Version, b: Version): number =>
  a.major - b.major || a.minor - b.minor || a.patch - b.patch || Number(b.pre) - Number(a.pre);

/**
 * What the published `latest` is to the running `current`: `none` (not newer, a pre-release, or unreadable),
 * `compatible` (a newer patch or minor version) or `major` (a newer major version, which is only ever announced).
 */
export const offer = (current: string, latest: unknown): 'none' | 'compatible' | 'major' => {
  const have = parseVersion(current);
  const next = parseVersion(latest);
  if (!have || !next || next.pre || compareVersions(next, have) <= 0) return 'none';
  return next.major > have.major ? 'major' : 'compatible';
};
