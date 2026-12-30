/**
 * `popost video` commands that turn a project into pictures and a video: check, frame, render, capture, preview, and
 * the group scene (check, write). Each prints one JSON document. A project with errors prints its problems with
 * exit code 2; paths in the output are as the user typed them.
 */
import { printJson } from '../../core/util';
import { currentLang } from '../../i18n';
import type { Runtime } from '../../runtime';
import { readUserJson, readUserText } from '../../workflow/io';
import { CaptureError, capturePage, outlinePage, stillPage, type CaptureStep } from '../capture/index';
import { buildPage } from '../compile/index';
import { envModel, type Model } from '../plan/model';
import { noteFilm, syncVideoProject } from '../preview/cloud';
import { openPreview, PreviewInputError } from '../preview/index';
import { checkLayout, frameFormatOf, renderFrame, renderFrames, renderVideo, RenderRangeError } from '../render/index';
import { windowSheet } from '../render/window-sheet';
import { reviewRender, SOUNDLESS } from '../render/record';
import { ProjectError } from '../render/session';
import { BrowserStepTimeoutError } from '../render/browser-step';
import type { SceneText } from '../scene/author';
import { checkScenes, shotFileName } from '../scene/check';
import { readCues } from '../scene/cues';
import { sourcePictureProblems } from '../source/used';
import { cadenceProblems } from '../project/check-cadence';
import { windowProblems } from '../project/check-window';
import { FontError } from '../../fonts/palette';
import { addFonts } from '../scene/fonts';
import { addLibrary, LIBRARIES, LibraryError } from '../scene/library';
import { writeScenes } from '../scene/write';
import { readFacts } from '../template/facts';
import { captionSizeProblems } from '../template/project';
import { projectReadingProblems, projectSceneSources, readingOfFacts } from '../elements/findings';
import type { Problem, Project } from '../types';
import { command, userPath, VideoCommandError, type Body, type Commands } from './shared';
import { sceneExample } from './example';
import { REPLICATION_FILE } from '../replication/contract';
import { preRenderProblems } from '../replication/production';
import { speechGate, type SpeechGate } from '../sound/speech-gate';
import { finishedLengthProblems, type TimelineLength } from '../project/check-length';
import { soundlessFilmProblems } from '../project/check-soundless';
import { readLengthAsked, referenceSeconds } from '../project/length-asked';
import { sittingProblemsBeforeDelivery, sittingStatus } from '../generate/sitting-review';

const PROJECT = { name: 'project-dir', help: 'the directory that holds video.json' } as const;
const SCALE = { flag: '--scale', kind: 'number', help: 'size of the picture against the canvas, for example 0.5' } as const;

const errorsIn = (problems: readonly Problem[]): number => problems.filter((p) => p.level === 'error').length;

/** What a render says of its clips' speech: what the captions and the cuts follow, and the clips not measured. */
const speechFields = (gate: SpeechGate) => (gate.playing.length ? { speechTiming: gate.timing, ...(gate.unmeasured.length ? { unmeasured: gate.unmeasured } : {}) } : {});

/**
 * What check finds in a project besides its build: with layout, text that does not fit its box (Chrome); the captions
 * against the reference's size (the record template fill keeps, template/facts.ts); the reading of the reference's
 * frames (an effect a preset replaced, the layout changed, the platform's words shown); the pictures the sources gave
 * that the project does not show; footage whose frame rate stutters where it moves; windows that crop much of their
 * picture, and the openings overlays leave over footage (measured in Chrome unless browser is false).
 */
const projectProblems = async (rt: Runtime, dir: string, page: Awaited<ReturnType<typeof buildPage>>, layout: boolean, browser = true): Promise<Problem[]> => {
  const measured = layout && page.resolved ? await checkLayout(rt, dir) : [];
  const root = userPath(rt, dir);
  const facts = page.project ? await readFacts(rt, root) : undefined;
  const sizes = facts && page.project ? captionSizeProblems({ template: facts }, page.project) : [];
  const reading = facts && page.project ? projectReadingProblems(readingOfFacts(facts, (p) => rt.path.relative(rt.cwd, rt.path.resolve(root, p))), page.project, await projectSceneSources(rt, root, page.project)) : [];
  const unused = page.project ? await sourcePictureProblems(rt, root, page.project) : [];
  // Clips whose rate makes them stutter where they move, and windows that crop much of their picture: both read the files.
  const paced = page.project && page.resolved && page.facts ? await cadenceProblems(rt, root, page.project, page.resolved, page.facts) : [];
  const windows = page.project && page.resolved && page.facts ? await windowProblems(rt, root, dir, page.project, page.resolved, page.facts, { browser }) : [];
  return [...page.problems, ...measured, ...sizes, ...reading, ...unused, ...paced, ...windows, ...(page.resolved ? await lengthProblems(rt, root, page.resolved) : [])];
};

