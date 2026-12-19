/**
 * The format of the replication files an agent writes by hand, as `popost video replication schema` prints it: every
 * field path with its type and its allowed values, generated from the zod schemas replication check parses them with,
 * so the listing says what the check accepts and cannot drift from it. Rules across fields (the evidence a fact needs,
 * the user evidence of an override) are not shapes: replication check reports them. replication.pairs.json is checked
 * by rules of its own (pairs.ts), not by a schema, and is not listed. Pure.
 */
import { z } from 'zod';
import { contractSchema, evidenceSchema, eventSchema, REPLICATION_FILE, REVIEW_FILE, reviewSchema, type ReplicationEvent, type ReplicationEvidence } from './contract';
import { AUDIO_FILE, audioSchema, PLAN_FILE, planSchema } from './production';

type Node = Readonly<Record<string, unknown>>;
type Entry = readonly [string, string];

const EVIDENCE = 'evidence';
const HASH_PATTERN = '^[a-f0-9]{64}$';

/** The files, in the order a replication writes them. */
const FILES = [
  [REPLICATION_FILE, contractSchema],
  [REVIEW_FILE, reviewSchema],
  [AUDIO_FILE, audioSchema],
  [PLAN_FILE, planSchema],
] as const;
export const SCHEMA_FILES: readonly string[] = FILES.map(([file]) => file);

type Meta = { id?: string; description?: string };

/** Shared shapes are listed once, under their name (the review inside replication.json too); the units of a field beside its type. */
const registry = (root: z.ZodType): z.core.$ZodRegistry<Meta> => {
  const r = z.registry<Meta>();
  r.add(evidenceSchema, { id: EVIDENCE });
  if (root !== reviewSchema) r.add(reviewSchema, { id: REVIEW_FILE });
  r.add(eventSchema.shape.span, { description: 'reference frames [start, end), end exclusive' });
  r.add(planSchema.shape.events.element.shape.span, { description: 'target frames [start, end) of the filled project' });
  r.add(evidenceSchema.shape.at, { description: 'seconds [from, to] on the named evidence file\'s own clock' });
  r.add(evidenceSchema.shape.frame, { description: 'a frame index of the named video' });
  return r;
};

const node = (v: unknown): Node => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Node) : {});
const refName = (s: Node): string | undefined => (typeof s.$ref === 'string' ? s.$ref.split('/').pop() : undefined);
const word = (v: unknown): string => (typeof v === 'string' ? v : JSON.stringify(v));

const bounds = (s: Node): string[] => [
  typeof s.exclusiveMinimum === 'number' ? '> ' + s.exclusiveMinimum : typeof s.minimum === 'number' ? '>= ' + s.minimum : '',
  typeof s.exclusiveMaximum === 'number' ? '< ' + s.exclusiveMaximum : typeof s.maximum === 'number' && s.maximum < Number.MAX_SAFE_INTEGER ? '<= ' + s.maximum : '',
].filter(Boolean);

const text = (s: Node): string =>
  s.pattern === HASH_PATTERN ? 'SHA-256 (64 hex characters)'
    : ['string', s.minLength === 1 ? '(non-empty)' : '', typeof s.pattern === 'string' ? 'matching ' + s.pattern : ''].filter(Boolean).join(' ');

/** One value in words ("present | absent | unknown", "integer >= 0", "[number >= 0, number >= 0]", "<evidence>"); undefined for an object or a list. */
const scalar = (s: Node): string | undefined => {
  const ref = refName(s);
  if (ref) return '<' + ref + '>';
  if ('const' in s) return JSON.stringify(s.const);
  if (Array.isArray(s.enum)) return s.enum.map(word).join(' | ');
  if (Array.isArray(s.prefixItems)) return '[' + s.prefixItems.map((i) => scalar(node(i)) ?? 'object').join(', ') + ']';
  if (Array.isArray(s.anyOf)) return s.anyOf.map((i) => scalar(node(i)) ?? 'object').join(' or ');
  if (s.type === 'string') return text(s);
  if (s.type === 'number' || s.type === 'integer') return [s.type, ...bounds(s)].join(' ');
  if (s.type === 'boolean') return 'boolean';
  return undefined;
};

