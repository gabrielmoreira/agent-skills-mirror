/**
 * `popost video <command>`: videos as editable projects. A project (video.json and its files) is drawn frame by frame in
 * Chromium and encoded with ffmpeg; a reference video is measured by programs into facts a model can read; a template
 * keeps a reference's structure and takes new content. Every command prints one JSON document: `{"ok": true, …}`, or
 * `{"ok": false, "error": …}` with exit code 2 for something the caller can fix; `generate`, the built-in generator,
 * speaks the generator contract instead (video/commands/generate.ts). The commands run local programs on real files,
 * so they need a desktop or a container (`popost video doctor` says what is missing).
 */
import type { CommandMain } from '../runtime';
import { cleanCommands } from '../video/commands/clean';
import { clipCommands } from '../video/commands/clips';
import { castCommands, speechCommands } from '../video/commands/cast';
import { productCommands } from '../video/commands/product';
import { sittingCommands } from '../video/commands/sitting';
import { voiceProfileCommands } from '../video/commands/voice-profile';
import { elementsCommands } from '../video/commands/elements';
import { groundCommands } from '../video/commands/ground';
import { inputsCommands } from '../video/commands/inputs';
import { generateCommands } from '../video/commands/generate';
import { loopCommands, loopGroups } from '../video/commands/loop';
import { makeCommands, makeGroups } from '../video/commands/make';
import { mediaCommands } from '../video/commands/media';
import { motionGuideCommands } from '../video/commands/motion-guide';
import { musicCommands } from '../video/commands/music';
import { upscaleCommands } from '../video/commands/upscale';
import { routesCommands } from '../video/commands/routes';
import { sfxCommands } from '../video/commands/sfx';
import { speechKindCommands } from '../video/commands/speech-kind';
import { measureGroup, readCommands, readGroups } from '../video/commands/read';
import { sourceCommands } from '../video/commands/source';
import { replicationCommands } from '../video/commands/replication';
import { speechCheck } from '../video/commands/speech-check';
import { takeCommands } from '../video/commands/takes';
import { transcriberCommands } from '../video/commands/transcriber';
import type { Commands } from '../video/commands/shared';
import { runSubcommand, type Subcommand } from '../workflow/subcommands';

const PROG = 'popost video';
const COMMANDS: Commands = { ...mediaCommands, ...motionGuideCommands, ...cleanCommands, ...makeCommands, ...readCommands, ...loopCommands, ...generateCommands, ...sourceCommands, ...clipCommands, ...speechCommands, ...takeCommands, 'speech-check': speechCheck };
const GROUPS: Readonly<Record<string, Commands>> = { ...makeGroups, ...readGroups, ...loopGroups, elements: elementsCommands, routes: routesCommands, ground: groundCommands, cast: castCommands, product: productCommands, sitting: sittingCommands, inputs: inputsCommands, voice: voiceProfileCommands, music: musicCommands, upscale: upscaleCommands, sfx: sfxCommands, transcriber: transcriberCommands, 'speech-kind': speechKindCommands, replication: replicationCommands };

/** The groups appear in the command list (help, usage errors) as commands that take a command of their own. */
const groupEntry = (commands: Commands): Subcommand => ({
  spec: { description: '{' + Object.keys(commands).join(',') + '}' },
  run: async () => 2, // never reached: a group is dispatched below, before the table is consulted
});

export const main: CommandMain = (argv, rt) => {
  const [name, ...rest] = argv;
  const group = name === undefined ? undefined : GROUPS[name];
  if (group) return runSubcommand(PROG + ' ' + name, group, rest, rt);
  // `measure <video>` measures a whole video; `measure curve <video>` one moving thing of it.
  if (name === 'measure' && rest[0] !== undefined && rest[0] in measureGroup) return runSubcommand(PROG + ' measure', measureGroup, rest, rt);
  const table = { ...COMMANDS, ...Object.fromEntries(Object.entries(GROUPS).map(([n, c]) => [n, groupEntry(c)])) };
  return runSubcommand(PROG, table, argv, rt);
};