/** The length of a project made from a reference against the reference's, or the length the user asked for (project/check-length.ts). */
const lengthProblems = async (rt: Runtime, root: string, timeline: TimelineLength): Promise<Problem[]> => {
  const facts = await readFacts(rt, root);
  return finishedLengthProblems({
    timeline, asked: await readLengthAsked(rt, root), referenceSeconds: await referenceSeconds(rt, root),
    ...(facts ? { shots: { fps: facts.canvas.fps, shots: facts.shots.map((s) => ({ index: s.index, segment: s.segment, frames: s.frames })) } } : {}),
  });
};

/**
 * The failures of the making half that the caller can fix: a project with errors (printed with its problems), a frame
 * the video does not have, a capture plan that cannot be recorded, a preview input that is not what it should be.
 */
const making = (body: Body): Body => async (args, rt) => {
  try {
    return await body(args, rt);
  } catch (error) {
    if (error instanceof ProjectError) {
      printJson(rt, { ok: false, error: error.message, problems: error.problems });
      return 2;
    }
    if (error instanceof RenderRangeError || error instanceof CaptureError || error instanceof PreviewInputError || error instanceof BrowserStepTimeoutError) throw new VideoCommandError(error.message);
    throw error;
  }
};

const check = command(
  'check video.json: the schema, the rules, the files, windows that crop their picture and the openings overlays leave over footage (measured in Chrome at a few moments, kept in .cache/openings), and, in a project template fill made, the captions\' size against the reference\'s; --layout also opens the page and reports text that does not fit its box',
  { positionals: [PROJECT], options: [{ flag: '--layout', kind: 'flag', help: 'measure the text in the page too (needs Chrome)' }] },
  making(async (args, rt) => {
    const dir = args.req('project-dir');
    const page = await buildPage(rt, dir);
    // The sound is often the last thing to go into a project: until the render, a film without any is a warning.
    const mute = page.resolved ? await soundlessFilmProblems(rt, userPath(rt, dir), page.resolved, { shown: dir, final: false, ...(page.project ? { project: page.project } : {}) }) : [];
    const problems = [...await projectProblems(rt, dir, page, args.flag('layout')), ...mute];
    const errors = errorsIn(problems);
    printJson(rt, { ok: errors === 0, frames: page.resolved?.frames ?? 0, segments: page.resolved?.segments.length ?? 0, items: page.resolved?.items.length ?? 0, errors, problems });
    return errors ? 2 : 0;
  }),
);

/** Problems once, in order: the same level, place and message from two checks is one problem. */
const once = (problems: readonly Problem[]): Problem[] => {
  const seen = new Set<string>();
  return problems.filter((p) => { const key = p.level + '|' + p.at + '|' + p.message; if (seen.has(key)) return false; seen.add(key); return true; });
};

const preflight = command(
  'every check before a render, in one call, so that one round corrects them all: the project (check --layout), its scenes (scene check), the verdict on every sitting whose clips it uses (sitting check) and, for a strict replication, the contract, the plan against the compiled timeline and the audio inventory (what replication check --artifact finds, but the review of the video)',
  { positionals: [PROJECT], options: [{ flag: '--no-browser', kind: 'flag', help: 'leave out the two checks that open Chrome (the text that does not fit its box, the scenes)' }] },
  making(async (args, rt) => {
    const dir = args.req('project-dir');
    const browser = !args.flag('no-browser');
    const page = await buildPage(rt, dir);
    const project = await projectProblems(rt, dir, page, browser, browser);
    const scenes = browser && page.resolved && errorsIn(page.problems) === 0 ? (await checkScenes(rt, dir)).problems : [];
    const replication = await preRenderProblems(rt, userPath(rt, dir), page.resolved);
    const speech = (await speechGate(rt, userPath(rt, dir), dir)).problem;
    // The clips of each sitting were looked at side by side (generate/sitting-review.ts).
    const sittings = sittingProblemsBeforeDelivery(await sittingStatus(rt, userPath(rt, dir)), dir);
    const mute = page.resolved ? await soundlessFilmProblems(rt, userPath(rt, dir), page.resolved, { shown: dir, final: true, ...(page.project ? { project: page.project } : {}) }) : [];
    const problems = once([...project, ...scenes, ...replication, ...(speech ? [speech] : []), ...mute, ...sittings]);
    const errors = errorsIn(problems);
    printJson(rt, {
      ok: errors === 0, errors, checked: ['project', ...(browser ? ['layout', 'scenes'] : []), ...(replication.length || (await rt.fs.stat(rt.path.join(userPath(rt, dir), REPLICATION_FILE))) ? ['replication'] : [])],
      counts: { project: errorsIn(project), scenes: errorsIn(scenes), replication: errorsIn(replication), speech: speech?.level === 'error' ? 1 : 0, ...(mute.length ? { sound: errorsIn(mute) } : {}), ...(sittings.length ? { sittings: errorsIn(sittings) } : {}) }, problems,
      next: errors ? 'Correct every error above, then run preflight again.' : 'popost video render ' + dir + ' --out <the MP4>',
    });
    return errors ? 2 : 0;
  }),
);

