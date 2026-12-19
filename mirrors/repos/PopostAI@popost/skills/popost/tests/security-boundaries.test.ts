import { mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createNodeRuntime } from '../src/node-runtime';
import { readProjectFile } from '../src/render/offline';
import { originAllowed } from '../src/editor/request-security';
import { cloudEditor, deviceEditor } from './cloud-helpers';
import { bodyJson, editorFixture, get, ORIGIN, post, PORT } from './editor-helpers';

describe('local editor security boundaries', () => {
  it('rejects rebound hosts on reads and writes, including a matching Origin', async () => {
    const { rt, state } = await editorFixture();
    const headers = { host: `foreign.example:${PORT}`, origin: `http://foreign.example:${PORT}` };
    for (const route of ['/api/project', '/editor.html', '/pages/p1.html'])
      expect((await get(rt, state, route, { headers })).status).toBe(403);
    expect((await post(rt, state, '/api/project', {}, headers)).status).toBe(403);
    expect(originAllowed({ host: `localhost:${PORT}`, origin: `https://localhost:${PORT}` }, PORT)).toBe(false);
    expect(originAllowed({ host: `localhost:${PORT}`, origin: `http://localhost:${PORT}` }, PORT)).toBe(true);
  });

  it('sandboxes raw HTML and SVG without restricting trusted editor scripts', async () => {
    const { rt, state } = await editorFixture();
    for (const file of ['evil.html', 'evil.svg']) {
      await rt.fs.writeFile(`${state.root}/${file}`, '<script>fetch("/api/project")</script>');
      const response = await get(rt, state, `/${file}`);
      expect(response.status).toBe(200);
      expect(response.headers['Content-Security-Policy']).toContain('sandbox;');
      expect(response.headers['Content-Security-Policy']).not.toContain('allow-scripts');
      expect(response.headers['X-Content-Type-Options']).toBe('nosniff');
    }
    expect((await get(rt, state, '/_editor/assets/app.js')).headers['Content-Security-Policy']).toBeUndefined();
  });

  it('rejects file and directory symlinks escaping the real project root', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'editor-boundary-'));
    try {
      const root = path.join(dir, 'project');
      await mkdir(root);
      await mkdir(path.join(dir, 'outside'));
      await writeFile(path.join(dir, 'outside', 'marker.txt'), 'private marker');
      await symlink(path.join(dir, 'outside', 'marker.txt'), path.join(root, 'file.txt'));
      await symlink(path.join(dir, 'outside'), path.join(root, 'dir'));
      await writeFile(path.join(root, 'safe.txt'), 'safe');
      const rt = createNodeRuntime();
      expect(await readProjectFile(rt, root, '/file.txt')).toBeNull();
      expect(await readProjectFile(rt, root, '/dir/marker.txt')).toBeNull();
      expect(new TextDecoder().decode((await readProjectFile(rt, root, '/safe.txt'))?.data)).toBe('safe');
      // A symlink to the project itself is valid, including platforms where /tmp is a symlink.
      await symlink(root, path.join(dir, 'alias'));
      expect(await readProjectFile(rt, path.join(dir, 'alias'), '/safe.txt')).not.toBeNull();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe('cloud save boundaries', () => {
  it('rejects rebound hosts on every cloud route, and a rejected request does not end a waiting connection', async () => {
    const e = await deviceEditor();
    const { rt, state } = e;
    expect((await post(rt, state, '/api/cloud/start', {})).status).toBe(200);
    const headers = { host: `foreign.example:${PORT}`, origin: `http://foreign.example:${PORT}` };
    expect((await get(rt, state, '/api/cloud/status', { headers })).status).toBe(403);
    for (const route of ['/api/cloud/start', '/api/cloud/push']) expect((await post(rt, state, route, {}, headers)).status).toBe(403);
    expect(bodyJson(await get(rt, state, '/api/cloud/status')).state).toBe('waiting');
    expect(e.site.starts).toBe(1);
    state.cloud.dispose();
  });

  it('starting a connection is a write: a cross-site page cannot make the editor ask the site for a code', async () => {
    const e = await deviceEditor();
    expect((await post(e.rt, e.state, '/api/cloud/start', {}, {})).status).toBe(403);
    expect((await post(e.rt, e.state, '/api/cloud/start', {}, { origin: 'https://evil.test' })).status).toBe(403);
    expect(e.site.starts).toBe(0);
    expect(await e.rt.fs.stat(`${e.grantFile}.pending`)).toBeNull();
  });

  it('the writing cloud routes still require a same-origin Origin header', async () => {
    const { rt, state } = await cloudEditor({ env: { POPOST_API_KEY: '' } });
    for (const route of ['/api/cloud/start', '/api/cloud/push']) {
      expect((await post(rt, state, route, {}, {})).status, `${route} without Origin`).toBe(403);
      expect((await post(rt, state, route, {}, { origin: 'https://evil.test' })).status, `${route} cross-site`).toBe(403);
      expect((await post(rt, state, route, {}, { origin: ORIGIN })).status, `${route} same origin`).not.toBe(403);
    }
  });

  it('the cloud routes accept only their own method', async () => {
    const { rt, state } = await cloudEditor({ env: { POPOST_API_KEY: '' } });
    expect((await get(rt, state, '/api/cloud/start')).status).toBe(404);
    expect((await get(rt, state, '/api/cloud/push')).status).toBe(404);
    expect((await post(rt, state, '/api/cloud/status', {})).status).toBe(404);
    // the callback of the removed one-project upload login answers nothing on either method
    expect((await post(rt, state, '/api/cloud/callback', {})).status).toBe(404);
    expect((await get(rt, state, '/api/cloud/callback')).status).toBe(404);
  });
});
