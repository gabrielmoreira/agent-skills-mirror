import { describe, expect, it, vi } from 'vitest';
import { browserCommands, macDefaultBrowser, openSystemBrowser, type BrowserHost } from '../src/system-browser';

const url = 'https://example.test/workspace/device';
const host = (overrides: Partial<BrowserHost> = {}): BrowserHost => ({
  os: 'darwin', env: {}, preferred: async () => 'com.google.chrome',
  available: async () => true, launch: vi.fn(async () => true), ...overrides,
});

describe('desktop authorization browser', () => {
  it('uses the registered regular macOS browser explicitly, never the generic URL handler', async () => {
    const h = host();
    await expect(openSystemBrowser(url, h)).resolves.toBe(true);
    expect(h.launch).toHaveBeenCalledWith({ command: '/usr/bin/open', args: ['-b', 'com.google.chrome', url], wait: true });
    expect(macDefaultBrowser('{ LSHandlerRoleAll = "com.google.Chrome"; LSHandlerURLScheme = https; }')).toBe('com.google.chrome');
  });
  it('ignores an IDE default handler and falls back only to installed regular browsers', async () => {
    const h = host({ preferred: async () => 'com.example.agent', launch: vi.fn(async ({ args }) => args[1] === 'org.mozilla.firefox') });
    await expect(openSystemBrowser(url, h)).resolves.toBe(true);
    expect(h.launch).toHaveBeenCalledTimes(3);
    expect(JSON.stringify(vi.mocked(h.launch).mock.calls)).not.toContain('com.example.agent');
  });
  it('launches an explicit Windows browser executable and preserves the URL as one argument', () => {
    const [choice] = browserCommands('win32', { ProgramFiles: 'C:\\Program Files' }, 'ChromeHTML', url);
    expect(choice).toEqual({ command: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: [url] });
  });
  it('ignores Linux BROWSER wrappers and desktop files belonging to an Agent', async () => {
    const h = host({ os: 'linux', env: { DISPLAY: ':0', BROWSER: 'agent-open' }, preferred: async () => 'agent.desktop' });
    await expect(openSystemBrowser(url, h)).resolves.toBe(true);
    expect(h.launch).toHaveBeenCalledWith({ command: '/usr/bin/google-chrome', args: [url] });
  });
  it('returns an honest manual-browser fallback on headless, remote or unavailable desktops', async () => {
    for (const h of [host({ os: 'linux' }), host({ env: { SSH_CONNECTION: 'remote' } }), host({ available: async () => false }), host({ launch: async () => false })]) {
      await expect(openSystemBrowser(url, h)).resolves.toBe(false);
    }
  });
  it('never sends invalid or executable links to a browser', async () => {
    const h = host();
    for (const unsafe of ['not a URL', 'file:///tmp/example', 'javascript:alert(1)', 'https://user:password@example.test'])
      await expect(openSystemBrowser(unsafe, h)).resolves.toBe(false);
    expect(h.launch).not.toHaveBeenCalled();
  });
});