/** "0,3,13" as frame numbers; anything else is the user's to fix. */
const framesOf = (typed: string): number[] => {
  const frames = typed.split(',').map((s) => s.trim()).filter(Boolean).map(Number);
  if (!frames.length || frames.some((n) => !Number.isInteger(n) || n < 0))
    throw new VideoCommandError('--frames takes frame numbers from 0 separated by commas, for example 0,45,90; got "' + typed + '".');
  return frames;
};

const frame = command(
  'draw frames of the project: one with --frame N --out f.jpg, or many in one browser session with --frames 0,45,90 --out dir --format jpg (dir/f000045.jpg ...), which is much faster than one command a frame; or with --item ID --out window.jpg the window of one clip or picture (a video or image track, or a segment whose base is footage or a picture, seen through the opening its overlay leaves when it frames it): the part of the video its box covers at a few moments side by side, above the whole picture of its file with the part the box keeps outlined, to see whether a crop keeps the shot\'s focus. A .jpg is for looking at (every picture an agent opens is sent to its model, and a JPEG is a fifth to a tenth of the PNG): without --scale it is drawn at most at about 1.15 megapixels, the size a model looks at; a .png keeps exact pixels at the canvas size',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--frame', kind: 'int', help: 'the frame number, from 0' },
      { flag: '--frames', help: 'frame numbers separated by commas; --out is then a directory' },
      { flag: '--out', required: true, help: 'the picture to write: name it .jpg to look at it (a fifth to a tenth of the bytes of a PNG; every picture an agent opens is sent to its model), .png for exact pixels (a directory with --frames)' },
      { flag: '--format', help: 'with --frames: jpg (to look at) or png (exact pixels, the default)' },
      { flag: '--item', help: 'the id of a video or image track, or of a segment with a footage or picture base: writes its window sheet to --out (a .jpg)' },
      SCALE,
    ],
  },
  making(async (args, rt) => {
    const out = args.req('out');
    const scale = args.number('scale');
    const many = args.string('frames');
    const n = args.number('frame');
    const item = args.string('item');
    if (item !== undefined) {
      if (many !== undefined || n !== undefined) throw new VideoCommandError('--item draws its own moments: leave out --frame and --frames.');
      if (frameFormatOf(out) !== 'jpeg') throw new VideoCommandError('Name the window sheet .jpg: it is a picture to look at.');
      printJson(rt, { ok: true, ...(await windowSheet(rt, { projectDir: args.req('project-dir'), id: item, out })) });
      return;
    }
    if ((many === undefined) === (n === undefined)) throw new VideoCommandError('Give either --frame N (one picture) or --frames N,N,... (a directory of pictures), or --item ID (the window of a clip or picture).');
    const format = args.string('format');
    if (format !== undefined && format !== 'jpg' && format !== 'png') throw new VideoCommandError('Choose --format jpg or --format png.');
    if (format !== undefined && many === undefined) throw new VideoCommandError('--format goes with --frames; for one frame, name --out .jpg or .png.');
    if (many !== undefined) {
      const r = await renderFrames(rt, { projectDir: args.req('project-dir'), frames: framesOf(many), outDir: out, ...(scale === undefined ? {} : { scale }), ...(format === 'jpg' ? { format: 'jpeg' as const } : {}) });
      printJson(rt, { ok: true, dir: out, frames: r.files, width: r.width, height: r.height });
      return;
    }
    const r = await renderFrame(rt, { projectDir: args.req('project-dir'), frame: n ?? 0, out, ...(scale === undefined ? {} : { scale }) });
    printJson(rt, { ok: true, out, frame: n, width: r.width, height: r.height });
  }),
);

