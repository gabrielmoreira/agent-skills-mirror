import { pl } from '../prompt-lang';
import type { Runtime } from '../../runtime';
import { sha256 } from '../../core/util';
import { sniffImageMime } from '../../providers/api';
import { readReplication } from '../replication/io';

export interface CastVisualEvidence {
  kind: 'observed' | 'measured' | 'user' | 'unknown';
  detail: string;
  source?: string;
  file?: string;
  sha256?: string;
  media?: 'frame' | 'audio' | 'video' | 'data';
  frame?: number;
  /** Seconds on the evidence file, consistent with the replication contract. */
  at?: [number, number];
}
export interface CastVisual {
  /** Open vocabulary: live action, cel animation, ink illustration, clay 3D, and other media are all valid. */
  medium?: string;
  style?: string[];
  /** Select for photographic humans; leave deliberately stylized characters unchanged. */
  realism?: 'natural-human';
  framing?: 'portrait' | 'full-body';
  /** Observed presentation traits, kept separately from a real person's identity. */
  archetype?: { ageFeel?: string; build?: string; wardrobe?: string; presence?: string; facialStyle?: string };
  evidence?: CastVisualEvidence[];
}
export interface CastRole {
  id: string;
  description: string;
  identity?: 'new' | 'user' | 'reference';
  /** Required only when the user explicitly requests the reference person's identity. */
  permission?: string;
  /** A layout/presenter instruction alone never selects the reference person's face. */
  referenceSelection?: 'same-person';
  image?: string;
  sha256?: string;
  provenance?: string;
  /** Shot ids when one generated file contains several shots of this role. */
  shots?: string[];
  /** Omitted in legacy manifests; their photographic reference preparation remains unchanged. */
  visual?: CastVisual;
  /**
   * The look the identity picture is made in (clothes, what the person wears or carries, hair), in plain words, when
   * the role has one main look through the video: identity and look are then one picture. Left out, the picture is
   * neutral, for a role with several looks, each carried by a look picture of its own sitting (sitting.ts). Used only
   * for the identity picture's prompt; the clips' cast sentence is unchanged by it.
   */
  look?: string;
}
export interface CastManifest { version: 1; roles: CastRole[] }
export const CAST_FILE = 'cast.json';
/** Bound content keeps its identity when a portable copy changes only its local path. */
const evidenceIdentity = (e: CastVisualEvidence, verified: ReadonlySet<string>): string => {
  if (!e.sha256 || !e.file || !verified.has(e.sha256.toLowerCase())) return JSON.stringify(e);
  return JSON.stringify(Object.fromEntries(Object.entries(e).filter(([key]) => key !== 'file').sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => [key, key === 'sha256' ? e.sha256!.toLowerCase() : value])));
};
const uniqueEvidence = (items: CastVisualEvidence[], verified: ReadonlySet<string>): CastVisualEvidence[] => {
  const result = new Map<string, CastVisualEvidence>();
  for (const item of items) { const key = evidenceIdentity(item, verified); if (!result.has(key)) result.set(key, item); }
  return [...result.values()];
};
export const personPrompt = /\b(?:person|people|woman|women|man|men|presenter|speaker|host|actor|actress|talking|speaking)\b|人物|出镜|口播|说话|主持人|男性|女性/i;
const inside = (rt: Runtime, dir: string, file: string): string => {
  const p = rt.path.resolve(dir, file), rel = rt.path.relative(rt.path.resolve(dir), p);
  if (rt.path.isAbsolute(file) || !rel || rel.startsWith('..')) throw new Error('Cast images must be files inside the project assets directory.');
  return p;
};
export const castVisualInstruction = (role: CastRole): string => {
  const v = role.visual;
  if (!v) return '';
  const traits = v.archetype;
  const known = (v.evidence ?? []).filter((e) => e.kind !== 'unknown');
  if (pl('', 'zh')) return (v.medium ? ' 视觉媒介：' + v.medium + '。' : ' 保持已有依据的视觉媒介；不要把插画、动画或 3D 转成摄影。') +
    (v.style?.length ? ' 视觉风格：' + v.style.join('；') + '。' : '') +
    (v.realism === 'natural-human' ? ' 摄影级真人质感：一个有辨识度、可信的个体，面部有细微自然的不对称。健康、未经修饰的皮肤在当前景别下保留细小毛孔、细绒毛、轻微的肤色变化，以及与年龄相符的眼周和唇部纹理。这些细节在表情变化和不同镜头之间保持一致，皮肤的高光和阴影符合场景光线。保持选定的年龄和面部结构；不要美颜磨皮、蜡质皮肤、夸张的毛孔、额外的年龄感或凭空添加的明显瑕疵。' : '') +
    (traits ? ' 形象类型：' + [traits.ageFeel && '年龄感：' + traits.ageFeel, traits.build && '身材比例：' + traits.build,
      traits.wardrobe && '服装类别：' + traits.wardrobe, traits.presence && '气质和状态：' + traits.presence,
      traits.facialStyle && '大致的面部风格：' + traits.facialStyle].filter(Boolean).join('；') + '。' : '') +
    (known.length ? ' 视觉依据：' + known.map((e) => e.detail).join('；') + '。' : '') +
    (role.identity === 'user' || role.identity === 'reference' ? ' 保持选定的角色以及用户明确要求的改动。' :
      ' 除非用户要求改动，保持观察到的年龄感、身材比例、服装类别和状态。新身份改变的是面部身份，不是这些特征。不要凭空换成更年轻、更年长、更瘦或更胖的类型。') +
    (v.evidence?.some((e) => e.kind === 'unknown') ? ' 未确认的视觉依据不是事实；在声称与参考一致之前先确认。' : '');
  return (v.medium ? ' Visual medium: ' + v.medium + '.' : ' Keep the evidenced visual medium; do not convert illustration, animation or 3D to photography.') +
    (v.style?.length ? ' Visual style: ' + v.style.join('; ') + '.' : '') +
    (v.realism === 'natural-human' ? ' Photographic human realism: a distinctive, believable individual with subtle natural facial asymmetry. Healthy unretouched skin retains fine pores, fine facial hair, slight tonal variation and age-appropriate eye and lip texture at the visible shot scale. Preserve these details through expression changes and across shots, with physically plausible skin highlights and shadows under the scene lighting. Keep the selected age and facial structure; avoid beauty-filter smoothing, waxy skin, exaggerated pores, added age or invented prominent blemishes.' : '') +
    (traits ? ' Presentation archetype: ' + [traits.ageFeel && 'age impression: ' + traits.ageFeel, traits.build && 'body proportions: ' + traits.build,
      traits.wardrobe && 'wardrobe category: ' + traits.wardrobe, traits.presence && 'presentation and energy: ' + traits.presence,
      traits.facialStyle && 'broad facial style: ' + traits.facialStyle].filter(Boolean).join('; ') + '.' : '') +
    (known.length ? ' Visual evidence: ' + known.map((e) => e.detail).join('; ') + '.' : '') +
    (role.identity === 'user' || role.identity === 'reference' ? ' Preserve the selected character and any explicit user changes.' :
      ' Unless the user requests a change, retain the observed age impression, body proportions, wardrobe category and presentation energy. A new identity changes facial identity, not these traits. Do not invent a younger, older, thinner or heavier archetype.') +
    (v.evidence?.some((e) => e.kind === 'unknown') ? ' Unresolved visual evidence is not a fact; resolve it before claiming a reference match.' : '');
};
/** The look a role's identity picture is made in, as the end of its prompt. */
const lookOf = (role: CastRole): string => (role.look?.trim() ? pl(' Dressed and styled for the video: ' + role.look.trim().replace(/[.。]+$/, '') + '.', ' 按视频中的造型：' + role.look.trim().replace(/[.。]+$/, '') + '。') : '');
export const castPrompt = (role: CastRole): string => pl(castPromptEn(role),
  (role.visual?.framing === 'portrait' ? '按指定的视觉媒介和风格，生成一张干净的头肩角色身份肖像，脸部大、清晰可辨、对焦准确，纯色背景。' :
    role.visual ? '按指定的视觉媒介和风格，生成一张干净的角色身份参考图，全身，脸部清晰可辨，纯色背景。' :
    '生成一张干净的摄影风格角色身份参考图，全身，脸部清晰可辨，中性光线，纯色背景。') + role.description + castVisualInstruction(role) +
  (role.identity === 'reference' ? ' 只保留用户明确要求的身份。' : role.identity === 'user' ? ' 保持用户提供的角色。' :
    ' 创造一个独特的虚构个体，有自己的面部结构和五官。描述给出的是形象类型，绝不是参考视频创作者的身份。不要复现真实的参考人物。') +
  ' 不要文字、水印、拼贴或额外的' + (role.visual ? '角色' : '人物') + '。之后的所有镜头都保持这个身份和服装。' + lookOf(role));
