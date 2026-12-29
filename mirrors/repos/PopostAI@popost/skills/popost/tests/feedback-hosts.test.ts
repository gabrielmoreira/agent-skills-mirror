/**
 * `popost feedback` in the apps that set no variable (WorkBuddy, Doubao Work, Antigravity): the report names the app and
 * carries this session's transcript only when it is certainly this session's; never another session of the user's.
 */
import { describe, expect, it } from 'vitest';
import { findHostSession, formatOfPath, hostOfPath } from '../src/feedback/hosts';
import { extractRequest } from '../src/feedback/request';
import { createTestRuntime, type TestRuntime } from '../src/testing/memory';
import { BASE_URL, cli, KEY, PopostStub } from './image-helpers';

const HOME = '/home/u';
const MESSAGE = 'the video\'s lips do not match, "again"\nand it is too short';
const jsonl = (...lines: unknown[]) => lines.map((line) => JSON.stringify(line)).join('\n') + '\n';
const command = (message: string) => `cd /work && popost feedback --dir . --message '${message.replace(/'/g, `'\\''`)}'`;

const wbItem = (fields: Record<string, unknown>) => ({ sessionId: 's', cwd: '/w', timestamp: 1, ...fields });
const wbUser = (text: string) => wbItem({ type: 'message', role: 'user', content: [{ type: 'input_text', text }] });
const wbSession = (message?: string) =>
  jsonl(
    wbUser('<system-reminder data-role="env">private</system-reminder>\n<user_query>make a video of this cup</user_query>'),
    wbItem({ type: 'function_call', callId: 'c0', name: 'Bash', arguments: JSON.stringify({ command: 'popost account' }) }),
    wbUser('<user_query>report this</user_query>'),
    ...(message === undefined ? [] : [wbItem({ type: 'function_call', callId: 'c1', name: 'Bash', arguments: JSON.stringify({ command: command(message) }) })]),
  );
const wbPath = (id: string, folder = 'w') => `${HOME}/.workbuddy/projects/${folder}/${id}.jsonl`;
const doubaoPath = (chat: string, agent = 'a_1') => `${HOME}/.doubao/agent_mode/workspace/.sessions/${chat}/agents/${agent}/system/trajectory.jsonl`;
const chat = jsonl({ role: 'user', content: 'cut this clip' }, { role: 'assistant', content: '', tool_calls: [{ id: 't', function: { name: 'Bash', arguments: { command: 'popost video doctor' } } }] });

/** The test disk has no file times: every file here was written when the test clock starts. */
const WRITTEN = Date.UTC(2026, 10, 5);
const scene = (files: Record<string, string>, options: { cwd?: string; env?: Record<string, string> } = {}): TestRuntime => {
  const rt = createTestRuntime({
    fetchHandler: new PopostStub().fetch,
    env: { POPOST_API_KEY: KEY, POPOST_BASE_URL: BASE_URL, ...options.env },
    files: { '/work/notes.md': 'x', ...files },
    homeDir: HOME,
    platform: 'linux',
    cwd: options.cwd ?? '/work',
  });
  const stat = async (path: string) => {
    const found = await rt.fs.stat(path);
    return found && { ...found, mtimeMs: WRITTEN };
  };
  return { ...rt, fs: { ...rt.fs, stat } };
};
const dryRun = async (rt: TestRuntime, ...args: string[]) => (await cli(rt, 'feedback', '--message', MESSAGE, ...args)).data;

describe('the session that runs the command', () => {
  it('is found in WorkBuddy by its own call of the command, among other sessions', async () => {
    const data = await dryRun(scene({ [wbPath('mine')]: wbSession(MESSAGE), [wbPath('other')]: wbSession(), [wbPath('older', 'v')]: wbSession('another problem') }));
    expect(data.wouldSend).toMatchObject({
      agent: { id: 'workbuddy', label: 'WorkBuddy', sessionId: 'mine' },
      transcript: { status: 'found', format: 'workbuddy-jsonl', path: '~/.workbuddy/projects/w/mine.jsonl', source: 'session' },
      request: 'make a video of this cup',
    });
  });

  it('is found when the message stood in a shell variable, and a short message only right after --message', async () => {
    const call = (text: string) => wbSession() + JSON.stringify(wbItem({ type: 'function_call', callId: 'c', name: 'Bash', arguments: JSON.stringify({ command: text }) })) + '\n';
    const variable = scene({ [wbPath('mine')]: call(`M='${MESSAGE.replace("'", '')}'\npopost feedback --message "$M"`) });
    expect((await dryRun(variable)).wouldSend.agent).toMatchObject({ id: 'workbuddy', sessionId: 'mine' });
    const short = scene({ [wbPath('mine')]: call('popost feedback --message stuck'), [wbPath('other')]: call('echo stuck; popost feedback --message slow') });
    expect(await findHostSession(short, { message: 'stuck', folders: [] })).toMatchObject({ sessionId: 'mine' });
  });

  it('is found in Antigravity the same way', async () => {
    const path = `${HOME}/.gemini/antigravity/brain/b1/.system_generated/logs/transcript.jsonl`;
    const session = jsonl(
      { step_index: 0, type: 'USER_INPUT', content: '<USER_REQUEST>remake it</USER_REQUEST><ADDITIONAL_METADATA>t</ADDITIONAL_METADATA>' },
      { step_index: 1, type: 'USER_INPUT', content: '<USER_REQUEST>tell the team</USER_REQUEST>' },
      { step_index: 2, type: 'PLANNER_RESPONSE', tool_calls: [{ name: 'run_command', args: { CommandLine: command(MESSAGE) } }] },
    );
    expect((await dryRun(scene({ [path]: session }))).wouldSend).toMatchObject({
      agent: { id: 'antigravity', label: 'Antigravity', sessionId: 'b1' },
      transcript: { status: 'found', format: 'antigravity-jsonl' },
      request: 'remake it',
    });
  });

  it('is found in Doubao Work by the chat its working folder belongs to', async () => {
    const data = await dryRun(scene({ [doubaoPath('123')]: chat, [doubaoPath('456')]: chat }, { cwd: `${HOME}/Doubao/chats/123/work/project` }));
    expect(data.wouldSend).toMatchObject({
      agent: { id: 'doubao', label: 'Doubao Work', sessionId: '123' },
      transcript: { status: 'found', format: 'chat-jsonl', path: '~/.doubao/agent_mode/workspace/.sessions/123/agents/a_1/system/trajectory.jsonl' },
      request: 'cut this clip',
    });
  });

  it('is never guessed: no call, a call with another message, two that match, or an old file name the app at most', async () => {
    const works = { cwd: `${HOME}/WorkBuddy/2026-12-16-13-16-25/cup` };
    for (const files of [
      { [wbPath('only')]: wbSession() },
      { [wbPath('only')]: wbSession('another problem') },
      { [wbPath('one')]: wbSession(MESSAGE), [wbPath('two')]: wbSession(MESSAGE) },
    ]) {
      const data = await dryRun(scene(files, works));
      expect(data.wouldSend.agent).toEqual({ id: 'workbuddy', label: 'WorkBuddy' });
      expect(data.wouldSend.transcript).toMatchObject({ status: 'missing', reason: expect.stringContaining('--session ID') });
      expect(data.incomplete).toEqual([expect.stringContaining('transcript is not in the report'), expect.stringContaining('--dir')]);
    }
    const rt = scene({ [wbPath('mine')]: wbSession(MESSAGE), [doubaoPath('123')]: chat });
    const later = { ...rt, now: () => new Date(rt.now().getTime() + 2 * 3_600_000) };
    expect(await findHostSession(later, { message: MESSAGE, folders: [] })).toBeUndefined();
    expect(await findHostSession(later, { message: MESSAGE, folders: [`${HOME}/Doubao/chats/123/work`] })).toBeUndefined();
  });

  it('is the one --session names, and none is looked for without a home folder', async () => {
    const files = { [wbPath('one')]: wbSession(), [wbPath('two')]: wbSession() };
    expect((await dryRun(scene(files), '--session', 'two')).wouldSend).toMatchObject({ agent: { id: 'workbuddy', sessionId: 'two' }, transcript: { status: 'found' } });
    const rt = { ...scene({ [wbPath('mine')]: wbSession(MESSAGE) }), homeDir: undefined };
    expect(await findHostSession(rt, { message: MESSAGE, folders: [] })).toBeUndefined();
  });
});