const render = command(
  'render the project to an MP4: frames drawn in Chrome, encoded with ffmpeg with the sound mixed in; next names the compare to run and the look that shows what was never looked at, a warning says when the render before it was never compared, and problems says when the music ends before the video does. review.unseen lists the shots and transitions no look showed in the state this render shows them, and deliverable stays false until every one was looked at once (popost video look) and every worst shot of the last compare since it. Each shot is kept in the project (.cache/render-chunks), so a render after a local fix draws only the shots it changed: chunks says how many there are and how many were copied, and drawnShots which shots the drawn ones show (a shot a fix left alone keeps the look it had). The frames extracted from video materials (.cache/video) are removed once the MP4 is written, except what an open Studio shows (framesFreedBytes); the next command that needs them extracts them again. A project that plays speaking AI clips whose speech is not measured yet (popost video speech-check) is refused when something can measure it, and so is one that plays no sound but effects although its reference has lines or music; --draft renders it anyway as a draft that is never delivered',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--out', required: true, help: 'the MP4 to write' },
      SCALE,
      { flag: '--pages', kind: 'int', help: 'Chrome pages that draw side by side (default: by the size of the job, or POPOST_RENDER_PAGES)' },
      { flag: '--no-reuse', kind: 'flag', help: 'draw everything again: a screenshot of every frame, also of frames that did not change, and no shot copied from the render before' },
      { flag: '--cloud', kind: 'string', help: 'auto (default): when a popost.ai account is connected and its cloud sync is on, sync the project to it after the render and report "cloud"; off: send nothing' },
      { flag: '--draft', kind: 'flag', help: 'render although speaking clips have no measured speech yet, or the video plays no sound: a draft to look at, never delivered (readback and compare say so); run speech-check and render again without it for the video you deliver' },
    ],
  },
  making(async (args, rt) => {
    const out = args.req('out');
    const projectDir = args.req('project-dir');
    const scale = args.number('scale');
    const pages = args.number('pages');
    const cloudArg = args.string('cloud');
    if (cloudArg !== undefined && cloudArg !== 'auto' && cloudArg !== 'off') throw new VideoCommandError('Choose --cloud auto or --cloud off.');
    // A final video waits for measured speech (sound/speech-gate.ts); --draft renders one that is never delivered.
    const gate = await speechGate(rt, userPath(rt, projectDir), projectDir);
    const draft = gate.problem?.level === 'error' ? gate.unmeasured : undefined;
    if (draft && !args.flag('draft')) {
      printJson(rt, { ok: false, error: gate.problem?.message, unmeasured: gate.unmeasured, problems: [gate.problem], next: 'popost video speech-check ' + projectDir + ', then render again' });
      return 2;
    }
    // So does one that plays no sound but effects although its reference has lines or music (project/check-soundless.ts).
    const built = await buildPage(rt, projectDir, { timelineOnly: true }), timeline = built.resolved;
    const mute = timeline ? await soundlessFilmProblems(rt, userPath(rt, projectDir), timeline, { shown: projectDir, final: true, ...(built.project ? { project: built.project } : {}) }) : [];
    if (mute.length && !args.flag('draft')) {
      printJson(rt, { ok: false, error: mute[0]?.message, problems: mute, next: 'Give the video its sound, then popost video preflight ' + projectDir + ' and render again. To look at the pictures before that: the same render with --draft' });
      return 2;
    }
    const r = await renderVideo(rt, { projectDir, out, ...(scale === undefined ? {} : { scale }), ...(pages === undefined ? {} : { pages }), ...(args.flag('no-reuse') ? { reuse: false } : {}) });
    // The record of renders counts the review rounds for compare and keeps the shots looks cover; the render is done whatever becomes of it.
    // A draft is recorded as one with why it is one, so that neither compare nor readback delivers it later.
    const drafted = [...(draft ?? []), ...(mute.length ? [SOUNDLESS] : [])];
    const { delivery, ...review } = await reviewRender(rt, projectDir, out, { ...(drafted.length ? { draft: drafted } : {}), ...(r.units ? { units: r.units, fps: r.fps } : {}), ...(r.unplaced ? { unplaced: r.unplaced } : {}) })
      .catch((e: unknown) => ({ next: 'popost video compare <reference video> ' + out, note: 'The record of renders could not be written (' + (e instanceof Error ? e.message : String(e)) + '), so compare cannot count rounds.', delivery: undefined }));
    const strict = await rt.fs.stat(rt.path.join(userPath(rt, projectDir), REPLICATION_FILE));
    // The MP4 is written: with a connected account whose cloud sync is on, the project follows. It adds a field, never an error.
    // Where the film is, for the save: a draft is never delivered, so it is not the project's film.
    if (!draft && !mute.length) await noteFilm(rt, userPath(rt, projectDir), out).catch(() => undefined);
    const cloud = cloudArg === 'off' ? undefined : await syncVideoProject(rt, projectDir, currentLang());
    // The finished length against the reference's (project/check-length.ts): said with the render, which is then not the video to deliver.
    // The render knows its length, not its shots: popost video check names the shots that add most.
    const length = await lengthProblems(rt, userPath(rt, projectDir), { canvas: { fps: r.fps }, frames: r.frames, segments: [] });
    const problems = [...r.problems, ...(gate.problem ? [gate.problem] : []), ...mute, ...length];
    // What is left before delivery: the shots and transitions no look showed yet (render/seen.ts), after the compare.
    const left = delivery?.left.length ? ' ' + delivery.left.join(' ') : '';
    printJson(rt, { ok: true, out, frames: r.frames, width: r.width, height: r.height, fps: r.fps, seconds: Number((r.ms / 1000).toFixed(1)), msPerFrame: Math.round(r.ms / r.frames), pages: r.pages, reused: r.reused, ...(r.chunks ? { chunks: r.chunks } : {}), ...(r.framesFreedBytes ? { framesFreedBytes: r.framesFreedBytes } : {}), ...review,
      ...(left ? { next: review.next + '.' + left } : {}),
      ...speechFields(gate),
      ...(problems.length ? { problems } : {}),
      ...(cloud ? { cloud } : {}),
      ...(delivery ? { review: delivery.review, deliverable: delivery.deliverable && !length.length && !mute.length } : length.length || mute.length ? { deliverable: false } : {}),
      ...(strict ? { artifactReady: true, requirementsMet: null, qualityStatus: 'needs_review', next: 'popost video replication check ' + projectDir + ' --artifact ' + out + left } : {}),
      ...(draft ? { draft: true, deliverable: false, next: 'This is a draft: ' + draft.length + ' speaking clip' + (draft.length === 1 ? ' has' : 's have') + ' no measured speech, so it is never delivered. Run popost video speech-check ' + projectDir + ', fill or check again, then render again without --draft.' }
        : mute.length ? { draft: true, deliverable: false, next: 'This is a draft: the video plays no sound, so it is never delivered. Give it its sound (the problem above says how), run popost video preflight ' + projectDir + ', then render again without --draft.' } : {}),
    });
  }),
);

