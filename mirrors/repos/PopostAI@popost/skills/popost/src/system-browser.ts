import path from 'node:path';

interface BrowserCommand { command: string; args: string[]; wait?: boolean }
export interface BrowserHost {
  os: string;
  env: NodeJS.ProcessEnv;
  preferred: () => Promise<string>;
  available: (command: string) => Promise<boolean>;
  launch: (command: BrowserCommand) => Promise<boolean>;
}
export const macDefaultBrowser = (handlers: string): string => {
  const entry = handlers.match(/\{[^{}]*\}/g)?.find((item) => /LSHandlerURLScheme\s*=\s*"?https"?\s*;/.test(item));
  return entry?.match(/LSHandlerRoleAll\s*=\s*"?([\w.-]+)"?\s*;/)?.[1]?.toLowerCase() ?? '';
};

/** Explicit browser apps bypass IDE URL handlers, BROWSER wrappers and embedded webviews. */
export const browserCommands = (os: string, env: NodeJS.ProcessEnv, preferred: string, url: string): BrowserCommand[] => {
  if (os === 'darwin') {
    const ids = ['com.apple.safari', 'com.google.chrome', 'org.mozilla.firefox', 'com.microsoft.edgemac', 'com.brave.browser', 'com.operasoftware.opera', 'company.thebrowser.browser'];
    return [...new Set([...(ids.includes(preferred) ? [preferred] : []), ...ids])]
      .map((id) => ({ command: '/usr/bin/open', args: ['-b', id, url], wait: true }));
  }
  if (os === 'win32') {
    const apps = [
      ['MSEdgeHTM', 'Microsoft/Edge/Application/msedge.exe'],
      ['ChromeHTML', 'Google/Chrome/Application/chrome.exe'],
      ['FirefoxURL', 'Mozilla Firefox/firefox.exe'],
      ['BraveHTML', 'BraveSoftware/Brave-Browser/Application/brave.exe'],
    ];
    const ordered = apps.filter(([id]) => preferred.includes(id!)).concat(apps);
    return [...new Set(ordered.flatMap(([, app]) => [env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA]
      .filter((root): root is string => Boolean(root)).map((root) => path.win32.join(root, app!))))]
      .map((command) => ({ command, args: [url] }));
  }
  if (os !== 'linux' || (!env.DISPLAY && !env.WAYLAND_DISPLAY)) return [];
  const apps = ['google-chrome', 'chromium', 'chromium-browser', 'firefox', 'microsoft-edge', 'brave-browser', 'opera'];
  const first = apps.find((app) => preferred.startsWith(app + '.') || preferred.startsWith(app + '-'));
  const roots = ['/usr/bin', '/usr/local/bin', '/opt/bin', '/snap/bin'];
  return [...new Set([...(first ? [first] : []), ...apps])]
    .flatMap((app) => roots.map((root) => ({ command: path.posix.join(root, app), args: [url] })));
};

export const openSystemBrowser = async (url: string, host: BrowserHost): Promise<boolean> => {
  try {
    const target = new URL(url);
    if (target.protocol !== 'https:' || target.username || target.password) return false;
    if (host.env.SSH_CONNECTION || host.env.SSH_TTY) return false;
    const preferred = await host.preferred();
    for (const command of browserCommands(host.os, host.env, preferred, url)) {
      if (await host.available(command.command) && await host.launch(command)) return true;
    }
  } catch { /* Keep the pending request available when no desktop browser can be launched. */ }
  return false;
};
