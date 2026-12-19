/**
 * `popost video replication schema`: the format of the replication files, generated from the schemas replication check
 * parses them with, readable without guessing (field paths, types, enums, a valid event and evidence entry); and the fix
 * line of a schema error points at it.
 */
import { describe, expect, it } from 'vitest';
import { createTestRuntime, runCli } from '../../src/testing/memory';
import {
  AUDIO_ROLES, EVENT_KINDS, eventSchema, evidenceSchema, parseReplicationContract, PRESENCE, REPLICATION_FORMAT, SCHEMA_HINT,
} from '../../src/video/replication/contract';
import { readAudio } from '../../src/video/replication/production';
import { EXAMPLE_EVENT, EXAMPLE_EVIDENCE, replicationSchema, SCHEMA_FILES } from '../../src/video/replication/schema';

const hash = 'c'.repeat(64);
const contract = (audio: Record<string, unknown> = {}) => ({
  format: REPLICATION_FORMAT, version: 1, source: { fingerprint: hash, fps: 30, frames: 300 },
  audio: { sourceSpeech: 'unknown', sourceRoles: [], narration: 'preserve', evidence: [], ...audio },
  visual: { medium: 'unknown', style: [], evidence: [] }, events: [EXAMPLE_EVENT],
});

describe('the replication schema listing', () => {
  it('lists the enums an agent has to know, with the units of spans and times', () => {
    const s = replicationSchema();
    const c = s.files['replication.json']!.fields;
    expect(c['audio.sourceSpeech']).toBe(PRESENCE.join(' | '));
    expect(c['audio.sourceRoles[]']).toBe(AUDIO_ROLES.join(' | '));
    expect(c['audio.narration']).toBe('preserve | forbid | requested');
    expect(c['events[].kind']).toBe(EVENT_KINDS.join(' | '));
    expect(c['events[].mechanism?']).toBe('characters | words | at-once | digit-roll');
    expect(c['events[].span']).toBe('[integer >= 0, integer > 0]: reference frames [start, end), end exclusive');
    expect(c['events[].evidence[]']).toBe('<evidence>');
    expect(c['review?']).toBe('<replication.review.json>');
    expect(s.files['replication.json']!.otherFields).toBe('refused');
    const e = s.shapes.evidence.fields;
    expect(e).toMatchObject({ kind: 'observed | measured | user | unknown', 'media?': 'frame | audio | video | data', 'sha256?': 'SHA-256 (64 hex characters)' });
    expect(e['at?']).toBe('[number >= 0, number >= 0]: seconds [from, to] on the named evidence file\'s own clock');
    expect(s.files['replication.review.json']!.fields['events?[].status']).toBe('pending | passed | failed | unknown');
    expect(s.files['replication.plan.json']!.fields['events[].span']).toContain('target frames');
    expect(s.files['replication.audio.json']!.fields['items[].kind']).toBe('speak | sound | native | bed');
  });

  it('gives an example event and evidence entry that the schemas accept, in a contract that parses', () => {
    const { examples } = replicationSchema();
    expect(eventSchema.safeParse(examples.event).success).toBe(true);
    expect(evidenceSchema.safeParse(examples.evidence).success).toBe(true);
    expect(examples).toEqual({ event: EXAMPLE_EVENT, evidence: EXAMPLE_EVIDENCE });
    expect(parseReplicationContract(contract({ evidence: [EXAMPLE_EVIDENCE] })).problems).toEqual([]);
  });

  it('prints JSON from the command, all files or the one --file names', async () => {
    const rt = createTestRuntime();
    const all = await runCli(rt, ['video', 'replication', 'schema']);
    expect(all.code).toBe(0);
    const printed = JSON.parse(all.stdout) as { ok: boolean; files: Record<string, unknown> };
    expect(printed.ok).toBe(true);
    expect(Object.keys(printed.files)).toEqual(SCHEMA_FILES);
    expect(SCHEMA_FILES).toHaveLength(4);
    const one = await runCli(rt, ['video', 'replication', 'schema', '--file', 'replication.review.json']);
    expect(Object.keys((JSON.parse(one.stdout) as { files: object }).files)).toEqual(['replication.review.json']);
    expect((await runCli(rt, ['video', 'replication', 'schema', '--file', 'replication.pairs.json'])).code).toBe(2);
  });
});

describe('a schema error', () => {
  it('in replication.json: replication check names the field and its fix points at the schema command', async () => {
    const rt = createTestRuntime();
    await rt.fs.writeFile('/work/ref/replication.json', JSON.stringify(contract({ sourceSpeech: 'yes' })));
    expect((await runCli(rt, ['video', 'replication', 'check', '/work/ref'])).code).toBe(2);
    const problems = rt.json().problems as { at: string; fix: string }[];
    expect(problems.find((p) => p.at === 'replication.audio.sourceSpeech')?.fix).toContain('popost video replication schema');
  });

  it('in the audio inventory: its fix points at the schema command too', async () => {
    const rt = createTestRuntime();
    await rt.fs.writeFile('/work/p/replication.audio.json', JSON.stringify({ version: 1, items: [{ file: 'a.wav', sha256: hash, kind: 'voice', role: 'music', speech: 'absent', evidence: [] }] }));
    const { problems } = await readAudio(rt, '/work/p');
    expect(problems[0]?.fix).toContain(SCHEMA_HINT);
  });
});