/** "1280x720" -> [1280, 720]; the range is left to the capture's own check, which names it. */
const sizeOf = (text: string): [number, number] => {
  const m = /^(\d+)x(\d+)$/.exec(text.trim());
  if (!m) throw new VideoCommandError('--size takes the window size as WIDTHxHEIGHT in CSS pixels, for example 1280x720; got "' + text + '".');
  return [Number(m[1]), Number(m[2])];
};

const capture = command(
  'record a web page as footage, frame by frame, following a plan of steps that scroll, zoom, highlight, point, click and type; --outline lists its headings, the elements a plan can point at and what covers the window instead',
  {
    positionals: [{ name: 'url', help: 'http://, https:// or file:// address of the page' }],
    options: [
      { flag: '--out', help: 'the MP4 to write (needed unless --outline)' },
      { flag: '--size', default: '1280x720', help: 'window size in CSS pixels' },
      { flag: '--fps', kind: 'number', default: 30 },
      SCALE,
      { flag: '--zoom', kind: 'number', help: 'lay the page out this many times larger (1 to 4), as in a narrower window, so that its text is readable in the video; plan positions are in that window\'s pixels' },
      { flag: '--dark', kind: 'flag', help: 'ask the page for its dark colour scheme' },
      { flag: '--plan', help: 'a JSON list of steps: {"hold":30} {"scroll":{"to":"bottom","frames":90}} {"zoom":{"to":"css","frames":20}} {"highlight":{"to":"css"}} {"clear":10} {"point":{"to":"css"}} {"hover":"css"} {"click":"css"} {"type":{"into":"css","text":"..."}} {"pointer":"hide"} {"wait":800}; default: hold one second, scroll to the bottom in five, hold one' },
      { flag: '--hide', help: 'CSS selectors to remove first, separated by commas (a cookie banner, a language pop-up: --outline lists them as overlays)' },
      { flag: '--outline', kind: 'flag', help: 'list the headings with their positions in px, the elements a plan can point at (targets) and what covers the window (overlays), with selectors and boxes in page px' },
      { flag: '--still', metavar: 'PNG', help: 'write one picture of the page instead of a video, for a scene that shows it' },
      { flag: '--at', help: 'with --still: where the window sits, a selector or px from the top (default: the top)' },
      { flag: '--full-page', kind: 'flag', help: 'with --still: the whole page in one tall picture' },
      { flag: '--caption-band', kind: 'number', metavar: 'Y', help: 'the top of the video\'s caption band: a fraction of the height (the y of slots.captions.box) or pixels of the video; a zoom then ends with its element above the band when it can, and a highlight under the band is noted' },
    ],
  },
  making(async (args, rt) => {
    const [width, height] = sizeOf(args.string('size') ?? '1280x720');
    const hide = (args.string('hide') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const zoom = args.number('zoom');
    if (zoom !== undefined && !(zoom >= 1 && zoom <= 4)) throw new VideoCommandError('--zoom lays the page out that many times larger, from 1 to 4 (1.5 makes a 960x720 recording show the page as in a 640x480 window); got ' + zoom + '.');
    const scale = args.number('scale');
    const common = { url: args.req('url'), width, height, ...(args.flag('dark') ? { colorScheme: 'dark' as const } : {}), ...(hide.length ? { hide } : {}), ...(zoom === undefined ? {} : { zoom }) };
    if (args.flag('outline')) {
      const o = await outlinePage(rt, { ...common, ...(scale === undefined ? {} : { scale }) });
      printJson(rt, { ok: true, title: o.title, pageHeight: o.pageHeight, width: o.width, height: o.height, maxScroll: Math.max(0, o.pageHeight - o.height), stillScale: o.stillScale, text: o.text, sections: o.sections, targets: o.targets, overlays: o.overlays });
      return;
    }
    const still = args.string('still');
    if (still) {
      const at = args.string('at');
      const s = await stillPage(rt, { ...common, out: still, ...(scale === undefined ? {} : { scale }), ...(at === undefined ? {} : { at: /^\d+(\.\d+)?$/.test(at) ? Number(at) : at }), ...(args.flag('full-page') ? { fullPage: true } : {}) });
      printJson(rt, { ok: true, still, width: s.width, height: s.height, pageHeight: s.pageHeight, y: s.y, stillScale: s.stillScale, text: s.text, overlays: s.overlays, notes: s.notes });
      return;
    }
    const out = args.string('out');
    if (!out) throw new VideoCommandError('Missing --out <out.mp4>: the video to write. Or pass --outline to list what is on the page, or --still <out.png> for one picture of it.');
    const fps = args.number('fps') ?? 30;
    const planFile = args.string('plan');
    const steps = planFile ? ((await readUserJson(rt, planFile)) as CaptureStep[]) : [{ hold: fps }, { scroll: { to: 'bottom', frames: fps * 5 } }, { hold: fps }];
    const band = args.number('caption-band');
    // Pixels of the video (above 1) or a fraction of its height: what the template gives is a fraction.
    const captionBand = band === undefined ? undefined : band > 1 ? band / (height * (scale ?? 1)) : band;
    const r = await capturePage(rt, { ...common, out, fps, steps, ...(scale === undefined ? {} : { scale }), ...(captionBand === undefined ? {} : { captionBand }) });
    printJson(rt, { ok: true, out, frames: r.frames, width: r.width, height: r.height, fps: r.fps, pageHeight: r.pageHeight, seconds: Number((r.ms / 1000).toFixed(1)), text: r.text, notes: r.notes });
  }),
);

/** Waits until the host aborts the command; without a signal, until the process is stopped (Ctrl+C), like popost serve. */
const untilStopped = (rt: Runtime): Promise<void> =>
  new Promise<void>((resolve) => {
    if (rt.signal?.aborted) resolve();
    rt.signal?.addEventListener('abort', () => resolve(), { once: true });
  });

const preview = command(
  'the preview debugger on 127.0.0.1: any frame, the timeline, the measurements; --edit makes it an editor of video.json. Runs until stopped',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--reference', help: 'the reference video, shown beside the stage' },
      { flag: '--measure', help: 'the measurement of the render (default: measure.json in the project)' },
      { flag: '--reference-measure', help: 'the measurement of the reference (default: reference.measure.json in the project)' },
      { flag: '--port', kind: 'int', help: 'default 4317, or any free port when it is taken; 0 for any free port' },
      { flag: '--cloud', kind: 'string', help: 'auto (default): sync with the connected account, or connect one from the Save to Cloud button; off: local saves only' },
      { flag: '--edit', kind: 'flag', help: 'select, move, retime and retype in the page; each edit is checked, then written to video.json' },
    ],
  },
  making(async (args, rt) => {
    const projectDir = args.req('project-dir');
    const edit = args.flag('edit');
    const cloud=args.string('cloud');if(cloud!==undefined&&cloud!=='auto'&&cloud!=='off')throw new Error('Choose --cloud auto or --cloud off.');
    const optional = { reference: args.string('reference'), measure: args.string('measure'), referenceMeasure: args.string('reference-measure'), port: args.number('port') };
    const given = Object.fromEntries(Object.entries(optional).filter(([, v]) => v !== undefined));
    const server = await openPreview(rt, { projectDir, ...given,cloud:cloud!=='off', ...(edit ? { edit: true } : {}) });
    printJson(rt, {
      ok: true, url: server.url, project: projectDir, mode: edit ? 'edit' : 'read-only',
      note: (edit ? 'Edits in the page are checked, then written to video.json; the first one keeps the file as it was in video.json.bak. ' : '')
        + 'It reloads when video.json, an asset or a measurement changes. Stop it with Ctrl+C.',
    });
    await untilStopped(rt);
    await server.close();
  }),
);

