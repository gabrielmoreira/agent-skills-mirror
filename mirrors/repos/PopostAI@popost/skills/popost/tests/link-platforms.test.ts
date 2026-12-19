import { describe, expect, it } from 'vitest';
import { cli, err, newScene, ok } from './image-helpers';

const LIVE = [
  { id: 'tiktok', name: 'TikTok', video: true },
  { id: 'douyin', name: 'Douyin', video: true },
  { id: 'youtube', name: 'YouTube', video: false },
  { id: 'pinterest', name: 'Pinterest', video: true },
];

describe('popost link platforms', () => {
  it('reads the live list from popost.ai without an account, so a platform added or removed there is what it says', async () => {
    const t = await newScene({ env: { POPOST_API_KEY: '', POPOST_PROVIDER_CONFIG: '/work/no-config.json', POPOST_LANG: 'zh' } });
    t.stub.set('GET', '/links/platforms', ok({ platforms: LIVE }));
    const r = await cli(t.rt, 'link', 'platforms');
    expect(r.code).toBe(0);
    expect(r.data).toMatchObject({ ok: true, platforms: LIVE, coverOnly: 'YouTube' });
    // Known platforms in the user's language; one this CLI does not know yet keeps popost.ai's name.
    expect(r.data.text).toBe('TikTok、抖音、YouTube和Pinterest');
    expect(t.stub.requests).toHaveLength(1);
    expect(t.stub.requests[0]!.headers.authorization).toBeUndefined();
  });

  it('has no coverOnly note when every platform brings the video file', async () => {
    const t = await newScene({ env: { POPOST_API_KEY: '', POPOST_PROVIDER_CONFIG: '/work/no-config.json' } });
    const all = LIVE.map((p) => ({ ...p, video: true }));
    t.stub.set('GET', '/links/platforms', ok({ platforms: all }));
    const r = await cli(t.rt, 'link', 'platforms');
    expect(r.code).toBe(0);
    expect(r.data).toMatchObject({ ok: true, platforms: all });
    expect(r.data).not.toHaveProperty('coverOnly');
    expect(r.data.next).not.toContain('coverOnly');
  });

  it('says the live list could not be read and offers its own list as possibly out of date, never as the answer', async () => {
    const t = await newScene({ env: { POPOST_PROVIDER_CONFIG: '/work/no-config.json' } });
    t.stub.set('GET', '/links/platforms', err(404, 'NOT_FOUND'));
    const r = await cli(t.rt, 'link', 'platforms');
    expect(r.code).toBe(1);
    expect(r.data).toMatchObject({ ok: false, known: expect.stringContaining('Xiaohongshu') });
    expect(r.data.next).toContain('out of date');
  });
});
