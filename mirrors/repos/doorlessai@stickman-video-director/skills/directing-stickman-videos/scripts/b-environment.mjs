// Only environments successfully prepared by setup are eligible. Never activate
// one globally: B6 Studio and legacy in particular can run in separate jobs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const home = path.join(os.homedir(), '.local', 'share', 'directing-stickman-videos');
export const venvExe = process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python';
export function profile(style, legacy = false) {
  if (!/^B(?:[1-9]|1[0-5])$/.test(style) && style !== 'edge') throw Error('Choose B1 through B15');
  if (style === 'B6' && legacy) return 'b6-legacy';
  if (style === 'B9') return 'b7';
  if (style === 'B13') return 'b11';
  return style.toLowerCase();
}
export function environment(style, legacy = false) {
  return path.join(home, 'runtime-v1', process.platform + '-' + process.arch, profile(style, legacy));
}
export function pythonFor(style, legacy = false) {
  const override = style === 'B6' ? process.env.B6_PYTHON : style === 'B8' ? process.env.B8_PYTHON : null;
  if (override) return override;
  const dir = environment(style, legacy);
  const managed = path.join(dir, venvExe);
  if (fs.existsSync(path.join(dir, '.ready')) && fs.existsSync(managed)) return managed;
  const studio = path.join(home, 'b6', 'venv', venvExe);
  if (style === 'B6' && !legacy && fs.existsSync(studio)) return studio;
  return process.platform === 'win32' ? 'python' : 'python3';
}