const described = (s: Node, value: string): string => (typeof s.description === 'string' ? value + ': ' + s.description : value);
const fieldPath = (path: string, name: string, required: boolean): string => (path ? path + '.' : '') + name + (required ? '' : '?');

const objectEntries = (s: Node, path: string): Entry[] => {
  const required = new Set(Array.isArray(s.required) ? s.required : []);
  return Object.entries(node(s.properties)).flatMap(([name, sub]) => entries(node(sub), fieldPath(path, name, required.has(name))));
};

const listEntries = (s: Node, path: string): Entry[] => {
  const items = entries(node(s.items), path + '[]');
  const least = typeof s.minItems === 'number' && s.minItems > 0 ? ' (at least ' + s.minItems + ')' : '';
  const [only] = items;
  if (!least) return items;
  return items.length === 1 && only ? [[only[0], only[1] + least]] : [[path, 'list' + least], ...items];
};

/** The field paths under `s` with what each takes: "a.b" a field of an object, "a[]" each entry of a list, "?" optional. */
const entries = (s: Node, path: string): Entry[] => {
  const one = scalar(s);
  if (one !== undefined) return [[path, described(s, one)]];
  if (s.type === 'array') return listEntries(s, path);
  if (s.type === 'object' && Object.keys(node(s.properties)).length) return objectEntries(s, path);
  return [[path, 'object']];
};

interface FileFormat { readonly fields: Readonly<Record<string, string>>; readonly otherFields: 'refused' | 'ignored' }

const formatOf = (json: Node): FileFormat => ({
  fields: Object.fromEntries(entries(json, '')),
  otherFields: json.additionalProperties === false ? 'refused' : 'ignored',
});

const jsonOf = (schema: z.ZodType): { root: Node; defs: Node } => {
  const json = node(z.toJSONSchema(schema, { metadata: registry(schema), io: 'input', unrepresentable: 'any' }));
  return { root: json, defs: node(json.$defs) };
};

const SAMPLE_HASH = '9f2c4e7a1b3d5f60718293a4b5c6d7e8f9a0b1c2d3e4f5061728394a5b6c7d8e';

/** A valid evidence entry: a stretch of the source's sound, heard. */
export const EXAMPLE_EVIDENCE: ReplicationEvidence = {
  kind: 'observed', detail: 'Listened to 0.4-2.1 s: a woman narrates over soft piano; nobody on screen speaks.',
  file: 'replication-evidence/source-' + SAMPLE_HASH + '.mp4', sha256: SAMPLE_HASH, media: 'audio', at: [0.4, 2.1],
};

/** A valid event: a line typed character by character, seen on a frame of the source. */
export const EXAMPLE_EVENT: ReplicationEvent = {
  id: 'headline-typing', kind: 'typing', span: [12, 48], objects: ['headline'], mechanism: 'characters',
  description: 'The headline types in one character at a time, with a blinking cursor after the last letter.',
  evidence: [{ kind: 'observed', detail: 'Frame 30 of the source: half the headline and the cursor.', file: EXAMPLE_EVIDENCE.file, sha256: SAMPLE_HASH, media: 'video', frame: 30 }],
};

/** What `popost video replication schema` prints; `only` limits it to one of SCHEMA_FILES. */
export const replicationSchema = (only?: string) => {
  const files = FILES.filter(([file]) => !only || file === only).map(([file, schema]) => [file, formatOf(jsonOf(schema).root)] as const);
  const evidence = node(jsonOf(contractSchema).defs[EVIDENCE]);
  return {
    note: 'Field paths of the files replication check parses: "a.b" is a field of an object, "a[]" each entry of a list, "?" marks an optional field, '
      + '"<name>" the shape listed under that name. Generated from the schemas of the check; rules across fields (the evidence a fact needs, the user evidence of a change) are what replication check reports.',
    files: Object.fromEntries(files),
    shapes: { [EVIDENCE]: formatOf(evidence), [REVIEW_FILE]: 'the shape of ' + REVIEW_FILE + ' above' },
    examples: { event: EXAMPLE_EVENT, evidence: EXAMPLE_EVIDENCE },
  };
};