describe('the name of the app', () => {
  it('is what the Agent says with --agent, as an id the platform takes', async () => {
    for (const [name, id] of [['Doubao Work', 'doubao'], ['豆包工作', 'doubao'], ['WorkBuddy', 'workbuddy'], ['My New_App 2.0', 'my-new-app-2-0']] as const)
      expect((await dryRun(scene({}), '--agent', name)).wouldSend.agent.id).toBe(id);
    expect(await dryRun(scene({}), '--agent', '../x')).toMatchObject({ ok: false, code: 'BAD_AGENT' });
  });

  it('stays with the variables an agent sets, unless the Agent names another app', async () => {
    const files = { [wbPath('mine')]: wbSession(MESSAGE) };
    const env = { CLAUDE_CODE_SESSION_ID: 'c1' };
    expect((await dryRun(scene(files, { env }))).wouldSend.agent).toMatchObject({ id: 'claude-code', sessionId: 'c1' });
    expect((await dryRun(scene(files, { env }), '--agent', 'workbuddy')).wouldSend.agent).toMatchObject({ id: 'workbuddy', sessionId: 'mine' });
  });

  it('comes from the folder of a transcript the Agent names, which is then read as that app writes it', async () => {
    const data = await dryRun(scene({ [wbPath('named')]: wbSession() }), '--transcript', wbPath('named'));
    expect(data.wouldSend).toMatchObject({ agent: { id: 'workbuddy' }, transcript: { status: 'found', format: 'workbuddy-jsonl', source: 'named' } });
  });

  it('asks the Agent to say it when nothing tells it', async () => {
    const data = await dryRun(scene({}));
    expect(data.wouldSend.agent.id).toBe('unknown');
    expect(data.incomplete[0]).toContain('--agent NAME');
  });

  it('is told by folders only the app makes', () => {
    expect(hostOfPath('F:\\workbuddy\\2026-12-18-13-45-47\\cup')).toEqual({ id: 'workbuddy' });
    expect(hostOfPath('C:\\Users\\u\\Doubao\\chats\\2026-12-18\\new-chat-1\\work')).toMatchObject({ id: 'doubao' });
    expect(hostOfPath('/home/u/workbuddy/notes')).toBeUndefined();
    expect(formatOfPath('/home/u/WorkBuddy/2026-12-16-13-16-25/summary.jsonl')).toBeUndefined();
  });
});

describe('the words that started the task', () => {
  it('leave out what WorkBuddy puts around them, a quoted summary and its message to go on', () => {
    const summary = '<conversation_history_summary><cb_summary><user_query>old</user_query></cb_summary></conversation_history_summary>';
    const text = jsonl(
      wbUser(summary),
      wbUser('Please continue with the conversation based on the summarized context above.'),
      wbUser(`${summary}<user_query>new words</user_query>\n<image_local_path>/a.png</image_local_path>`),
      wbUser('typed plain'),
    );
    for (const format of ['workbuddy-jsonl', 'jsonl'] as const) expect(extractRequest(text, format)).toBe('new words\n\n---\n\ntyped plain');
  });

  it('are read from plain chat messages of a named file', () => {
    expect(extractRequest(chat, 'jsonl')).toBe('cut this clip');
  });
});
