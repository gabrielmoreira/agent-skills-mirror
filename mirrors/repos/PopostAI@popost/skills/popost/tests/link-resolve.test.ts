/**
 * Share links resolved on the user's machine (providers/link-resolve.ts): `link parse` / `inspiration add` follow the
 * redirects of a share link (Reddit, X, Weibo, Bilibili, LinkedIn, Lemon8) with the runtime's fetch and submit the post
 * link it leads to. The site is a fake fetch; the platform is the in-memory fake of the open API.
 */
import { describe, expect, it } from 'vitest';
import type { FetchHandler } from '../src/testing/memory';
import { htmlRedirectTarget } from '../src/providers/link-resolve';
import { cli, err, newScene, ok, BASE_URL } from './image-helpers';

const SHARE = 'https://www.reddit.com/r/aww/s/8f7eKqYppb';
const POST = 'https://www.reddit.com/r/aww/comments/1yaynge/a_title/';
const TASK = '5f0c9a1e-3b7d-4c52-9a41-2d6e8f7b1c03';
const CONFIRM = ['--confirm', '--max-credits', '9'];

type Site = (request: Request) => Response;
const redirect = (location: string): Response => new Response(null, { status: 301, headers: { location } });

/** The platform fake plus `site` for every request that is not the platform's; records the site's requests. */
const scene = async (site: Site) => {
  const hops: Request[] = [];
  const s = await newScene({
    env: { POPOST_PROVIDER_CONFIG: '/work/no-config.json' },
    fetchHandler:
      (stub): FetchHandler =>
      (request) => {
        if (request.url.startsWith(BASE_URL)) return stub.fetch(request);
        hops.push(request);
        return site(request);
      },
  });
  const failed = { id: TASK, status: 'failed', created: true, chargedCredits: 0, createdAt: '2026-12-03T00:00:00Z', updatedAt: '2026-12-03T00:00:01Z', error: { code: 'LINK_UNSUPPORTED', message: 'open it in your browser and paste the full address' } };
  s.stub.set('POST', '/links/parse', () => ok({ task: { ...failed, status: 'pending', error: undefined } }));
  s.stub.set('GET', '/links/parse', (req) => (req.query.id === TASK ? ok({ task: failed }) : err(404, 'LINK_IMPORT_NOT_FOUND', 'unknown')));
  const rt = { ...s.rt, sleep: async () => undefined };
  const submittedUrls = (): unknown[] => s.stub.calls('POST', '/links/parse').map((call) => call.json?.url);
  return { ...s, rt, hops, submittedUrls };
};

