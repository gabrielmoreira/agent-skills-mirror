import { beforeEach, describe, expect, test, vi } from 'vitest';
import { corpusSourcePages, readCorpus } from '@/lib/docs-corpus.test-helper';
import { markdownHandlerForPage } from '@/lib/markdown-routes';
import { MARKETING_MARKDOWN_PAGES } from '@/lib/marketing-markdown-pages';

const pages = corpusSourcePages(await readCorpus());
vi.doMock('@/lib/source', () => ({ source: { getPages: () => pages } }));

const { GET, revalidate } = await import('./route.ts');

const FEED = [
  '<rss version="2.0"><channel>',
  '<item><title><![CDATA[Keeping you and your agents in check with markdownlint]]></title>',
  '<link>https://openknowledge.com/blog/markdownlint-support</link>',
  '<description><![CDATA[Native markdownlint support in Open Knowledge.]]></description></item>',
  '</channel></rss>',
].join('\n');

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(FEED)),
  );
  return () => vi.unstubAllGlobals();
});

async function body(): Promise<string> {
  return (await GET()).text();
}

function listedUrls(text: string): string[] {
  return [...text.matchAll(/^- \[(?:\\.|[^\]\\])*]\(([^)]+)\)/gm)].map((match) => match[1]);
}

describe('GET /llms.txt', () => {
  test('serves markdown the edge can cache', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
    expect(res.headers.get('cache-control')).toMatch(/\bs-maxage=\d+/);
  });

  test('refreshes hourly, since the blog it lists is published elsewhere', () => {
    expect(revalidate).toBe(3600);
  });

  test('lists the docs corpus and changelog once without requesting release data', async () => {
    const docsSection = (await body()).split('## Blog')[0];
    expect(listedUrls(docsSection)).toHaveLength(pages.length + 1);
    expect(docsSection).toContain('- [Changelog](https://openknowledge.com/docs/changelog.md)');
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith('https://openknowledge.com/blog/rss.xml', expect.anything());
    expect(pages.length).toBeGreaterThan(50);
  });

  test('links the Markdown rendition of every docs page', async () => {
    const listed = new Set(listedUrls(await body()));
    for (const page of pages) {
      expect(listed).toContain(`https://openknowledge.com${page.url}.md`);
    }
  });

  test('names each docs page by its own title', async () => {
    const quickstart = pages.find((page) => page.url === '/docs/get-started/quickstart');
    expect(quickstart).toBeDefined();
    expect(await body()).toContain(
      `- [${quickstart?.data.title}](https://openknowledge.com/docs/get-started/quickstart.md)`,
    );
  });

  test('covers the marketing zone the docs app cannot enumerate', async () => {
    const listed = new Set(listedUrls(await body()));
    for (const page of MARKETING_MARKDOWN_PAGES) {
      expect(listed).toContain(`https://openknowledge.com${page.path}`);
    }
  });

  test('lists the blog posts the marketing zone reported, under their own titles', async () => {
    expect(await body()).toContain(
      '- [Keeping you and your agents in check with markdownlint]' +
        '(https://openknowledge.com/blog/markdownlint-support.md): ' +
        'Native markdownlint support in Open Knowledge.',
    );
  });

  test('only lists canonical posts from a mixed feed', async ({ onTestFinished }) => {
    const invalid = [
      'https://docs-git-test.vercel.app/blog/preview',
      'https://docs.preview.inkeep.com/blog/preview',
      'https://openknowledge.com/blog/undefined',
      'https://openknowledge.com/blog/',
      'https://openknowledge.com/blog/../post',
      'https://openknowledge.com/blog/a%2Fb',
      'https://openknowledge.com/blog/why?draft',
      'https://openknowledge.com/blog/broken#fragment',
    ];
    const items = invalid.map((url) => `<item><title>Draft</title><link>${url}</link></item>`);
    const feed = FEED.replace('</channel>', `${items.join('')}</channel>`);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    onTestFinished(() => warn.mockRestore());
    vi.stubGlobal('fetch', async () => new Response(feed));

    const blog = (await body()).split('## Blog')[1].split('## Product')[0];
    expect(listedUrls(blog)).toEqual([
      'https://openknowledge.com/blog.md',
      'https://openknowledge.com/blog/markdownlint-support.md',
    ]);
  });

  test('keeps its own promise that every page it names negotiates Markdown', async () => {
    const docsPages = [...(await body()).matchAll(/^- \[(?:\\.|[^\]\\])*]\((\S+)\.md\)/gm)]
      .map((match) => match[1].replace('https://openknowledge.com', ''))
      .filter((path) => path.startsWith('/docs/'));

    expect(
      docsPages.length,
      'no docs entries found; this check is reading nothing',
    ).toBeGreaterThan(10);
    expect(docsPages.filter((path) => markdownHandlerForPage(path) === null)).toEqual([]);
  });

  test('holds the llms.txt shape: title, summary, then named sections', async () => {
    const text = await body();
    expect(text.startsWith('# OpenKnowledge\n\n> ')).toBe(true);
    expect([...text.matchAll(/^## (.+)$/gm)].map((match) => match[1])).toEqual([
      'Docs',
      'Blog',
      'Product',
    ]);
  });

  test('every link is absolute and resolves to a Markdown rendition', async () => {
    const urls = listedUrls(await body());
    expect(urls.length).toBeGreaterThan(50);
    for (const url of urls) {
      expect(url).toMatch(/^https:\/\/openknowledge\.com\/[^\s]*\.md$/);
    }
    expect(urls).toEqual([...new Set(urls)]);
  });
});