const castPromptEn = (role: CastRole): string =>
  (role.visual?.framing === 'portrait' ? 'Create a single clean head-and-shoulders character identity portrait in the specified visual medium and style, with the face large, clearly readable and in focus, on a plain background. ' :
    role.visual ? 'Create a single clean character identity reference in the specified visual medium and style, full body and a clearly readable face, on a plain background. ' :
    'Create a single clean photographic character identity reference, full body and a clearly readable face, neutral lighting and plain background. ') + role.description + castVisualInstruction(role) +
  (role.identity === 'reference' ? ' Keep only the identity the user explicitly requested.' : role.identity === 'user' ? ' Preserve the user-supplied character.' :
    ' Invent a distinct fictional individual with their own facial geometry and features. The description specifies an archetype, never the identity of a reference creator. Do not reproduce a real reference person.') +
  ' No text, watermark, collage, or additional ' + (role.visual ? 'character' : 'person') + '. Keep this identity and wardrobe for all subsequent shots.' + lookOf(role);

const readCastVersion = async (rt: Runtime, dir: string, legacyPaths = false): Promise<CastManifest> => {
  const raw: unknown = JSON.parse(await rt.fs.readText(rt.path.join(dir, CAST_FILE)));
  if (!raw || typeof raw !== 'object' || !('roles' in raw) || !Array.isArray(raw.roles)) throw new Error('cast.json needs {"version":1,"roles":[{"id":"host","description":"...","identity":"new"}]}.');
  const roles = raw.roles as CastRole[], ids = new Set<string>();
  for (const r of roles) {
    if (!/^[a-zA-Z0-9_-]+$/.test(r.id) || ids.has(r.id) || typeof r.description !== 'string' || !r.description.trim()) throw new Error('Every cast role needs a unique id and a visual description.');
    ids.add(r.id);
    if (r.identity && !['new','user','reference'].includes(r.identity)) throw new Error('Cast identity is new (default), user, or reference.');
    if (r.identity === 'reference' && (r.referenceSelection !== 'same-person' || !r.permission?.trim())) throw new Error('Keeping a reference identity requires an explicit instruction to use that same person: set referenceSelection to "same-person" and quote the actual identity instruction in permission. Keeping a presenter, avatar window, placement, wardrobe style or mood is not identity selection; use identity "new" with different facial features. Legacy permission text alone is insufficient.');
    if (r.identity !== 'reference' && r.referenceSelection !== undefined) throw new Error('referenceSelection belongs only to identity "reference". Remove it for a new or user-supplied character.');
    if (r.look !== undefined && (typeof r.look !== 'string' || !r.look.trim() || r.look.length > 300)) throw new Error('Cast look is the look the identity picture is made in (clothes, what the person wears or carries, hair), in at most 300 characters; leave it out for a neutral identity picture.');
    if (r.visual !== undefined) {
      const v = r.visual;
      if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Cast visual must be an object with optional medium, style, archetype and evidence.');
      if (v.medium !== undefined && (typeof v.medium !== 'string' || !v.medium.trim())) throw new Error('Cast visual.medium must name the observed or requested visual medium.');
      if (v.style !== undefined && (!Array.isArray(v.style) || v.style.some((s) => typeof s !== 'string' || !s.trim()))) throw new Error('Cast visual.style must be a list of nonempty style descriptions.');
      if (v.realism !== undefined && v.realism !== 'natural-human') throw new Error('Cast visual.realism supports natural-human for photographic people; omit it for other visual treatments.');
      if (v.framing !== undefined && !['portrait', 'full-body'].includes(v.framing)) throw new Error('Cast visual.framing must be portrait or full-body. Use portrait for a clearly readable talking-head identity.');
      if (v.archetype !== undefined && (!v.archetype || typeof v.archetype !== 'object' || Array.isArray(v.archetype) || Object.entries(v.archetype).some(([k, s]) =>
        !['ageFeel', 'build', 'wardrobe', 'presence', 'facialStyle'].includes(k) || typeof s !== 'string' || !s.trim()))) throw new Error('Cast visual.archetype supports ageFeel, build, wardrobe, presence and facialStyle, each a nonempty observed or requested description.');
      if (v.evidence !== undefined && (!Array.isArray(v.evidence) || v.evidence.some((e) => !e || typeof e !== 'object' ||
        !['observed', 'measured', 'user', 'unknown'].includes(e.kind) || typeof e.detail !== 'string' || !e.detail.trim() ||
        (e.source !== undefined && (typeof e.source !== 'string' || !e.source.trim())) ||
        (e.file !== undefined && (typeof e.file !== 'string' || !e.file.trim())) ||
        (e.sha256 !== undefined && (typeof e.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(e.sha256))) ||
        (e.media !== undefined && !['frame', 'audio', 'video', 'data'].includes(e.media)) ||
        (e.frame !== undefined && (!Number.isSafeInteger(e.frame) || e.frame < 0)) ||
        (e.at !== undefined && (!Array.isArray(e.at) || e.at.length !== 2 || !e.at.every(Number.isFinite) || e.at[0] < 0 || e.at[1] < e.at[0]))))) throw new Error('Cast visual.evidence needs a kind, detail and optional media source, hash and source-time interval.');
    }
  }
  const replication = await readReplication(rt, dir);
  if (replication.problems.some(p => p.level === 'error')) throw new Error('Invalid replication.json for cast: ' + replication.problems.map(p => p.message).join(' '));
  if (replication.contract) {
    const source = replication.contract.visual;
    const verified = new Set(source.evidence.filter(e => e.file && e.sha256).map(e => e.sha256!.toLowerCase()));
    for (const role of roles) {
      const visual = role.visual;
      role.visual = {
        ...visual,
        medium: visual?.medium ?? source.medium,
        style: visual?.style?.length ? visual.style : [...source.style],
        evidence: uniqueEvidence([...source.evidence.map(e => ({ ...e })), ...(visual?.evidence ?? [])], legacyPaths ? new Set() : verified),
      };
    }
  }
  return { version: 1, roles };
};
export const readCast = (rt: Runtime, dir: string): Promise<CastManifest> => readCastVersion(rt, dir);

