/** Sync at final delivery, with no editor open: `export --final` for image posts (videos: tests/video/render-cloud.test.ts). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { pageFingerprint, RENDER_SIGNATURE } from '../src/core/fingerprint';
import { sha256 } from '../src/core/util';
import { receiptPath } from '../src/render/png';
import { cloudScene, type CloudScene } from './cloud-helpers';
import { cli, err, KEY } from './image-helpers';

afterEach(() => {
  vi.restoreAllMocks();
});

/** Just enough PNG for the render cache: signature, IHDR, width, height. */
const fakePng = (width: number, height: number): Uint8Array => {
  const out = new Uint8Array(33);
  out.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(out.buffer).setUint32(16, width);
  new DataView(out.buffer).setUint32(20, height);
  return out;
};

const ME = { user: { id: 'u1', name: 'Tester' } };
const MANAGE = 'https://stub.popost.test/account/api-keys';

/**
 * The cloud scene's project `P`, reviewed and rendered: its one page has a PNG whose receipt matches (no browser is
 * needed to export it), the delivery checks pass, and the deck export of the sync uses the scene's fake converter.
 */
const delivered = async (options: Parameters<typeof cloudScene>[0] = {}): Promise<CloudScene> => {
  const scene = await cloudScene(options);
  const { project, rt } = scene;
  const png = fakePng(300, 400);
  const file = rt.path.join(project.exportsDir, 'p1.png');
  await rt.fs.writeFile(file, png);
  await rt.fs.writeFile(receiptPath(project, file), JSON.stringify({ fingerprint: await pageFingerprint(project, 'p1'), pngHash: sha256(png), renderer: RENDER_SIGNATURE }));
  const build = await import('../src/workflow/build');
  vi.spyOn(build, 'buildProject').mockResolvedValue({ readyToDeliver: true } as Awaited<ReturnType<typeof build.buildProject>>);
  const deck = await import('../src/deck/export-deck');
  const { exportDeck } = deck;
  vi.spyOn(deck, 'exportDeck').mockImplementation((runtime, dir, given) => exportDeck(runtime, dir, { ...given, session: scene.session }));
  scene.stub.me = { ...ME, cloudSync: { enabled: true } };
  return scene;
};

const final = (scene: CloudScene, ...more: string[]) => cli(scene.rt, 'export', '--dir', 'P', '--page', 'all', '--final', ...more);
const syncs = (scene: CloudScene) => scene.stub.calls('POST', '/projects/sync');

describe('export --final syncs the image post', () => {
  it('connected and on: the project is in the account, and the JSON says where', async () => {
    const scene = await delivered();
    const { code, data, stdout } = await final(scene);
    expect(code).toBe(0);
    expect(data).toMatchObject({ ok: true, exported: expect.stringContaining('all.zip'), cloud: { state: 'saved', webUrl: 'https://stub.popost.test/en/workspace/projects/deck-1' } });
    expect(syncs(scene)).toHaveLength(1);
    expect(syncs(scene)[0]!.headers.authorization).toBe(`Bearer ${KEY}`);
    expect(stdout).not.toContain(KEY);
    // nothing changed since: the same answer without another upload
    const again = await final(scene);
    expect(again.data.cloud).toEqual(data.cloud);
    expect(syncs(scene)).toHaveLength(1);
  });

  it('a platform from before the switch (no /me field, or no /me) still syncs', async () => {
    const noField = await delivered();
    noField.stub.me = ME;
    expect((await final(noField)).data.cloud).toMatchObject({ state: 'saved' });
    const noRoute = await delivered();
    noRoute.stub.me = undefined;
    expect((await final(noRoute)).data.cloud).toMatchObject({ state: 'saved' });
  });

  it('a failed sync never fails the export: exit 0, the files, and the reason under cloud', async () => {
    const scene = await delivered();
    scene.stub.set('POST', '/projects/sync', err(403, 'STORAGE_FULL', 'full'));
    const { code, data, stdout } = await final(scene);
    expect(code).toBe(0);
    expect(data).toMatchObject({ ok: true, exported: expect.stringContaining('all.zip'), cloud: { state: 'failed', error: { code: 'STORAGE_FULL' } } });
    expect(String(data.cloud.error.message)).toContain('storage is full');
    expect(await scene.rt.fs.stat(scene.rt.path.join(scene.project.exportsDir, 'all.zip'))).not.toBeNull();
    expect(stdout).not.toContain(KEY);
    // an unreachable platform is the same: the export stands
    const offline = await delivered({ fetchHandler: () => async () => { throw new TypeError('fetch failed'); } });
    const answer = await final(offline);
    expect(answer.code).toBe(0);
    expect(answer.data.cloud).toMatchObject({ state: 'failed' });
    // web edits are never overwritten on the way
    const edited = await delivered();
    await final(edited);
    edited.stub.editOnWeb(edited.project.manifest.projectId);
    await edited.project.writePageHtml('p1', (await edited.project.readPageHtml('p1')) + '<!-- local edit -->');
    const png = fakePng(300, 400);
    await edited.rt.fs.writeFile(receiptPath(edited.project, edited.rt.path.join(edited.project.exportsDir, 'p1.png')), JSON.stringify({ fingerprint: await pageFingerprint(edited.project, 'p1'), pngHash: sha256(png), renderer: RENDER_SIGNATURE }));
    edited.document = edited.document.replace('</div>', '<p>local edit</p></div>');
    const conflict = await final(edited);
    expect(conflict.code).toBe(0);
    expect(conflict.data.cloud).toMatchObject({ state: 'conflict', next: expect.stringContaining('Ask the user') });
    expect(syncs(edited).every((call) => call.json!.force !== true)).toBe(true);
  });

  it('the account\'s switch is off: paused, with the page that has the switch, and nothing sent', async () => {
    const scene = await delivered();
    scene.stub.me = { ...ME, cloudSync: { enabled: false } };
    const { code, data } = await final(scene);
    expect(code).toBe(0);
    expect(data.cloud).toEqual({ state: 'paused', manageUrl: MANAGE });
    expect(syncs(scene)).toHaveLength(0);
    expect(scene.stub.calls('POST', '/uploads')).toHaveLength(0);
  });

  it('no account: nothing about the cloud in the JSON, and no request at all', async () => {
    const scene = await delivered({ env: { POPOST_API_KEY: '' } });
    const { code, data } = await final(scene);
    expect(code).toBe(0);
    expect(data).not.toHaveProperty('cloud');
    expect(scene.stub.requests).toHaveLength(0);
  });

  it('a host with its own editor keeps the project itself: nothing is sent with the credential it passes', async () => {
    const scene = await delivered();
    const hosted = { ...scene.rt, editorHost: { id: 'web', present: async () => ({}) } };
    const { code, data } = await cli(hosted, 'export', '--dir', 'P', '--page', 'all', '--final');
    expect(code).toBe(0);
    expect(data).toMatchObject({ ok: true, exported: expect.stringContaining('all.zip') });
    expect(data).not.toHaveProperty('cloud');
    expect(scene.stub.requests).toHaveLength(0);
  });

  it('--cloud off sends nothing, and so does an export that is not the final one', async () => {
    const scene = await delivered();
    const off = await final(scene, '--cloud', 'off');
    expect(off.code).toBe(0);
    expect(off.data).not.toHaveProperty('cloud');
    const draft = await cli(scene.rt, 'export', '--dir', 'P', '--page', 'all');
    expect(draft.data).not.toHaveProperty('cloud');
    expect(scene.stub.requests).toHaveLength(0);
    expect((await final(scene, '--cloud', 'maybe')).code).toBe(2);
  });
});