const sceneCheck = command(
  'open every scene of the project in the renderer: a script that fails, content outside the canvas, a marked place too small, nothing drawn, text that arrives too late, a nearly empty picture, numbers no file of the project holds; per scene the share of its middle picture that stands out from the ground (fill)',
  { positionals: [PROJECT], options: [{ flag: '--shots', help: 'a directory to keep three frames of each scene in (segment-NN-fFRAME.png, NN from 01); a warning names the one to open' }] },
  making(async (args, rt) => {
    const shotsDir = args.string('shots');
    const r = await checkScenes(rt, args.req('project-dir'), undefined, shotsDir ? { shotsDir } : {});
    const shots = shotsDir ? r.shots.map((s) => ({ ...s, file: rt.path.join(shotsDir, shotFileName(s.k, s.frame)) })) : [];
    if (shotsDir) await rt.fs.mkdir(userPath(rt, shotsDir));
    for (const s of shots) await rt.fs.writeFile(userPath(rt, s.file), s.png);
    const root = userPath(rt, args.req('project-dir'));
    const project = await rt.fs.readText(rt.path.join(root, 'video.json')).then((t) => JSON.parse(t) as Project, () => undefined);
    const problems = [...r.problems, ...(project && Array.isArray(project.segments) && Array.isArray(project.materials) ? await sourcePictureProblems(rt, root, project) : [])];
    const errors = errorsIn(problems);
    printJson(rt, { ok: errors === 0, opened: new Set(r.shots.map((s) => s.k)).size, errors, problems, scenes: r.scenes, ...(shotsDir ? { shots: shots.map((s) => s.file) } : {}) });
    return errors ? 2 : 0;
  }),
);