describe('a Reddit share link in link parse / inspiration add', () => {
  it('resolves and submits the canonical link', async () => {
    const t = await scene(() => redirect(`${POST}?share_id=abc&utm_source=share&utm_medium=web`));
    const { data } = await cli(t.rt, 'link', 'parse', SHARE, ...CONFIRM);
    expect(t.submittedUrls()).toEqual([POST]);
    expect(data.resolvedUrl).toBe(POST);
    expect(t.hops).toHaveLength(1);
    const hop = t.hops[0]!;
    expect(hop.url).toBe(SHARE);
    expect(hop.redirect).toBe('manual');
    expect(hop.headers.get('user-agent')).toBeTruthy();
    expect(hop.headers.get('cookie')).toBeNull();
    expect(hop.headers.get('authorization')).toBeNull();

    const library = await scene(() => redirect('/user/someone/comments/1y97aoz/'));
    const added = await cli(library.rt, 'inspiration', 'add', 'http://old.reddit.com/u/someone/s/agwdmFCKwP', ...CONFIRM);
    expect(library.hops[0]!.url).toBe('https://old.reddit.com/u/someone/s/agwdmFCKwP');
    expect(library.submittedUrls()).toEqual(['https://old.reddit.com/user/someone/comments/1y97aoz/']);
    expect(added.data.resolvedUrl).toBe('https://old.reddit.com/user/someone/comments/1y97aoz/');
  });

  it('a refused hop falls back to the original', async () => {
    for (const site of [() => new Response('blocked', { status: 403 }), () => { throw new TypeError('fetch failed'); }, () => new Response('home', { status: 200 })] as Site[]) {
      const t = await scene(site);
      const { code, data } = await cli(t.rt, 'link', 'parse', SHARE, ...CONFIRM);
      expect(t.submittedUrls()).toEqual([SHARE]);
      expect(data).not.toHaveProperty('resolvedUrl');
      // the platform's own answer then applies
      expect(code).toBe(1);
      expect(data).toMatchObject({ ok: false, code: 'LINK_UNSUPPORTED', error: 'open it in your browser and paste the full address' });
    }
  });

  it('a redirect to a foreign host is not followed', async () => {
    const t = await scene((request) => (request.url === SHARE ? redirect('https://evil.example/r/aww/comments/1yaynge/') : redirect(POST)));
    const { data } = await cli(t.rt, 'link', 'parse', SHARE, ...CONFIRM);
    expect(t.hops.map((hop) => hop.url)).toEqual([SHARE]);
    expect(t.submittedUrls()).toEqual([SHARE]);
    expect(data).not.toHaveProperty('resolvedUrl');

    const plain = await scene(() => redirect('http://www.reddit.com/r/aww/comments/1yaynge/'));
    await cli(plain.rt, 'link', 'parse', SHARE, ...CONFIRM);
    expect(plain.hops).toHaveLength(1);
    expect(plain.submittedUrls()).toEqual([SHARE]);
  });

  it('stops after five redirects that never reach a post', async () => {
    const t = await scene(() => redirect('https://www.reddit.com/r/aww/'));
    await cli(t.rt, 'link', 'parse', SHARE, ...CONFIRM);
    expect(t.hops).toHaveLength(5);
    expect(t.submittedUrls()).toEqual([SHARE]);
  });

  it('--dry-run shows the resolved link without sending', async () => {
    const t = await scene(() => redirect(POST));
    const { code, data } = await cli(t.rt, 'link', 'parse', SHARE, '--dry-run');
    expect(code).toBe(0);
    expect(data).toMatchObject({ ok: true, dryRun: true, resolvedUrl: POST, request: { body: { url: POST } } });
    expect(t.stub.requests).toEqual([]);
  });

  it('asks the site nothing for a link that is not a share link, or before the fee is authorized', async () => {
    const t = await scene(() => redirect(POST));
    await cli(t.rt, 'link', 'parse', POST, ...CONFIRM);
    await cli(t.rt, 'link', 'parse', 'https://v.redd.it/5jc29dfuyr4i1', ...CONFIRM);
    expect(t.submittedUrls()).toEqual([POST, 'https://v.redd.it/5jc29dfuyr4i1']);
    const unconfirmed = await cli(t.rt, 'link', 'parse', SHARE);
    expect(unconfirmed.code).toBe(2);
    expect(t.hops).toHaveLength(0);
  });
});

interface Case {
  readonly platform: string;
  readonly share: string;
  /** Where the site redirects the share link, tracking parameters included. */
  readonly target: string;
  /** What is submitted instead. */
  readonly post: string;
  /** A host of the same site the walk may pass through. */
  readonly via: string;
  /** Links that already name their post: submitted as they are, nothing requested. */
  readonly untouched: readonly string[];
}