export const castImages = async (rt: Runtime, dir: string, ids: string[], uses: ReadonlyMap<string, number> = new Map()): Promise<{ images: string[]; imageRoleIds: string[]; instruction: string; legacyInstructions?: string[] }> => {
  const cast = await readCast(rt, dir);
  const render = async (manifest: CastManifest): Promise<{ images: string[]; imageRoleIds: string[]; instruction: string }> => {
  const images: string[] = [], imageRoleIds: string[] = [], lines: string[] = [];
  for (const id of ids) {
    const role = manifest.roles.find(r => r.id === id);
    if (!role) throw new Error('No cast role named "' + id + '". Define its archetype in cast.json.');
    const recurring = uses.has(id) ? (uses.get(id) ?? 0) > 1 : (role.shots?.length ?? 0) > 1;
    if (!role.image && !recurring && (!role.identity || role.identity === 'new')) {
      const subject = role.visual ? 'character' : 'person';
      if (pl('', 'zh')) { lines.push(id + '：创造一个独特的虚构' + (role.visual ? '角色' : '人物') + '，描述为' + role.description + '。只对应所要求的形象类型和气质，面部比例和五官是原创的。没有提供任何参考身份。在这个生成片段里从头到尾保持这同一个' + (role.visual ? '角色' : '人物') + '。' + castVisualInstruction(role)); continue; }
      lines.push(id + ': create one distinct fictional ' + subject + ' described as ' + role.description + '. Match only the requested archetype and mood, with original facial proportions and features. No reference identity is being supplied. Keep this one ' + subject + ' consistent throughout this generated clip.' + castVisualInstruction(role));
      continue;
    }
    if (!role.image || !role.sha256 || !role.provenance) throw new Error('Recurring or user-selected cast role "' + id + '" has no completed identity image. Run video cast prepare, generate/import the real image, then video cast complete.');
    const bytes = await rt.fs.readFile(inside(rt, dir, role.image));
    if (sha256(bytes) !== role.sha256) throw new Error('Cast image for "' + id + '" changed. Complete the new image before generating clips.');
    images.push(role.image); imageRoleIds.push(role.id); lines.push(id + pl(': ', '：') + role.description + castVisualInstruction(role));
  }
  if (pl('', 'zh')) return { images, imageRoleIds, instruction: (images.length ? '最后 ' + images.length + ' 张参考图是锁定的出镜人物。' : '这是只出现一次的出镜人物，直接为本次视频生成定义。') + lines.join('；') + '。保持所描述的身份、脸、身材、发型和服装。不要引入参考视频的创作者或别的演员。' };
  return { images, imageRoleIds, instruction: (images.length ? 'The final ' + images.length + ' reference image(s) are the locked cast. ' : 'This is a single-appearance cast, defined directly for video generation. ') + lines.join('; ') + '. Preserve the described identity, face, build, hair and wardrobe. Do not introduce a reference creator or a different actor.' };
  };
  const current = await render(cast);
  const legacy = await readCastVersion(rt, dir, true);
  const alternatives = [legacy];
  const raw = JSON.parse(await rt.fs.readText(rt.path.join(dir, CAST_FILE))) as CastManifest;
  const replication = await readReplication(rt, dir);
  const verified = new Set(replication.contract?.visual.evidence.filter(e => e.file && e.sha256).map(e => e.sha256!.toLowerCase()) ?? []);
  // A stored list can preserve an earlier duplicate count. It is eligible only if it contains the exact same
  // evidence identities as the current verified context, so new source facts cannot be silently dropped.
  const stored: CastManifest = { version: 1, roles: cast.roles.map(role => {
    const prior = raw.roles.find(r => r.id === role.id)?.visual?.evidence;
    const actual = role.visual?.evidence;
    const keys = (items: CastVisualEvidence[]) => [...new Set(items.map(e => evidenceIdentity(e, verified)))].sort();
    return prior && actual && JSON.stringify(keys(prior)) === JSON.stringify(keys(actual))
      ? { ...role, visual: { ...role.visual, evidence: prior } } : role;
  }) };
  alternatives.push(stored);
  const legacyInstructions = [...new Set(await Promise.all(alternatives.map(async m => (await render(m)).instruction)))].filter(s => s !== current.instruction);
  return { ...current, ...(legacyInstructions.length ? { legacyInstructions } : {}) };
};

export const completeCast = async (rt: Runtime, dir: string, id: string, from: string, provenance: string): Promise<CastRole> => {
  const cast = await readCast(rt, dir), role = cast.roles.find(r => r.id === id);
  if (!role) throw new Error('No cast role named "' + id + '".');
  if (!provenance.trim()) throw new Error('Name the actual image tool or user-supplied material in --tool.');
  const ext = rt.path.extname(from).toLowerCase();
  if (!['.png','.jpg','.jpeg','.webp'].includes(ext)) throw new Error('Import a real PNG, JPEG or WebP identity image.');
  const bytes = await rt.fs.readFile(from);
  if (!sniffImageMime(bytes.subarray(0,16))) throw new Error('The identity file is not a real PNG, JPEG or WebP image.');
  const file = 'assets/cast/' + id + ext;
  await rt.fs.writeFile(inside(rt, dir, file), bytes);
  Object.assign(role, { identity: role.identity ?? 'new', image: file, sha256: sha256(bytes), provenance });
  await rt.fs.writeFile(rt.path.join(dir, CAST_FILE), JSON.stringify(cast, null, 2));
  return role;
};
