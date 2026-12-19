/** `popost install`: the Skill payload into the skills directory of the agents on the machine. */
import { describe, expect, it } from 'vitest';
import { AGENTS } from '../src/install/agents';
import { listPayload } from '../src/install/payload';
import { PACKAGE_ROOT, createTestRuntime, mountPackageFiles, runCli, SKILL_ROOT, type TestRuntime } from '../src/testing/memory';
import { VERSION } from '../src/version';

const FILES = ['dist/', 'SKILL.md', 'README.md', 'agents/', 'references/', 'templates/', 'assets/canvas/', 'assets/fonts/*/LICENSE', 'assets/fonts/palette.json', 'assets/*.json'];
const manifest = (version: string) => JSON.stringify({ name: 'popost', version, files: FILES });
const PACKAGE: Record<string, string> = {
  'package.json': manifest('1.0.0'),
  'SKILL.md': '---\nname: popost\n---\n',
  'README.md': 'readme',
  'agents/openai.yaml': 'a: 1',
  'references/guide.md': 'guide',
  'templates/t/template.json': '{}',
  'assets/canvas/index.html': '<html>',
  'assets/fonts/inter/LICENSE': 'ofl',
  'assets/fonts/inter/Inter.woff2': 'BIG FONT',
  'assets/fonts/palette.json': '{}',
  'assets/series-plan.example.json': '{}',
  'assets/notes.md': 'not listed',
  'dist/cli.js': 'compiled',
  'src/main.ts': 'source',
  'tests/a.test.ts': 'test',
  'tools/x.py': 'py',
  'node_modules/dep/index.js': 'dep',
};
const HOME = '/home/u';

const scene = async (overrides: { homeDirs?: string[]; env?: Record<string, string>; homeDir?: string | undefined } = {}): Promise<TestRuntime> => {
  const files: Record<string, string> = Object.fromEntries(Object.entries(PACKAGE).map(([p, c]) => [`${SKILL_ROOT}/${p}`, c]));
  const rt = createTestRuntime({ homeDir: 'homeDir' in overrides ? overrides.homeDir : HOME, env: overrides.env ?? {}, files });
  for (const dir of overrides.homeDirs ?? []) await rt.fs.mkdir(dir);
  return rt;
};

type Out = { installed: { agent: string; skillDir: string; status: string; previousVersion?: string | null; files: number; alsoFor?: string[] }[]; skipped: unknown[]; failed: { agent: string }[]; next: string; error: string; [k: string]: unknown };
const install = async (rt: TestRuntime, ...argv: string[]) => {
  const r = await runCli(rt, ['install', ...argv]);
  return { ...r, out: rt.json() as Out };
};
const exists = async (rt: TestRuntime, p: string) => (await rt.fs.stat(p)) !== null;
const CLAUDE = `${HOME}/.claude/skills/popost`;
const CODEX = `${HOME}/.agents/skills/popost`;