const CASES: readonly Case[] = [
  {
    platform: 'reddit',
    share: SHARE,
    target: `${POST}?share_id=abc&utm_source=share`,
    post: POST,
    via: 'https://old.reddit.com/over18',
    untouched: [POST, 'https://redd.it/1yaynge'],
  },
  {
    platform: 'x',
    share: 'https://t.co/DTc4cHspt8',
    target: 'https://twitter.com/NASA/status/1863000000000000001/photo/1?s=20&t=abc',
    post: 'https://x.com/NASA/status/1863000000000000001',
    via: 'https://x.com/i/redirect',
    untouched: ['https://x.com/NASA/status/1863000000000000001', 'https://twitter.com/i/web/status/1863000000000000001'],
  },
  {
    platform: 'weibo',
    share: 'https://t.cn/A6qHeVlf',
    target: 'https://weibo.com/5819018196/OCT5GxFOU?refer_flag=1001030103_&type=comment',
    post: 'https://weibo.com/5819018196/OCT5GxFOU',
    via: 'https://passport.weibo.com/visitor',
    untouched: ['https://weibo.com/5819018196/OCT5GxFOU', 'https://m.weibo.cn/detail/5092682368025584'],
  },
  {
    platform: 'bilibili',
    share: 'https://b23.tv/AbCd123',
    target: 'https://www.bilibili.com/video/BV1GJ411x7h7/?share_source=copy_web&vd_source=abc',
    post: 'https://www.bilibili.com/video/BV1GJ411x7h7',
    via: 'https://m.bilibili.com/redirect',
    untouched: ['https://www.bilibili.com/video/BV1GJ411x7h7', 'https://b23.tv/BV1GJ411x7h7', 'https://b23.tv/av170001'],
  },
  {
    platform: 'linkedin',
    share: 'https://lnkd.in/gJ4pUZ7',
    target: 'https://www.linkedin.com/posts/creator_document-activity-7529220987423182848-abcd?utm_source=share&utm_medium=member_desktop',
    post: 'https://www.linkedin.com/posts/creator_document-activity-7529220987423182848-abcd',
    via: 'https://www.linkedin.com/redir/redirect',
    untouched: ['https://www.linkedin.com/posts/creator_document-activity-7529220987423182848-abcd'],
  },
  {
    platform: 'lemon8',
    share: 'https://v.lemon8-app.com/al/OgTtgvsFsr',
    target: 'https://www.lemon8-app.com/@creator/7581476112027484686?region=us&share_platform=copy',
    post: 'https://www.lemon8-app.com/@creator/7581476112027484686',
    via: 'https://www.lemon8-app.com/redirect',
    untouched: ['https://www.lemon8-app.com/@creator/7581476112027484686'],
  },
];

