import type { Runtime } from '../../runtime';
import { resolveInside } from './files';

export const REFERENCE_INFO = '.studio/reference.json';

export const referenceDescriptor = (rt: Runtime, dir: string, file: string): { name: string; url?: string } => {
  const relative = rt.path.relative(dir, file).replace(/\\/g, '/');
  const inside = relative && !relative.startsWith('../') && !rt.path.isAbsolute(relative);
  return { name: rt.path.basename(file), ...(inside ? { url: '/project/' + relative.split('/').map(encodeURIComponent).join('/') } : {}) };
};

/** A portable reference shared by local previews, cloud synchronization and hosted Studio. */
export const savedReference = async (rt: Runtime, dir: string): Promise<string | undefined> => {
  const info = rt.path.join(dir, REFERENCE_INFO);
  if (!await rt.fs.stat(info)) return undefined;
  const data = JSON.parse(await rt.fs.readText(info)) as { file?: unknown };
  if (typeof data.file !== 'string' || rt.path.isAbsolute(data.file)) return undefined;
  const file = await resolveInside(rt, dir, data.file);
  return file && (await rt.fs.stat(file))?.isFile ? file : undefined;
};

export const prepareReference = async (rt: Runtime, dir: string, explicit?: string): Promise<string | undefined> => {
  if (!explicit) return savedReference(rt, dir);
  const source = rt.path.resolve(rt.cwd, explicit);
  // Keep the original filename for the comparison heading; the complete project remains portable.
  const relative = '.studio/reference/' + rt.path.basename(source);
  const target = rt.path.join(dir, relative);
  if (source !== target) {
    if (rt.fs.copyFile) await rt.fs.copyFile(source, target);
    else await rt.fs.writeFile(target, await rt.fs.readFile(source));
  }
  await rt.fs.writeFile(rt.path.join(dir, REFERENCE_INFO), JSON.stringify({ file: relative }));
  return target;
};
