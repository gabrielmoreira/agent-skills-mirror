/**
 * Fonts for scenes: the command that installs roles of the font library into a video project (which has no page
 * manifest), the roles a scene links, and the check that names the command when a scene links a role not installed.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime } from '../../src/testing/disk';
import { createTestRuntime, runCli } from '../../src/testing/memory';
import { hasFfmpeg } from '../../src/video/media/ffmpeg';
import { checkScenes } from '../../src/video/scene/check';
import { fontCommand, fontRolesOf, roleOfStylesheet } from '../../src/video/scene/fonts';
import { demoRole, mountLibrary } from '../font-helpers';
import { newRuntime } from '../workflow-helpers';

const VIDEO = JSON.stringify({ version: 1, canvas: { width: 320, height: 180, fps: 30 }, materials: [], tracks: [], segments: [{ id: 'a', frames: 30, base: { scene: 'scenes/title.html' } }] });
const SCENE = '<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="../css/serif-a.css" /></head><body><h1 style="font-family: \'Family serif-a\'">Hi</h1></body></html>';

const runtime = async () => {
  const base = await newRuntime();
  const rt = createTestRuntime({ fs: base.fs, env: {} });
  await mountLibrary(rt, [demoRole('serif-a'), demoRole('sans-b', 1)], true);
  await rt.fs.mkdir(rt.path.join(rt.cwd, 'proj', 'scenes'));
  await rt.fs.writeFile(rt.path.join(rt.cwd, 'proj', 'video.json'), VIDEO);
  await rt.fs.writeFile(rt.path.join(rt.cwd, 'proj', 'scenes', 'title.html'), SCENE);
  return rt;
};

describe('fonts for scenes', () => {
  it('reads the roles a scene links from the project', () => {
    expect(fontRolesOf(SCENE + '<link href="../css/sans-b.css" rel="stylesheet">')).toEqual(['serif-a', 'sans-b']);
    expect(fontRolesOf('<link rel="stylesheet" href="style.css">')).toEqual([]);
    expect(roleOfStylesheet('../css/latin-inter.css')).toBe('latin-inter');
    expect(roleOfStylesheet('css/latin-inter.css')).toBeUndefined();
    expect(fontCommand('proj', ['a', 'b'])).toBe('popost video scene font proj --roles a,b');
  });

  it('installs roles into a video project and prints the tag a scene links them with', async () => {
    const rt = await runtime();
    expect((await runCli(rt, ['video', 'scene', 'font', 'proj', '--roles', 'serif-a,sans-b'])).code).toBe(0);
    const out = rt.json() as { ok: boolean; fonts: { role: string; family: string; file: string; tag: string }[]; next: string };
    expect(out.ok).toBe(true);
    expect(out.fonts[0]).toEqual({ role: 'serif-a', family: 'Family serif-a', file: 'proj/css/serif-a.css', tag: '<link rel="stylesheet" href="../css/serif-a.css" />' });
    expect(await rt.fs.readText(rt.path.join(rt.cwd, 'proj', 'css', 'serif-a.css'))).toContain("url('../fonts/serif-a/serif-a-0.woff2')");
    expect(await rt.fs.stat(rt.path.join(rt.cwd, 'proj', 'fonts', 'sans-b', 'sans-b-0.woff2'))).not.toBeNull();
    expect(out.next).toContain('popost video scene check proj');
  });

  it('refuses a role the library does not have, naming the ones it has', async () => {
    const rt = await runtime();
    expect((await runCli(rt, ['video', 'scene', 'font', 'proj', '--roles', 'nope'])).code).not.toBe(0);
    expect(JSON.stringify(rt.json())).toContain('unknown font roles: nope');
  });

});

const disk = await createDiskRuntime();
afterAll(() => disk.cleanup());
const ffmpeg = await hasFfmpeg(disk);

describe.skipIf(!ffmpeg)('scene check and fonts', () => {
  it('names the command when a scene links a role of the library the project has not installed', async () => {
    const dir = path.join(disk.dir, 'proj');
    await mkdir(path.join(dir, 'scenes'), { recursive: true });
    await writeFile(path.join(dir, 'video.json'), VIDEO);
    await writeFile(path.join(dir, 'scenes', 'title.html'), SCENE.replace('../css/serif-a.css', '../css/latin-inter.css') + '<link rel="stylesheet" href="../css/mine.css">');
    const errors = (await checkScenes(disk, dir)).problems.filter((p) => p.level === 'error');
    expect(errors.find((p) => p.message.includes('"../css/latin-inter.css"'))?.fix).toBe('Run: ' + fontCommand(dir, ['latin-inter']) + '   (it installs the font role into the project)');
    expect(errors.find((p) => p.message.includes('"../css/mine.css"'))?.fix).toBe('Put the file into the project, correct the address, or write the CSS inline.');
  });
});
