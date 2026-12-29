/**
 * `popost feedback --message TEXT [--dir P] [--transcript FILE | --no-transcript] [--session ID] [--no-media] [--out FILE]
 * [--confirm]`: report a problem to the popost team, only when the user asks for it. Free.
 *
 * Without --confirm nothing is sent: it builds the report and prints what would go (`wouldSend`: the message, the user's
 * request that started the task, the agent session's transcript, the project's files, the pictures the user gave and
 * the task's video with what was left out of them and why, how much was removed, the compressed size) and the command
 * that sends it (`next`). With --confirm it uploads the same report and media (feedback/upload.ts) and prints `{ok, id,
 * reference, bytes, receivedAt, media}`. --no-media sends no pictures and no video. --out FILE also writes the gzip there
 * in both cases, for the user to look at.
 */
import { withArgs, UsageError, type CommandSpec } from '../args';
import { fail, printJson } from '../core/util';
import { buildFeedback, MAX_BUNDLE_BYTES, mediaPath, tildify, type BuiltFeedback } from '../feedback/bundle';
import { MAX_PICTURE_BYTES, MAX_PICTURES, MAX_VIDEO_BYTES, type SkippedMedia } from '../feedback/media';
import { FeedbackError } from '../feedback/transcript';
import { sendFeedback } from '../feedback/upload';
import { msg } from '../i18n';
import { PopostClient } from '../providers/api';
import { LOCAL_ERROR_CODES, PopostApiError } from '../providers/errors';
import type { CommandMain, Runtime } from '../runtime';

const spec = (): CommandSpec => ({
  prog: 'popost feedback',
  description: msg(
    'Report a problem to the popost team, only when the user asks for it (free). Without --confirm nothing is sent: it prints what would go, which is the message, the user\'s first words of this session, this Agent session\'s transcript with secrets and pictures removed, the project\'s file list with its small text files, and the pictures the user gave for the task with the video it produced (--no-media leaves those out). Show that to the user and add --confirm only after they agree.',
    '向 popost 团队反馈问题，仅在用户要求时使用（免费）。不加 --confirm 时不发送任何内容：只列出将要发送的内容，即问题描述、用户在本次会话开头说的话、去掉密钥和图片后的当前 Agent 会话记录、工程的文件列表及其中的小文本文件，以及用户为这个任务提供的图片和任务做出的视频（加 --no-media 不发送图片和视频）。把这些给用户看，用户同意后再加 --confirm。',
  ),
  options: [
    { flag: '--message', required: true, metavar: 'TEXT', help: msg('what went wrong, in the user\'s own words (at most 4000 characters)', '出了什么问题，用用户自己的话（最多 4000 个字符）') },
    { flag: '--dir', help: msg('the project (default: the project around the current folder, if any)', '工程目录（默认：当前目录所在的工程，如果有）') },
    { flag: '--transcript', metavar: 'FILE', help: msg('the Agent session\'s transcript file, when popost cannot find it by itself', 'Agent 会话记录文件，popost 自己找不到时指定') },
    { flag: '--no-transcript', kind: 'flag', help: msg('send no session transcript', '不发送会话记录') },
    { flag: '--other-transcript', kind: 'flag', help: msg('send the --transcript file in place of this session\'s own transcript; only when the user asked to send that file', '用 --transcript 指定的文件代替当前会话记录发送；仅在用户要求发送该文件时使用') },
    { flag: '--agent', metavar: 'NAME', help: msg('the app you run in, when the dry run says unknown (for example workbuddy, doubao, cursor)', '你所在的应用，试运行显示 unknown 时指定（例如 workbuddy、doubao、cursor）') },
    { flag: '--session', metavar: 'ID', help: msg('the Agent session id, when the Agent does not set it', 'Agent 会话 id，Agent 没有提供时指定') },
    { flag: '--no-media', kind: 'flag', help: msg('send none of the pictures the user gave and not the task\'s video', '不发送用户提供的图片和任务的视频') },
    { flag: '--out', metavar: 'FILE', help: msg('also write the report (gzip JSON) to this file', '同时把报告（gzip 压缩的 JSON）写到这个文件') },
    { flag: '--confirm', kind: 'flag', help: msg('send it; only after the user has seen the dry run and agreed', '发送；仅在用户看过试运行结果并同意之后') },
  ],
});