/** The model POPOST_LLM_* names; a missing or broken setting is an error the user can fix. */
export const configuredModel = (rt: Runtime): Model => {
  let model: Model | undefined;
  try {
    model = envModel(rt);
  } catch (error) {
    throw new VideoCommandError(error instanceof Error ? error.message : String(error));
  }
  if (!model) throw new VideoCommandError('No model is configured. Set POPOST_LLM_URL, POPOST_LLM_MODEL and POPOST_LLM_KEY (a model that reads pictures).');
  return model;
};

/** --brief: the text itself, or a file that holds it. */
export const briefOf = async (rt: Runtime, given: string): Promise<string> => ((await rt.fs.stat(userPath(rt, given)))?.isFile ? readUserText(rt, given) : given);

/** "1,3" -> the segments 0 and 2. */
const onlyOf = (text: string | undefined): number[] | undefined => {
  if (text === undefined) return undefined;
  const list = text.split(',').map((x) => Number(x.trim()));
  if (list.some((n) => !Number.isInteger(n) || n < 1)) throw new VideoCommandError('--only takes segment numbers from 1, separated by commas, for example 1,3; got "' + text + '".');
  return list.map((n) => n - 1);
};

const sceneWrite = command(
  'a model writes the scene of every scene segment from frames of the reference at the segment\'s time, is sent the check\'s problems until it passes, then is shown its own frames beside the reference\'s. Needs POPOST_LLM_* (a model that reads pictures)',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--reference', required: true, help: 'the reference video' },
      { flag: '--brief', required: true, help: 'the new subject: the text, or a file that holds it' },
      { flag: '--texts', help: 'texts a reader found in the reference (a JSON list of { text, from, to, box, role })' },
      { flag: '--only', help: 'segment numbers from 1 to write, for example 1,3 (default: every scene segment)' },
      { flag: '--offset', kind: 'number', default: 0, help: 'seconds of the reference where the project starts' },
      { flag: '--attempts', kind: 'int', default: 3, help: 'answers allowed until the check passes, each time a scene is (re)written' },
      { flag: '--rounds', kind: 'int', default: 1, help: 'times the model is shown its own frames beside the reference\'s' },
    ],
  },
  making(async (args, rt) => {
    const model = configuredModel(rt);
    const textsFile = args.string('texts');
    const only = onlyOf(args.string('only'));
    const r = await writeScenes(rt, {
      projectDir: args.req('project-dir'), reference: args.req('reference'), brief: await briefOf(rt, args.req('brief')), model,
      ...(textsFile ? { texts: (await readUserJson(rt, textsFile)) as SceneText[] } : {}), ...(only ? { only } : {}),
      offset: args.number('offset') ?? 0, attempts: args.number('attempts') ?? 3, rounds: args.number('rounds') ?? 1,
      // A shot takes minutes: a person watching sees which one, on stderr; stdout keeps the one JSON document.
      onStep: (what) => rt.stderr(what + '\n'),
    });
    const scenes = r.scenes.map((s) => ({
      segment: s.segment + 1, file: s.file, passed: s.passed, answers: s.steps.length,
      steps: s.steps.map((st) => ({ kind: st.kind, seconds: Number((st.ms / 1000).toFixed(1)), ...(st.usage ? { inputTokens: st.usage.input, outputTokens: st.usage.output } : {}), errors: st.errors, warnings: st.warnings })),
      problems: s.problems,
    }));
    const ok = r.scenes.every((s) => s.passed) && errorsIn(r.problems) === 0;
    printJson(rt, { ok, model: model.name, scenes, problems: r.problems });
    return ok ? 0 : 2;
  }),
);

export const makeCommands: Commands = { check, preflight, frame, render, capture, preview };

