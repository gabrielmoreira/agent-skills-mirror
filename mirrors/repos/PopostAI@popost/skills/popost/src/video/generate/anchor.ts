/**
 * The anchor picture of a list (generate/index.ts, makeMaterials): one picture that carries what the clips share from
 * one clip to the others when the agent declared nothing finer. A frame of one of the requested clips (the first that
 * is not a close-up), or a picture of the caller's (--anchor-image, --character). Clips with a cast, clips made from
 * frames and clips that say "anchor": false take none; a clip of a sitting takes its sitting's picture instead of the
 * frame of the anchor clip (sitting.ts).
 */
import type { Runtime } from '../../runtime';
import { probe, runFfmpegOk } from '../media/ffmpeg';
import { pl } from '../prompt-lang';
import type { MaterialRequest } from './index';
import { madeFromFrames, sittingIdOf } from './sitting';

/** A clip by its extension, as materials tells one (generate/index.ts kindOf). */
const isClip = (file: string): boolean => {
  const base = file.split(/[\\/]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  return dot > 0 && ['.mp4', '.mov', '.webm'].includes(base.slice(dot).toLowerCase());
};

/** The picture that carries what the clips share (a person, a product, a place) from one clip to the others, beside the clips. */
export const ANCHOR_FILE = 'anchor.jpg';
const CLOSE = /close-?up|macro|detail shot|特写/i;

/**
 * A clip that may give or take the anchor picture: any clip whose request does not say "anchor": false and that is not
 * made from frames (a model starts from a frame or follows references, not both).
 */
export const takesAnchor = (r: MaterialRequest): boolean => isClip(r.file) && !r.cast?.length && r.anchor !== false && !madeFromFrames(r);

/** A clip that gives or takes the frame of the anchor clip: one of its sitting takes its sitting's picture instead. */
export const takesClipAnchor = (r: MaterialRequest): boolean => takesAnchor(r) && sittingIdOf(r) === undefined;

/**
 * Which clip the others should look like: the first one that is not a close-up (a close-up shows a hand or a
 * fabric, not who is in the video), else the first clip. Clips that opted out are passed over.
 */
export const anchorIndex = (requests: MaterialRequest[]): number => {
  const clips = requests.map((r, i) => ({ r, i })).filter((x) => takesClipAnchor(x.r));
  return (clips.find((x) => !CLOSE.test(x.r.prompt)) ?? clips[0])?.i ?? -1;
};

/** A frame from the middle of a clip, as a picture a generator can take as a reference. */
export const grabAnchor = async (rt: Runtime, clip: string, out: string): Promise<void> => {
  const p = await probe(rt, clip);
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-ss', ((p.frames / p.fps) / 2).toFixed(3), '-i', clip, '-frames:v', '1', '-q:v', '2', out]);
};

/**
 * A picture the caller gives as the anchor of every clip (a path in the project): no clip is made first for it.
 * person: the picture is one person (a character of the user's library), with what is known of them.
 */
export interface AnchorPicture { file: string; person?: { name?: string; description?: string } }

/** Where the anchor picture of a run came from. */
export type AnchorSource = 'clip' | 'image' | 'character';

const NOTHING_ADDED = 'add nothing from it that the description above does not ask for.';

/**
 * The sentence that points a clip at the anchor picture. It asks only for what the clip shares with the picture to
 * look the same, so it holds for a clip of a product alone as for one of a person: it never asks for a person.
 */
export const anchorSentence = (n: number, source: AnchorSource, person?: AnchorPicture['person']): string => {
  if (pl('', 'zh')) {
    if (source === 'character') {
      const who = [person?.name, person?.description].map((s) => s?.replace(/\s+/g, ' ').trim()).filter(Boolean).join('：').slice(0, 400);
      return '@image' + n + ' 是这条视频里的人物' + (who ? '（' + who + '）' : '') + '。本片段中出现人物时就是这个人，脸、发型和身材相同；上面的描述没有要求的人物不要添加。';
    }
    return (source === 'clip' ? '@image' + n + ' 是同一条视频另一个片段的一帧。' : '@image' + n + ' 展示的是这条视频各片段中保持不变的人或物。') + '本片段与它共有的内容（人物及其服装、商品、场所）要和图中完全一样；上面的描述没有要求的内容，不要从图中添加。';
  }
  if (source === 'character') {
    const who = [person?.name, person?.description].map((s) => s?.replace(/\s+/g, ' ').trim()).filter(Boolean).join(': ').slice(0, 400);
    return '@image' + n + ' is the person of this video' + (who ? ' (' + who + ')' : '') + '. When a person appears in this clip it is that person, with the same face, hair and build; add no person the description above does not ask for.';
  }
  const what = source === 'clip' ? '@image' + n + ' is a frame of another clip of the same video.' : '@image' + n + ' shows who or what stays the same through the clips of this video.';
  return what + ' Whatever this clip shares with it (a person and their clothes, a product, a place) looks exactly as it does there; ' + NOTHING_ADDED;
};

/** A request with the anchor picture as its last reference, and the sentence that points at it. */
export const anchored = (r: MaterialRequest, picture: string, source: AnchorSource, person?: AnchorPicture['person'], product = false): MaterialRequest => {
  const images = [...(r.images ?? []), picture];
  // The anchor may be a generated frame: the product is held to the user's own pictures, never to it.
  return { ...r, images, prompt: r.prompt.trim() + ' ' + anchorSentence(images.length, source, person) + (product ? pl(' The product follows its own pictures named above, not @image' + images.length + '.', '商品以上面指明的商品图片为准，不以 @image' + images.length + ' 为准。') : '') };
};