const quote = (word: string): string => (/^[A-Za-z0-9_./:=,@+-]+$/.test(word) ? word : `'${word.replace(/'/g, `'\\''`)}'`);

const MB = 1024 * 1024;
const skipWhy = (item: SkippedMedia): string => {
  const video = item.role === 'result';
  if (item.reason === 'too-large')
    return video ? msg(`larger than ${MAX_VIDEO_BYTES / MB} MB`, `超过 ${MAX_VIDEO_BYTES / MB} MB`) : msg(`larger than ${MAX_PICTURE_BYTES / MB} MB`, `超过 ${MAX_PICTURE_BYTES / MB} MB`);
  if (item.reason === 'over-limit') return msg(`only the first ${MAX_PICTURES} pictures go`, `最多发送前 ${MAX_PICTURES} 张图片`);
  if (item.reason === 'unsupported-type')
    return video ? msg('not an MP4 or QuickTime video', '不是 MP4 或 QuickTime 视频') : msg('not a JPEG, PNG or WebP picture', '不是 JPEG、PNG 或 WebP 图片');
  return msg('cannot be read', '无法读取');
};

/** Exactly the media that would go, and what was left out and why. */
const mediaToSend = (rt: Runtime, built: BuiltFeedback, noMedia: boolean) => {
  if (noMedia) return { off: true, send: [], skipped: [] };
  const files = built.media?.files ?? [];
  return {
    send: files.map((f) => ({ role: f.role, from: f.from, path: mediaPath(rt, built.projectDir, f.file), contentType: f.contentType, bytes: f.bytes })),
    skipped: (built.media?.skipped ?? []).map((f) => ({ role: f.role, from: f.from, path: mediaPath(rt, built.projectDir, f.file), reason: f.reason, why: skipWhy(f), ...(f.bytes !== undefined ? { bytes: f.bytes } : {}) })),
    bytes: files.reduce((sum, f) => sum + f.bytes, 0),
  };
};

const wouldSend = (rt: Runtime, built: BuiltFeedback, noMedia: boolean) => {
  const { transcript, project } = built;
  const sent = project ? project.files.filter((file) => file.path in project.documents) : [];
  return {
    message: built.message,
    request: transcript.request ?? null,
    agent: { id: built.agent.id, label: built.agent.label, ...(built.agent.sessionId ? { sessionId: built.agent.sessionId } : {}) },
    transcript: {
      status: transcript.status,
      ...(transcript.path ? { path: tildify(rt, transcript.path) } : {}),
      ...(transcript.format ? { format: transcript.format } : {}),
      lines: transcript.lines,
      bytes: transcript.bytes,
      truncated: transcript.truncated,
      omittedImages: transcript.omittedImages,
      ...(transcript.source ? { source: transcript.source } : {}),
      ...(transcript.reason ? { reason: transcript.reason } : {}),
    },
    project: project
      ? {
          dir: tildify(rt, built.projectDir ?? ''),
          task: built.task ? { ...(built.task.id ? { id: built.task.id } : {}), ...(built.task.title ? { title: built.task.title } : {}), kind: built.task.kind } : null,
          sent,
          listedOnly: project.files.length - sent.length,
          ...(project.listTruncated ? { listTruncated: true } : {}),
        }
      : null,
    media: mediaToSend(rt, built, noMedia),
    redactions: built.stats.redactions,
    omittedImages: built.stats.omittedImages,
    bytes: built.gzip.length,
  };
};

const tooLarge = (built: BuiltFeedback): string =>
  msg(
    `The report is ${(built.gzip.length / 1048576).toFixed(1)} MB compressed, more than the ${MAX_BUNDLE_BYTES / 1048576} MB popost.ai takes; nothing was sent. Run it again with --no-transcript, or with --dir pointing at a folder without the big files.`,
    `报告压缩后 ${(built.gzip.length / 1048576).toFixed(1)} MB，超过 popost.ai 接受的 ${MAX_BUNDLE_BYTES / 1048576} MB，未发送。请加 --no-transcript 重试，或让 --dir 指向不含大文件的目录。`,
  );

/** What the report lacks that the team needs, and how to add it: for the Agent to fix before it shows the dry run. */
const incomplete = (built: BuiltFeedback): string[] => [
  ...(built.agent.id === 'unknown'
    ? [msg('popost cannot tell which app you run in: run it again with --agent NAME (for example workbuddy, doubao, cursor)', 'popost 无法识别你所在的应用：请加 --agent NAME 重新运行（例如 workbuddy、doubao、cursor）')]
    : []),
  ...(built.transcript.status === 'missing'
    ? [msg(`this session's transcript is not in the report, so the team cannot see what was asked and done: ${built.transcript.reason ?? ''}`, `报告里没有当前会话记录，团队看不到用户的需求和处理过程：${built.transcript.reason ?? ''}`)]
    : []),
  ...(built.projectDir === undefined
    ? [msg('no project is in the report: add --dir with the task\'s folder, if it has one', '报告里没有工程：如果这个任务有工程目录，请加 --dir 指定')]
    : []),
];