describe('payload', () => {
  it('is what package.json files lists, without dist, src, tests, tools, node_modules', async () => {
    const rt = await scene();
    expect(await listPayload(rt, SKILL_ROOT, FILES)).toEqual([
      'README.md',
      'SKILL.md',
      'agents/openai.yaml',
      'assets/canvas/index.html',
      'assets/fonts/inter/LICENSE',
      'assets/fonts/palette.json',
      'assets/series-plan.example.json',
      'package.json',
      'references/guide.md',
      'templates/t/template.json',
    ]);
  });

  it('follows the real package.json of this repository', async () => {
    const rt = createTestRuntime();
    await mountPackageFiles(rt.fs, ['package.json', 'SKILL.md', 'LICENSE', 'references', 'agents', 'src/version.ts', 'tests/fixtures']);
    const pkg = JSON.parse(await rt.fs.readText(`${SKILL_ROOT}/package.json`)) as { files: string[]; version: string };
    expect(pkg.version).toBe(VERSION);
    const list = await listPayload(rt, SKILL_ROOT, pkg.files);
    expect(list).toContain('SKILL.md');
    expect(list).toContain('package.json');
    expect(list.some((p) => p.startsWith('references/'))).toBe(true);
    expect(list.some((p) => /^(src|tests|tools|dist|node_modules)\//.test(p))).toBe(false);
    expect(PACKAGE_ROOT).toContain('popost');
  });
});

describe('install', () => {
  it('installs fresh into Claude Code and Codex and tells the next step', async () => {
    const rt = await scene({ homeDirs: [`${HOME}/.claude`, `${HOME}/.codex`] });
    const r = await install(rt);
    expect(r.code).toBe(0);
    expect(r.out).toMatchObject({ ok: true, dryRun: false, version: VERSION });
    expect(r.out.installed).toEqual([
      { agent: 'claude-code', skillDir: CLAUDE, status: 'installed', files: 10 },
      { agent: 'codex', skillDir: CODEX, status: 'installed', files: 10 },
    ]);
    expect(r.out.skipped).toHaveLength(AGENTS.length - 2);
    for (const dir of [CLAUDE, CODEX]) {
      expect(await rt.fs.readText(`${dir}/SKILL.md`)).toContain('name: popost');
      expect(await rt.fs.readText(`${dir}/assets/fonts/inter/LICENSE`)).toBe('ofl');
      for (const absent of ['dist', 'src', 'tests', 'tools', 'node_modules', 'assets/notes.md', 'assets/fonts/inter/Inter.woff2']) expect(await exists(rt, `${dir}/${absent}`)).toBe(false);
    }
    expect(r.out.next).toContain('Restart the agent');
    expect(r.out.next).toContain('https://popost.ai/account/api-keys');
    expect(r.out.next).toContain('companion CLI');
    expect(r.out.next).toContain('popost auth login');
    for (const action of ['Reproduce a video:', 'Reproduce an image post:', 'Create an image post:', 'Save inspiration:']) expect(r.out.next).toContain(action);
    expect(r.out.next).toContain('search the template library');
    expect(await rt.fs.readdir(`${HOME}/.claude/skills`)).toEqual(['popost']); // no staging leftovers
  });

  it('skips agents that are not installed, with the reason', async () => {
    const rt = await scene({ homeDirs: [`${HOME}/.claude`] });
    const r = await install(rt);
    expect(r.out.installed.map((i: { agent: string }) => i.agent)).toEqual(['claude-code']);
    expect(r.out.skipped).toHaveLength(AGENTS.length - 1);
    expect(r.out.skipped).toContainEqual({ agent: 'codex', reason: expect.stringContaining(`${HOME}/.codex does not exist`) });
    expect(await exists(rt, CODEX)).toBe(false);
  });

  it('installs for WorkBuddy on a machine that has only WorkBuddy', async () => {
    const rt = await scene({ homeDirs: [`${HOME}/.workbuddy`] });
    const r = await install(rt);
    expect(r.code).toBe(0);
    expect(r.out).toMatchObject({ ok: true });
    expect(r.out.installed).toEqual([{ agent: 'workbuddy', skillDir: `${HOME}/.workbuddy/skills/popost`, status: 'installed', files: 10 }]);
    expect(r.out).not.toHaveProperty('note');
  });

  it('gives the agents that read ~/.agents/skills one copy there, and each other agent its own directory', async () => {
    const rt = await scene({ homeDirs: [`${HOME}/.codex`, `${HOME}/.gemini`, `${HOME}/.cursor`, `${HOME}/.kiro`, `${HOME}/.gemini/antigravity`] });
    const r = await install(rt);
    expect(r.out.installed).toEqual([
      { agent: 'codex', skillDir: CODEX, status: 'installed', files: 10, alsoFor: ['gemini', 'cursor'] },
      { agent: 'antigravity', skillDir: `${HOME}/.gemini/config/skills/popost`, status: 'installed', files: 10 },
      { agent: 'kiro', skillDir: `${HOME}/.kiro/skills/popost`, status: 'installed', files: 10 },
    ]);
  });

  it('finds an agent by the variable it sets in its shell or by a home moved with its variable', async () => {
    const inside = await scene({ env: { QWEN_CODE: '1' } });
    expect((await install(inside)).out.installed).toEqual([{ agent: 'qwen', skillDir: CODEX, status: 'installed', files: 10 }]);
    const moved = await scene({ homeDirs: ['/opt/hermes', '/opt/copilot'], env: { HERMES_HOME: '/opt/hermes', COPILOT_HOME: '/opt/copilot' } });
    expect((await install(moved)).out.installed.map((i) => [i.agent, i.skillDir])).toEqual([
      ['copilot', '/opt/copilot/skills/popost'],
      ['hermes', '/opt/hermes/skills/popost'],
    ]);
  });

  it('detects Codex through CODEX_HOME', async () => {
    const rt = await scene({ homeDirs: ['/opt/codex-home'], env: { CODEX_HOME: '/opt/codex-home' } });
    const r = await install(rt);
    expect(r.out.installed.map((i: { agent: string }) => i.agent)).toEqual(['codex']);
  });

  it('still installs when no known agent is present: into the shared directory, saying how to point another agent at it', async () => {
    const rt = await scene();
    const r = await install(rt);
    expect(r.code).toBe(0);
    expect(r.out).toMatchObject({ ok: true });
    expect(r.out.installed).toEqual([{ agent: 'shared', skillDir: CODEX, status: 'installed', files: 10 }]);
    expect(String(r.out.note)).toContain(`${HOME}/.agents/skills`);
    expect(String(r.out.note)).toContain('--dir');
    expect(r.out.skipped).toHaveLength(AGENTS.length);
    expect(await exists(rt, `${CODEX}/SKILL.md`)).toBe(true);
  });

  it('--agent all installs for every supported agent without checking homes; --agent picks one', async () => {
    const rt = await scene();
    const all = (await install(rt, '--agent', 'all')).out.installed;
    expect(all).toHaveLength(new Set(AGENTS.map((a) => a.skillsDir(rt, HOME))).size); // one copy per directory
    expect(all.map((i) => i.agent)).toEqual(expect.arrayContaining(['claude-code', 'codex', 'workbuddy', 'antigravity', 'hermes', 'trae', 'qoder', 'kiro']));
    const one = await scene();
    const r = await install(one, '--agent', 'codex');
    expect(r.out.installed.map((i: { agent: string }) => i.agent)).toEqual(['codex']);
    expect(await exists(one, CLAUDE)).toBe(false);
  });

  it('rejects an unknown agent id (exit 2) and writes nothing', async () => {
    const rt = await scene({ homeDirs: [`${HOME}/.claude`] });
    const r = await runCli(rt, ['install', '--agent', 'notepad']);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain("invalid choice: 'notepad'");
    expect(await exists(rt, CLAUDE)).toBe(false);
  });

  it('--dir installs into <dir>/popost, resolved against the working directory; not combinable with --agent', async () => {
    const rt = await scene();
    const r = await install(rt, '--dir', 'out/skills');
    expect(r.out.installed).toEqual([{ agent: 'custom', skillDir: '/work/out/skills/popost', status: 'installed', files: 10 }]);
    expect(await exists(rt, '/work/out/skills/popost/SKILL.md')).toBe(true);
    expect((await runCli(rt, ['install', '--dir', '/x', '--agent', 'codex'])).code).toBe(2);
  });

  it('--dir names the agent when the directory is the one a known agent keeps its skills in', async () => {
    const rt = await scene();
    const r = await install(rt, '--dir', `${HOME}/.workbuddy/skills`);
    expect(r.out.installed).toEqual([{ agent: 'workbuddy', skillDir: `${HOME}/.workbuddy/skills/popost`, status: 'installed', files: 10 }]);
    // The shared directory belongs to many agents, so it stays unnamed.
    expect((await install(rt, '--dir', `${HOME}/.agents/skills`)).out.installed[0]).toMatchObject({ agent: 'custom' });
  });

  it('writes the sign-in profile into SKILL.md and keeps the one an older install already used', async () => {
    const rt = await scene({ homeDirs: [`${HOME}/.workbuddy`] });
    await rt.fs.writeFile(`${SKILL_ROOT}/SKILL.md`, '---\nname: popost\n---\n<!-- installed-profile -->\n');
    await install(rt, '--dir', 'elsewhere');
    expect(await rt.fs.readText('/work/elsewhere/popost/SKILL.md')).toMatch(/popost --profile agent-[0-9a-f]{10}/);
    await install(rt);
    expect(await rt.fs.readText(`${HOME}/.workbuddy/skills/popost/SKILL.md`)).toContain('popost --profile workbuddy');
    // An install made with --dir before WorkBuddy was known signed in under a hashed profile: an update keeps it.
    const old = await scene({ homeDirs: [`${HOME}/.workbuddy`] });
    await old.fs.writeFile(`${SKILL_ROOT}/SKILL.md`, '---\nname: popost\n---\n<!-- installed-profile -->\n');
    await old.fs.writeFile(`${HOME}/.workbuddy/skills/popost/SKILL.md`, 'use the prefix `popost --profile agent-73d8047c5f` here');
    await old.fs.writeFile(`${HOME}/.workbuddy/skills/popost/package.json`, manifest('0.9.0'));
    expect((await install(old)).out.installed[0]).toMatchObject({ agent: 'workbuddy', status: 'updated', previousVersion: '0.9.0' });
    expect(await old.fs.readText(`${HOME}/.workbuddy/skills/popost/SKILL.md`)).toContain('popost --profile agent-73d8047c5f');
  });

  it('reports up-to-date for the same version and leaves the install alone', async () => {
    const rt = await scene({ homeDirs: [`${HOME}/.claude`] });
    await install(rt);
    await rt.fs.writeFile(`${CLAUDE}/local-note.txt`, 'mine');
    const r = await install(rt);
    expect(r.out.installed).toEqual([{ agent: 'claude-code', skillDir: CLAUDE, status: 'up-to-date', previousVersion: '1.0.0', files: 10 }]);
    expect(await exists(rt, `${CLAUDE}/local-note.txt`)).toBe(true);
  });

  it('replaces the install when the version differs, dropping files the new version no longer has', async () => {
    const rt = await scene({ homeDirs: [`${HOME}/.claude`] });
    await install(rt);
    await rt.fs.writeFile(`${CLAUDE}/references/removed-later.md`, 'old');
    await rt.fs.writeFile(`${SKILL_ROOT}/package.json`, manifest('1.1.0'));
    await rt.fs.writeFile(`${SKILL_ROOT}/SKILL.md`, 'new skill');
    const r = await install(rt);
    expect(r.out.installed[0]).toMatchObject({ status: 'updated', previousVersion: '1.0.0' });
    expect(await rt.fs.readText(`${CLAUDE}/SKILL.md`)).toBe('new skill');
    expect(JSON.parse(await rt.fs.readText(`${CLAUDE}/package.json`)).version).toBe('1.1.0');
    expect(await exists(rt, `${CLAUDE}/references/removed-later.md`)).toBe(false);
    expect(await rt.fs.readdir(`${HOME}/.claude/skills`)).toEqual(['popost']);
  });

  it('--force reinstalls the same version', async () => {
    const rt = await scene({ homeDirs: [`${HOME}/.claude`] });
    await install(rt);
    await rt.fs.writeFile(`${CLAUDE}/SKILL.md`, 'edited');
    const r = await install(rt, '--force');
    expect(r.out.installed[0]).toMatchObject({ status: 'reinstalled' });
    expect(await rt.fs.readText(`${CLAUDE}/SKILL.md`)).toContain('name: popost');
  });

  it('--dry-run writes nothing and says what would happen', async () => {
    const rt = await scene({ homeDirs: [`${HOME}/.claude`] });
    const fresh = await install(rt, '--dry-run');
    expect(fresh.out).toMatchObject({ ok: true, dryRun: true });
    expect(fresh.out.installed[0]).toMatchObject({ status: 'would-install', files: 10 });
    expect(await exists(rt, `${HOME}/.claude/skills`)).toBe(false);
    await install(rt);
    await rt.fs.writeFile(`${SKILL_ROOT}/package.json`, manifest('2.0.0'));
    const update = await install(rt, '--dry-run');
    expect(update.out.installed[0]).toMatchObject({ status: 'would-update', previousVersion: '1.0.0' });
    expect(JSON.parse(await rt.fs.readText(`${CLAUDE}/package.json`)).version).toBe('1.0.0');
  });

  it('treats an install without a readable version as outdated', async () => {
    const rt = await scene({ homeDirs: [`${HOME}/.claude`] });
    await rt.fs.writeFile(`${CLAUDE}/SKILL.md`, 'hand made');
    const r = await install(rt);
    expect(r.out.installed[0]).toMatchObject({ status: 'updated', previousVersion: null });
  });

  it('reports a target that is a file, and still installs the others', async () => {
    const rt = await scene({ homeDirs: [`${HOME}/.claude`, `${HOME}/.codex`] });
    await rt.fs.writeFile(CLAUDE, 'a file');
    const r = await install(rt);
    expect(r.code).toBe(1);
    expect(r.out).toMatchObject({ ok: false });
    expect(r.out.failed[0]).toMatchObject({ agent: 'claude-code' });
    expect(r.out.installed.map((i: { agent: string }) => i.agent)).toEqual(['codex']);
  });

  it('remembers where it installed, and forgets a directory that no longer holds the Skill', async () => {
    const rt = await scene({ homeDirs: [`${HOME}/.claude`] });
    await install(rt);
    await install(rt, '--dir', '/opt/agent/skills');
    const record = async () => (JSON.parse(await rt.fs.readText(`${HOME}/.popost/installs.json`)) as { installs: { skillsDir: string; agent: string }[] }).installs.map(({ skillsDir, agent }) => [skillsDir, agent]);
    expect(await record()).toEqual([[`${HOME}/.claude/skills`, 'claude-code'], ['/opt/agent/skills', 'custom']]);
    await rt.fs.rm('/opt/agent/skills/popost');
    await install(rt, '--dry-run'); // a dry run writes nothing, the list included
    expect(await record()).toHaveLength(2);
    await install(rt);
    expect(await record()).toEqual([[`${HOME}/.claude/skills`, 'claude-code']]);
  });

  describe('--existing', () => {
    it('refreshes the copies that exist, a --dir one included, and creates none where an agent has no copy', async () => {
      const rt = await scene({ homeDirs: [`${HOME}/.claude`] });
      await install(rt);
      await install(rt, '--dir', '/opt/agent/skills');
      // Two more agents appear after the install; neither has a copy, and neither gets one.
      await rt.fs.mkdir(`${HOME}/.codex`);
      await rt.fs.mkdir(`${HOME}/.workbuddy`);
      await rt.fs.writeFile(`${SKILL_ROOT}/package.json`, manifest('1.1.0'));
      const { code, out } = await install(rt, '--existing');
      expect(code).toBe(0);
      expect(out.installed.map((t) => [t.agent, t.skillDir, t.status, t.previousVersion])).toEqual([
        ['claude-code', CLAUDE, 'updated', '1.0.0'],
        ['custom', '/opt/agent/skills/popost', 'updated', '1.0.0'],
      ]);
      expect(out.skipped).toEqual([]);
      expect(out.next).toContain('Restart the agent');
      expect(await exists(rt, CODEX)).toBe(false);
      expect(await exists(rt, `${HOME}/.agents`)).toBe(false);
      expect(await exists(rt, `${HOME}/.workbuddy/skills`)).toBe(false);
    });

    it('finds a copy in a known agent directory that no list recorded (installed by an older version), and keeps its profile', async () => {
      const rt = await scene();
      await rt.fs.writeFile(`${CODEX}/SKILL.md`, 'For every CLI command in this Agent, use the prefix `popost --profile codex` ...');
      await rt.fs.writeFile(`${CODEX}/package.json`, manifest('0.9.0'));
      await rt.fs.writeFile(`${HOME}/.workbuddy/skills/popost/SKILL.md`, 'old');
      const { out } = await install(rt, '--existing');
      expect(out.installed.map((t) => [t.agent, t.skillDir, t.status])).toEqual([
        ['shared', CODEX, 'updated'],
        ['workbuddy', `${HOME}/.workbuddy/skills/popost`, 'updated'],
      ]);
      expect(await exists(rt, CLAUDE)).toBe(false);
    });

    it('changes nothing and says so when there is no copy anywhere', async () => {
      const rt = await scene({ homeDirs: [`${HOME}/.claude`, `${HOME}/.codex`] });
      const { code, out } = await install(rt, '--existing');
      expect(code).toBe(0);
      expect(out).toMatchObject({ ok: true, installed: [] });
      expect(out.note).toContain('No popost Skill copy was found');
      expect(out.note).toContain('--dir is not recorded');
      expect(out.next).toContain('popost install --dir <skills directory>');
      expect(await exists(rt, CLAUDE)).toBe(false);
      expect(await exists(rt, CODEX)).toBe(false);
    });

    it('is up-to-date for the same version, takes --force and --dry-run, and no --agent or --dir', async () => {
      const rt = await scene({ homeDirs: [`${HOME}/.claude`] });
      await install(rt);
      expect((await install(rt, '--existing')).out.installed.map((t) => t.status)).toEqual(['up-to-date']);
      expect((await install(rt, '--existing', '--force')).out.installed.map((t) => t.status)).toEqual(['reinstalled']);
      await rt.fs.writeFile(`${SKILL_ROOT}/package.json`, manifest('1.1.0'));
      expect((await install(rt, '--existing', '--dry-run')).out.installed.map((t) => t.status)).toEqual(['would-update']);
      expect((await runCli(rt, ['install', '--existing', '--agent', 'codex'])).code).toBe(2);
      expect((await runCli(rt, ['install', '--existing', '--dir', '/x'])).code).toBe(2);
    });
  });

  it('needs --dir on a host without a home directory', async () => {
    const rt = await scene({ homeDir: undefined });
    const r = await runCli(rt, ['install']);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain('--dir');
    expect((await install(rt, '--dir', '/skills')).code).toBe(0);
  });
});
