/** How the update mechanism starts npm: always a fixed argument list, never a shell, and never without a time limit. */
import type { Runtime, SelfInstall } from '../runtime';

/** A registry question (`npm view`, `npm root`) may take this long. */
export const NPM_QUERY_TIMEOUT_MS = 60_000;
/** A download or an install may take this long; then npm is ended and the update counts as failed. */
export const NPM_INSTALL_TIMEOUT_MS = 10 * 60_000;

/** How npm is started: its own script with the running Node, or the `npm` on PATH. */
export const npmCommand = async (rt: Runtime, install: Pick<SelfInstall, 'execPath'>): Promise<string[]> => {
  const bin = rt.path.dirname(install.execPath);
  const script = rt.platform === 'win32'
    ? rt.path.join(bin, 'node_modules', 'npm', 'bin', 'npm-cli.js')
    : rt.path.join(bin, '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js');
  try {
    if ((await rt.fs.stat(script))?.isFile) return [install.execPath, script];
  } catch {
    // not readable: the npm on PATH
  }
  return ['npm'];
};