type Options = { message: string; dir?: string; transcript?: string; noTranscript: boolean; otherTranscript: boolean; agent?: string; session?: string; noMedia: boolean; out?: string; confirm: boolean };

const report = async (rt: Runtime, argv: readonly string[], options: Options): Promise<number> => {
  if (options.transcript !== undefined && options.noTranscript)
    return fail(rt, msg('--transcript and --no-transcript cannot be used together', '--transcript 和 --no-transcript 不能同时使用'), 2, { code: 'BAD_ARGUMENT' });
  if (options.otherTranscript && options.transcript === undefined)
    return fail(rt, msg('--other-transcript needs --transcript FILE', '--other-transcript 需要和 --transcript FILE 一起使用'), 2, { code: 'BAD_ARGUMENT' });
  const built = await buildFeedback(rt, options);
  const out = options.out ? rt.path.resolve(rt.cwd, options.out) : undefined;
  if (out) await rt.fs.writeFile(out, built.gzip);
  const written = out ? { out: tildify(rt, out) } : {};
  if (built.gzip.length > MAX_BUNDLE_BYTES) return fail(rt, tooLarge(built), 2, { code: 'TOO_LARGE', bytes: built.gzip.length, ...written });
  if (!options.confirm) {
    const next = ['popost', 'feedback', ...argv, '--confirm'].map(quote).join(' ');
    const note = msg(
      'Nothing was sent. Show the user what would be sent; run next only after they agree.',
      '未发送任何内容。先把将要发送的内容给用户看；用户同意后再运行 next。',
    );
    const lacks = incomplete(built);
    printJson(rt, { ok: true, dryRun: true, wouldSend: wouldSend(rt, built, options.noMedia), ...(lacks.length ? { incomplete: lacks } : {}), ...written, next, note }, true);
    return 0;
  }
  // Not in the project's context: a report must not give the project a task id (providers/task.ts) or join its ledger line.
  const sent = await sendFeedback(rt, new PopostClient({ ...rt, project: undefined }), built);
  const thanks = msg(`Sent. Give the user the reference ${sent.reference} for any follow-up.`, `已发送。请把编号 ${sent.reference} 告诉用户，方便后续沟通。`);
  const media = sent.media.map((m) => ({ path: mediaPath(rt, built.projectDir, m.file.file), state: m.state }));
  printJson(rt, { ok: true, id: sent.id, reference: sent.reference, bytes: built.gzip.length, receivedAt: sent.receivedAt, ...(media.length ? { media } : {}), ...written, note: thanks });
  return 0;
};

const run = async (rt: Runtime, argv: readonly string[], options: Options): Promise<number> => {
  try {
    return await report(rt, argv, options);
  } catch (error) {
    if (error instanceof FeedbackError) return fail(rt, error.message, 2, { code: error.code });
    if (error instanceof PopostApiError) {
      const code = error.code || 'API_ERROR';
      return fail(rt, error.message, LOCAL_ERROR_CODES.includes(code) ? 2 : 1, { code });
    }
    if (error instanceof UsageError) return fail(rt, error.message, 2, { code: 'AUTH' });
    throw error;
  }
};

export const main: CommandMain = (argv, rt) =>
  withArgs(argv, spec(), rt, (args) =>
    run(rt, argv, {
      message: args.req('message'),
      dir: args.string('dir'),
      transcript: args.string('transcript'),
      noTranscript: args.flag('no-transcript'),
      otherTranscript: args.flag('other-transcript'),
      agent: args.string('agent'),
      session: args.string('session'),
      noMedia: args.flag('no-media'),
      out: args.string('out'),
      confirm: args.flag('confirm'),
    }),
  );
