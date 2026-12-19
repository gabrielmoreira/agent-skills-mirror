import { createPublicKey, verify } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { deviceLocation, deviceTokenProvider, login, parseDeviceGrant } from '../src/device-login';
import { createTestRuntime } from '../src/testing/memory';

const base = 'https://example.test/api/open/v1';
const response = (data: unknown) => Response.json({ success: true, data });
describe('browser login', () => {
  it('opens the desktop browser once and keeps the same code on resume', async () => {
    const rt = createTestRuntime({ homeDir: '/test', fetchHandler: async (request) => {
      if (request.url.endsWith('/start')) return response({ userCode: 'BBBB-2222', deviceCode: 'device-id', expiresIn: 600, interval: 1 });
      if (request.url.endsWith('/access')) return new Response('', { status: 401 });
      return response({ status: 'pending' });
    } });
    const openExternal = vi.fn(async () => true);
    await login({ ...rt, openExternal }, base, false, true);
    await login({ ...rt, openExternal }, base, false, true);
    expect(openExternal).toHaveBeenCalledExactlyOnceWith('https://example.test/workspace/device');
    expect(rt.stdoutText()).toContain('"opened": true');
    expect(rt.stdoutText()).toContain('Do not open it in the Agent sidebar');
  });
  it('can recover a failed browser launch without creating another device request', async () => {
    let starts = 0;
    const rt = createTestRuntime({ homeDir: '/test', fetchHandler: async (request) => {
      if (request.url.endsWith('/start')) { starts++; return response({ userCode: 'BBBB-2222', deviceCode: 'device-id', expiresIn: 600, interval: 1 }); }
      if (request.url.endsWith('/access')) return new Response('', { status: 401 });
      return response({ status: 'pending' });
    } });
    const openExternal = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    await login({ ...rt, openExternal }, base, false, true);
    await login({ ...rt, openExternal }, base, false, true);
    expect(starts).toBe(1);
    expect(openExternal).toHaveBeenCalledTimes(2);
    expect(rt.stdoutText()).toContain('"opened": false');
    expect(rt.stdoutText()).toContain('"opened": true');
  });
  it('respects explicit no-open without marking the browser as opened', async () => {
    const rt = createTestRuntime({ homeDir: '/test', fetchHandler: async (request) => response(request.url.endsWith('/start')
      ? { userCode: 'BBBB-2222', deviceCode: 'device-id', expiresIn: 600, interval: 1 } : { status: 'pending' }) });
    const openExternal = vi.fn(async () => true);
    await login({ ...rt, openExternal }, base, true, true);
    expect(openExternal).not.toHaveBeenCalled();
    expect(rt.stdoutText()).toContain('"automatic": false');
  });
  it('resumes the same browser approval across short-lived Agent commands, even after code expiry', async () => {
    let starts = 0;
    let approved = false;
    const rt = createTestRuntime({ homeDir: '/test', fetchHandler: async (request) => {
      if (request.url.endsWith('/start')) {
        starts++;
        return response({ userCode: 'BBBB-2222', deviceCode: 'device-id', expiresIn: 600, interval: 1 });
      }
      if (request.url.endsWith('/access')) return approved
        ? response({ accessToken: 'pat_device_' + 'a'.repeat(43), expiresIn: 900 })
        : Response.json({ success: false }, { status: 401 });
      if (request.url.endsWith('/poll')) return response({ status: 'pending' });
      return response({ user: { name: 'Recovered account' } });
    } });
    await login(rt, base, true, true);
    const file = deviceLocation(rt)!;
    const pending = JSON.parse(await rt.fs.readText(file + '.pending'));
    expect(await rt.fs.stat(file)).toBeNull();
    await login(rt, base, true, true);
    expect(starts).toBe(1);
    approved = true;
    await rt.fs.writeFile(file + '.pending', JSON.stringify({ ...pending, expiresAt: Date.now() - 1 }));
    await login(rt, base, true, true);
    expect(starts).toBe(1);
    expect(parseDeviceGrant(await rt.fs.readText(file)).publicKey).toBe(pending.publicKey);
    expect(await rt.fs.stat(file + '.pending')).toBeNull();
    for (const secret of [pending.privateKey, pending.deviceCode]) expect(rt.stdoutText()).not.toContain(secret);
  });

  it('retains the signing key after a network failure and refuses to send it to another site', async () => {
    const rt = createTestRuntime({ homeDir: '/test', fetchHandler: async (request) => {
      if (request.url.endsWith('/start')) return response({ userCode: 'BBBB-2222', deviceCode: 'device-id', expiresIn: 600, interval: 1 });
      throw new TypeError('fetch failed');
    } });
    await expect(login(rt, base, true, true)).rejects.toThrow('request is saved');
    expect(await rt.fs.stat(deviceLocation(rt)! + '.pending')).not.toBeNull();
    await expect(login(rt, 'https://other.test/api/open/v1', true, true)).rejects.toThrow('another site');
  });

  it('continues polling after a transient service failure', async () => {
    let polls = 0;
    const rt = createTestRuntime({ homeDir: '/test', sleep: async () => {}, fetchHandler: async (request) => {
      if (request.url.endsWith('/start')) return response({ userCode: 'BBBB-2222', deviceCode: 'device-id', expiresIn: 600, interval: 1 });
      if (request.url.endsWith('/poll')) return ++polls === 1 ? new Response('', { status: 503 }) : response({ status: 'approved' });
      if (request.url.endsWith('/access')) return response({ accessToken: 'pat_device_' + 'a'.repeat(43), expiresIn: 900 });
      return response({ user: { name: 'Test account' } });
    } });
    await login(rt, base, true);
    expect(polls).toBe(2);
  });
  it('stores only a verified grant, signs renewals and keeps credentials out of agent output', async () => {
    let key = '';
    let issued = 0;
    const token = 'pat_device_' + 'a'.repeat(43);
    const rt = createTestRuntime({
      homeDir: '/test',
      env: { POPOST_AGENT_PROFILE: 'codex' },
      sleep: async () => {},
      fetchHandler: async (request) => {
        const route = new URL(request.url).pathname;
        if (route === '/api/device/start') {
          key = (await request.json()).publicKey;
          return response({ userCode: 'BBBB-2222', deviceCode: 'device-id', expiresIn: 600, interval: 1 });
        }
        if (route === '/api/device/poll') return response({ status: 'approved' });
        if (route === '/api/device/access') {
          const p = await request.json();
          const bytes = ['device-access-v1', p.deviceCode, key, p.time, p.nonce].join('\n');
          expect(
            verify(
              null,
              Buffer.from(bytes),
              createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: key }, format: 'jwk' }),
              Buffer.from(p.signature, 'base64url'),
            ),
          ).toBe(true);
          issued++;
          return response({ accessToken: token, expiresIn: 900 });
        }
        expect(route).toBe('/api/open/v1/me');
        expect(request.headers.get('authorization')).toBe('Bearer ' + token);
        return response({ user: { name: 'Test account' } });
      },
    });
    await login(rt, base, true);
    const grant = parseDeviceGrant(await rt.fs.readText(deviceLocation(rt)!));
    const output = rt.stdoutText();
    expect(output).toContain('BBBB-2222');
    expect(output).toContain('Test account');
    for (const secret of [grant.privateKey, token, grant.deviceCode]) expect(output).not.toContain(secret);
    const nextSession = deviceTokenProvider(grant, rt.fetch);
    await Promise.all([nextSession(base), nextSession(base)]);
    expect(issued).toBe(2);
    await expect(nextSession('https://another.example/api/open/v1')).rejects.toThrow('another site');
    expect(deviceLocation({ ...rt, env: { POPOST_AGENT_PROFILE: 'claude-code' } })).not.toBe(deviceLocation(rt));
  });
  it('leaves no stored connection when the user declines', async () => {
    const rt = createTestRuntime({
      homeDir: '/test',
      sleep: async () => {},
      fetchHandler: async (request) =>
        response(
          request.url.endsWith('/start')
            ? { userCode: 'BBBB-2222', deviceCode: 'device-id', expiresIn: 600, interval: 1 }
            : { status: 'denied' },
        ),
    });
    await expect(login(rt, base, true)).rejects.toThrow('declined');
    expect(await rt.fs.stat(deviceLocation(rt)!)).toBeNull();
  });
});