const page = (body: string): Response => new Response(body, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
/** What t.co answers a browser: a meta refresh inside noscript and a location.replace with escaped slashes. */
const refreshPage = (target: string): Response =>
  page(
    `<head><noscript><META http-equiv="refresh" content="0;URL=${target.replace(/&/g, '&amp;')}"></noscript><title>${target}</title></head>` +
      `<script>window.opener = null; location.replace(${JSON.stringify(target).replace(/\//g, '\\/')})</script>`,
  );

describe.each(CASES)('a $platform share link', (item) => {
  it('follows a chain of 3xx redirects on the site and submits the post link', async () => {
    const t = await scene((request) => (request.url === item.share ? redirect(item.via) : redirect(item.target)));
    const { data } = await cli(t.rt, 'link', 'parse', item.share, ...CONFIRM);
    expect(t.hops.map((hop) => hop.url)).toEqual([item.share, item.via]);
    expect(t.submittedUrls()).toEqual([item.post]);
    expect(data.resolvedUrl).toBe(item.post);
    for (const hop of t.hops) {
      expect(hop.redirect).toBe('manual');
      expect(hop.headers.get('user-agent')).toBeTruthy();
      expect(hop.headers.get('cookie')).toBeNull();
      expect(hop.headers.get('authorization')).toBeNull();
    }
  });

  it('follows a page that stands for a redirect (meta refresh, location.replace)', async () => {
    const meta = await scene(() => refreshPage(item.target));
    const { data } = await cli(meta.rt, 'inspiration', 'add', item.share.replace('https://', 'http://'), ...CONFIRM);
    expect(meta.hops.map((hop) => hop.url)).toEqual([item.share]);
    expect(meta.submittedUrls()).toEqual([item.post]);
    expect(data.resolvedUrl).toBe(item.post);

    const js = await scene(() => page(`<script>location.replace(${JSON.stringify(item.target)})</script>`));
    await cli(js.rt, 'link', 'parse', item.share, ...CONFIRM);
    expect(js.submittedUrls()).toEqual([item.post]);
  });

  it('never follows a redirect or a page to a foreign host or to plain http', async () => {
    const foreign = new URL(item.target);
    foreign.hostname = 'evil.example';
    for (const site of [() => redirect(foreign.href), () => refreshPage(foreign.href), () => redirect(item.target.replace('https://', 'http://'))] as Site[]) {
      const t = await scene((request) => (request.url === item.share ? site(request) : redirect(item.target)));
      const { data } = await cli(t.rt, 'link', 'parse', item.share, ...CONFIRM);
      expect(t.hops.map((hop) => hop.url)).toEqual([item.share]);
      expect(t.submittedUrls()).toEqual([item.share]);
      expect(data).not.toHaveProperty('resolvedUrl');
    }
  });

  it('falls back to the original link when the walk fails', async () => {
    const sites: Site[] = [
      () => new Response('blocked', { status: 403 }),
      () => new Response('gone', { status: 404 }),
      () => { throw new TypeError('fetch failed'); },
      () => page('<html><body>a page with no redirect</body></html>'),
      () => page(`${' '.repeat(64 * 1024)}<meta http-equiv="refresh" content="0;URL=${item.target}">`),
      () => new Response(`<meta http-equiv="refresh" content="0;URL=${item.target}">`, { status: 200, headers: { 'content-type': 'application/json' } }),
    ];
    for (const site of sites) {
      const t = await scene(site);
      const { code, data } = await cli(t.rt, 'link', 'parse', item.share, ...CONFIRM);
      expect(t.hops).toHaveLength(1);
      expect(t.submittedUrls()).toEqual([item.share]);
      expect(data).not.toHaveProperty('resolvedUrl');
      // the platform's own answer then applies
      expect(code).toBe(1);
      expect(data).toMatchObject({ ok: false, code: 'LINK_UNSUPPORTED' });
    }
  });

  it('gives up after five hops', async () => {
    const t = await scene(() => redirect(item.via));
    await cli(t.rt, 'link', 'parse', item.share, ...CONFIRM);
    expect(t.hops).toHaveLength(5);
    expect(t.submittedUrls()).toEqual([item.share]);
  });

  it('does not touch a link that already names its post', async () => {
    const t = await scene(() => redirect(item.target));
    for (const link of item.untouched) await cli(t.rt, 'link', 'parse', link, ...CONFIRM);
    expect(t.hops).toHaveLength(0);
    expect(t.submittedUrls()).toEqual([...item.untouched]);
  });

  it('asks the site nothing before the fee is authorized; --dry-run resolves without contacting the platform', async () => {
    const t = await scene(() => redirect(item.target));
    const unconfirmed = await cli(t.rt, 'link', 'parse', item.share);
    expect(unconfirmed.code).toBe(2);
    expect(t.hops).toHaveLength(0);
    const { code, data } = await cli(t.rt, 'link', 'parse', item.share, '--dry-run');
    expect(code).toBe(0);
    expect(data).toMatchObject({ ok: true, dryRun: true, resolvedUrl: item.post, request: { body: { url: item.post } } });
    expect(t.stub.requests).toEqual([]);
  });
});

describe('share links of other shapes', () => {
  it('a t.co link that leads to another site is submitted as it is', async () => {
    const t = await scene(() => redirect('https://go.nasa.gov/3X5ccG6'));
    await cli(t.rt, 'link', 'parse', 'https://t.co/DTc4cHspt8', ...CONFIRM);
    expect(t.hops).toHaveLength(1);
    expect(t.submittedUrls()).toEqual(['https://t.co/DTc4cHspt8']);
  });

  it('resolves Bilibili mirrors and dynamics, Weibo share pages, LinkedIn feed links', async () => {
    const pairs: readonly (readonly [string, string, string])[] = [
      ['https://bili2233.cn/AbCd123', 'https://m.bilibili.com/opus/1012345678901234567?spm_id_from=333', 'https://www.bilibili.com/opus/1012345678901234567'],
      ['https://b23.tv/AbCd123', 'https://t.bilibili.com/1012345678901234567?share_source=x', 'https://www.bilibili.com/opus/1012345678901234567'],
      ['https://b23.tv/AbCd123', 'https://www.bilibili.com/video/av170001?p=1', 'https://www.bilibili.com/video/av170001'],
      ['https://t.cn/A6qHeVlf', 'https://share.api.weibo.cn/share/123,5092682368025584.html?weibo_id=5092682368025584', 'https://m.weibo.cn/detail/5092682368025584'],
      ['https://mapp.api.weibo.cn/fx/0123abcd.html', 'https://m.weibo.cn/status/5092682368025584?from=page', 'https://m.weibo.cn/status/5092682368025584'],
      ['https://lnkd.in/gJ4pUZ7', 'https://www.linkedin.com/feed/update/urn%3Ali%3Aactivity%3A7529220987423182848/?utm=1', 'https://www.linkedin.com/feed/update/urn:li:activity:7529220987423182848'],
      ['https://t.co/DTc4cHspt8', 'https://x.com/i/web/status/1863000000000000001', 'https://x.com/i/status/1863000000000000001'],
    ];
    for (const [share, target, post] of pairs) {
      const t = await scene(() => redirect(target));
      await cli(t.rt, 'link', 'parse', share, ...CONFIRM);
      expect(t.submittedUrls(), share).toEqual([post]);
    }
  });

  it('a page that is not a post on the site is not submitted (profile, home)', async () => {
    const pairs: readonly (readonly [string, string])[] = [
      ['https://t.co/DTc4cHspt8', 'https://x.com/NASA'],
      ['https://t.cn/A6qHeVlf', 'https://weibo.com/u/5819018196'],
      ['https://b23.tv/AbCd123', 'https://space.bilibili.com/123456'],
      ['https://lnkd.in/gJ4pUZ7', 'https://www.linkedin.com/company/test'],
      ['https://v.lemon8-app.com/s/OgTtgvsFsr', 'https://www.lemon8-app.com/@creator'],
    ];
    for (const [share, target] of pairs) {
      const t = await scene((request) => (request.url === share ? redirect(target) : new Response('page', { status: 200 })));
      await cli(t.rt, 'link', 'parse', share, ...CONFIRM);
      expect(t.submittedUrls(), share).toEqual([share]);
    }
  });
});

describe('htmlRedirectTarget', () => {
  it.each([
    ['<meta http-equiv="refresh" content="0; url=/next">', '/next'],
    ["<meta content='3;URL=\"https://a.example/p?x=1&amp;y=2\"' http-equiv='Refresh'>", 'https://a.example/p?x=1&y=2'],
    ['<script>location.replace("https:\\/\\/a.example\\/p?x=1\\u0026y=2")</script>', 'https://a.example/p?x=1&y=2'],
    ["<script>window.location.href = 'https://a.example/p';</script>", 'https://a.example/p'],
    ['<noscript><p>Moved <a class="b" href="https://a.example/p">here</a></p></noscript>', 'https://a.example/p'],
  ])('%s', (html, target) => {
    expect(htmlRedirectTarget(html)).toBe(target);
  });

  it.each(['', '<html><body>home</body></html>', '<meta http-equiv="refresh" content="5">', '<a href="https://a.example/p">a plain link</a>', '<script>location.replace(next)</script>'])(
    'finds nothing in %s',
    (html) => {
      expect(htmlRedirectTarget(html)).toBeNull();
    },
  );
});
