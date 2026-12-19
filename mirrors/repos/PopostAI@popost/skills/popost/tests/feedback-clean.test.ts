/** What a problem report removes before it leaves the machine (feedback/clean.ts): secrets, pictures, the home folder. */
import { describe, expect, it } from 'vitest';
import { cleanJsonl, createCleaner, environmentSecrets, isSecretName, REDACTED } from '../src/feedback/clean';

const KEY_BODY = 'A'.repeat(20) + 'b_c-' + 'Z'.repeat(19); // 43 base64url characters
const base64 = (bytes: number): string => Buffer.alloc(bytes, 7).toString('base64');
const PNG_B64 = 'iVBORw0KGgo' + base64(3000);

describe('secrets', () => {
  const clean = (text: string) => {
    const cleaner = createCleaner();
    return { text: cleaner.text(text), count: cleaner.stats.redactions };
  };

  it('removes the shapes of known tokens wherever they are', () => {
    const cases = [
      `export POPOST_API_KEY=popost_${KEY_BODY}`,
      `token pat_device_${KEY_BODY} expires`,
      'OPENAI sk-proj-abcdefghijklmnopqrstuvwxyz0123',
      'aws AKIAIOSFODNN7EXAMPLE here',
      'gh ghp_abcdefghijklmnopqrstuvwxyz0123456789 done',
      'slack xoxb-1234567890-abcdef',
      'jwt eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U',
      '-----BEGIN RSA PRIVATE KEY-----\nMIIEow\nabc\n-----END RSA PRIVATE KEY-----',
    ];
    for (const text of cases) {
      const out = clean(text);
      expect(out.text, text).toContain(REDACTED);
      expect(out.count, text).toBeGreaterThan(0);
      expect(out.text).not.toMatch(/popost_A|pat_device_A|sk-proj|AKIAIOSF|ghp_|xoxb-|eyJzdWIi|MIIEow/);
    }
  });

  it('keeps the word Bearer and the names of URL parameters and variables', () => {
    expect(clean('Authorization: Bearer abcdefghijklmnop.qrs').text).toBe(`Authorization: Bearer ${REDACTED}`);
    expect(clean('https://r2.example/x.png?X-Amz-Credential=AK%2F1&X-Amz-Signature=deadbeef&w=2').text).toBe(
      `https://r2.example/x.png?X-Amz-Credential=${REDACTED}&X-Amz-Signature=${REDACTED}&w=2`,
    );
    expect(clean('DB_PASSWORD=hunter2hunter2 other=keepme12345').text).toBe(`DB_PASSWORD=${REDACTED} other=keepme12345`);
    expect(clean('{"clientSecret": "abcd1234efgh", "title": "summer sale"}').text).toBe(`{"clientSecret": "${REDACTED}", "title": "summer sale"}`);
  });

  it('removes credentials pasted in prose or chat, with full-width punctuation too, keeping ids and code', () => {
    const pasted = 'appid：cli_a1b2c3d4e5f6a7b8，secret：Xy9AbCdEfGhIjKlMnOpQrStUvWx12345 thanks';
    expect(clean(pasted)).toEqual({ text: `appid：cli_a1b2c3d4e5f6a7b8，secret：${REDACTED} thanks`, count: 1 });
    expect(clean('应用密钥：Ab12Cd34Ef56Gh78Ij90，口令=Zz99Yy88Xx77Ww66').text).toBe(`应用密钥：${REDACTED}，口令=${REDACTED}`);
    expect(clean('my api key: k3y9A8b7C6d5E4f3 and App Secret = q1w2e3r4t5y6u7i8').text).toBe(`my api key: ${REDACTED} and App Secret = ${REDACTED}`);
    expect(clean('POPOST_API_KEY＝hunter2hunter2xyz').text).toBe(`POPOST_API_KEY＝${REDACTED}`);
    const code = 'token: params.accessToken1234, secret = readSecretFromVault(name), password: placeholderwithoutdigits';
    expect(clean(code)).toEqual({ text: code, count: 0 });
  });

  it('leaves look-alikes alone: counts, ids, references to variables, words that only contain "key"', () => {
    const text = 'max_tokens: 4096 keyword=summer-sale-2026 apiKey=$POPOST_API_KEY sessionKey=1b4e28ba-2fa1-11d2-883f-0016d3cca427 Bearer $TOKEN';
    expect(clean(text)).toEqual({ text, count: 0 });
    expect(isSecretName('POPOST_API_KEY')).toBe(true);
    expect(isSecretName('accessToken')).toBe(true);
    expect(isSecretName('x-api-key')).toBe(true);
    expect(isSecretName('keyframes')).toBe(false);
    expect(isSecretName('input_tokens')).toBe(false);
    expect(isSecretName('operationKey')).toBe(false);
    expect(isSecretName('key')).toBe(false);
  });

  it('keeps source code an agent read readable: storage keys, map keys, expressions under secret names', () => {
    const code = [
      "const key = buildUserObjectKey({ userId, category: 'feedback' });",
      "{ key: 'analytics', pages: ['analytics'] }",
      'operationKey: z.uuid(), storageKey: row.storageKey,',
      'const token = await device(this.baseUrl); headers.token = params.accessToken;',
      "export const PLATFORM_API_KEY_ENV = envName('API_KEY');",
    ].join('\n');
    expect(clean(code)).toEqual({ text: code, count: 0 });
    expect(clean("password: 'hunter2hunter2' SECRET_TOKEN=abc123def456").text).toBe(`password: '${REDACTED}' SECRET_TOKEN=${REDACTED}`);
  });

  it('removes the exact values of the secret variables of the environment, longest first', () => {
    const env = { MY_SERVICE_TOKEN: 'tok-1234567890', PATH: '/usr/bin:/bin', SHORT_KEY: 'abc', HOME_DIR: '/home/u' };
    const secrets = environmentSecrets(env);
    expect(secrets).toEqual(['tok-1234567890']);
    const cleaner = createCleaner({ secrets });
    expect(cleaner.text('the agent printed tok-1234567890 twice: tok-1234567890')).toBe(`the agent printed ${REDACTED} twice: ${REDACTED}`);
    expect(cleaner.stats.redactions).toBe(2);
  });

  it('redacts a string value under a secret name in parsed JSON, and counts it once', () => {
    const cleaner = createCleaner();
    const out = cleaner.json({ headers: { 'x-api-key': 'live-0123456789', accept: 'application/json' }, usage: { input_tokens: 12345678 } });
    expect(out).toEqual({ headers: { 'x-api-key': REDACTED, accept: 'application/json' }, usage: { input_tokens: 12345678 } });
    expect(cleaner.stats.redactions).toBe(1);
  });
});