const sceneLibrary = command(
  'put a script file into the project for its scenes to load, under lib/ (' + Object.keys(LIBRARIES).join(', ') + '): gsap, the unchanged file of the installed package (gsap-custom-ease and gsap-motion-path: its CustomEase and MotionPathPlugin, loaded after it); screen, the Skill\'s helper that shows a still of a page under a camera, with highlight, pointer, click and typing; motion, the Skill\'s motion helper (easings, springs, seeded randomness and effects that are functions of the time, each with its sound cues); three, the unchanged three.js r147 for lit 3D drawn by render(seconds)',
  { positionals: [PROJECT], options: [{ flag: '--name', default: 'gsap', choices: Object.keys(LIBRARIES), help: 'which library: gsap (timelines), gsap-custom-ease and gsap-motion-path (its plugins), screen (a still of a page driven by steps), motion (effects as functions of the time, with sound cues) or three (three.js)' }] },
  async (args, rt) => {
    const typed = args.req('project-dir');
    try {
      const added = await addLibrary(rt, userPath(rt, typed), args.req('name'));
      printJson(rt, { ok: true, library: added.name, version: added.version, file: rt.path.join(typed, added.file), bytes: added.bytes, tag: added.tag, use: added.use, licence: added.licence,
        next: (added.name === 'screen'
          ? 'In a scene (a file in scenes/): an element that is the window onto the still, the tag, then popostScreen(...) as "use" shows (references/video-scenes.md, "A screen inside a scene").'
          : added.name === 'motion'
          ? 'In a scene (a file in scenes/): load it with the tag and call its effects as "use" shows; every effect is a function of the shot\'s time and declares its sound cues (references/video-motion.md; popost video scene cues <project> lists them).'
          : added.name === 'three'
          ? 'In a scene (a file in scenes/): load it with the tag, build the renderer, the scene and the camera once, and draw from render(seconds) as "use" shows; no animation loop, no clock, textures drawn on a canvas (references/video-motion.md, "3D").'
          : 'In a scene (a file in scenes/): load it with the tag, build one paused timeline, hand it over as "use" shows.') + ' Then: popost video scene check ' + typed });
    } catch (e) {
      if (e instanceof LibraryError) throw new VideoCommandError(e.message);
      throw e;
    }
  },
);

const sceneCues = command(
  'the sound cues the scenes of a project declare, in the project\'s time, without rendering: at which second which kind of sound belongs (whoosh, swish, pop, click, tick, type, impact, riser, shimmer, glitch, ding, rumble, draw, sparkle) and how loud against the others (gain 0..1); the motion helper declares one for every effect, and a scene can write its own as JSON in <script type="application/json" id="popost-cues">',
  { positionals: [PROJECT] },
  making(async (args, rt) => {
    const r = await readCues(rt, args.req('project-dir'));
    const errors = errorsIn(r.problems);
    const kinds: Record<string, number> = {};
    for (const c of r.cues) kinds[c.cue] = (kinds[c.cue] ?? 0) + 1;
    printJson(rt, {
      ok: errors === 0, ...(errors ? { errors, problems: r.problems } : {}), from: r.from, total: r.cues.length, kinds, cues: r.cues, scenes: r.scenes,
      ...(r.from === 'static' ? { note: 'No browser was found, so only the cues written as JSON in the scenes were read; the cues the motion helper declares need the scenes opened.' } : {}),
      contract: 'cues[]: { at: seconds of the video, frame, cue: the kind of sound, gain: 0..1 (1 the loudest hit of its shot), effect: what declared it, segment, scene, local: seconds inside the scene }. A sound is placed so that its peak falls on "at" (references/video-motion.md, "Sound cues").',
    });
    return errors ? 2 : 0;
  }),
);

/** Command groups with commands of their own, e.g. `popost video scene check`. */
const sceneFont = command(
  'install font roles of the Skill\'s library into the project for its scenes to draw in (popost font list names them): css/<role>.css and fonts/<role>/; a scene links the stylesheet and names the family',
  { positionals: [PROJECT], options: [{ flag: '--roles', required: true, help: 'comma-separated role ids, for example latin-inter,latin-anton (scene example names the ones an entry draws in)' }] },
  async (args, rt) => {
    const typed = args.req('project-dir');
    const roles = args.req('roles').split(',').map((r) => r.trim()).filter(Boolean);
    try {
      const added = await addFonts(rt, userPath(rt, typed), roles);
      printJson(rt, { ok: true, fonts: added.map((f) => ({ role: f.role, family: f.family, file: rt.path.join(typed, f.css), tag: f.tag })),
        next: 'In a scene (a file in scenes/): the tag in its <head>, then font-family: "<family>" (a ported entry already links it and names its own family). Then: popost video scene check ' + typed });
    } catch (e) {
      if (e instanceof FontError) throw new VideoCommandError(e.message);
      throw e;
    }
  },
);

export const makeGroups: Readonly<Record<string, Commands>> = { scene: { check: sceneCheck, write: sceneWrite, library: sceneLibrary, font: sceneFont, example: sceneExample, cues: sceneCues } };