describe('pictures and binary data', () => {
  it('omits base64 picture data, naming its type and size', () => {
    const cleaner = createCleaner();
    const out = cleaner.json({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: base64(4000) } }) as { source: { data: string } };
    expect(out.source.data).toBe('[omitted: image/jpeg 4 KB]');
    expect(cleaner.stats.omittedImages).toBe(1);
  });

  it('omits data URLs, whole or inside a page, and sniffs the type of bare base64', () => {
    const cleaner = createCleaner();
    expect(cleaner.text(`data:image/webp;base64,${base64(2048)}`)).toBe('[omitted: image/webp 2 KB]');
    expect(cleaner.text(`<img src="data:image/png;base64,${base64(2048)}"> ok`)).toBe('<img src="[omitted: image/png 2 KB]"> ok');
    expect(cleaner.text(PNG_B64)).toMatch(/^\[omitted: image\/png \d+ KB\]$/);
    expect(cleaner.text(base64(2048))).toBe('[omitted: binary 2 KB]');
    expect(cleaner.stats.omittedImages).toBe(4);
  });

  it('keeps short base64 and long ordinary text', () => {
    const cleaner = createCleaner();
    const prose = 'word '.repeat(600);
    expect(cleaner.text(base64(300))).toBe(base64(300));
    expect(cleaner.text(prose)).toBe(prose);
    expect(cleaner.stats.omittedImages).toBe(0);
  });
});

describe('home folder and JSONL', () => {
  it('writes the home folder as ~ but not a longer name that starts like it', () => {
    const cleaner = createCleaner({ homeDir: '/home/u' });
    expect(cleaner.text('cd /home/u/proj && ls /home/user2 "/home/u"')).toBe('cd ~/proj && ls /home/user2 "~"');
  });

  it('cleans each JSON line and keeps a line that is not JSON as text', () => {
    const cleaner = createCleaner({ homeDir: '/home/u' });
    const raw = [
      JSON.stringify({ type: 'user', cwd: '/home/u/p', message: { content: [{ type: 'image', source: { media_type: 'image/png', data: PNG_B64 } }] } }),
      '',
      `not json: Bearer abcdefghijklmnopqrst at /home/u/p`,
      JSON.stringify({ type: 'tool_result', content: `POPOST_API_KEY=popost_${KEY_BODY}` }),
    ].join('\n');
    const out = cleanJsonl(cleaner, raw);
    expect(out.lines).toBe(3);
    const lines = out.text.split('\n');
    expect(JSON.parse(lines[0]!)).toMatchObject({ cwd: '~/p', message: { content: [{ source: { data: expect.stringMatching(/^\[omitted: image\/png/) } }] } });
    expect(lines[1]).toBe('');
    expect(lines[2]).toBe(`not json: Bearer ${REDACTED} at ~/p`);
    expect(JSON.parse(lines[3]!).content).toBe(`POPOST_API_KEY=${REDACTED}`);
    expect(cleaner.stats).toEqual({ redactions: 2, omittedImages: 1 });
  });
});
