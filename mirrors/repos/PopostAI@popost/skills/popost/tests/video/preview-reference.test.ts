import { describe, expect, it } from 'vitest';
import { createTestRuntime } from '../../src/testing/memory';
import { prepareReference, referenceDescriptor, savedReference } from '../../src/video/preview/reference';
import { projectFiles } from '../../src/video/preview/cloud';

describe('portable Studio reference', () => {
  it('preserves an explicit reference for reopening and cloud delivery', async () => {
    const rt = createTestRuntime({ files: { '/input/original.mp4': 'video bytes' } });
    const file = await prepareReference(rt, '/work/P', '/input/original.mp4');
    expect(file).toBe('/work/P/.studio/reference/original.mp4');
    expect(await savedReference(rt, '/work/P')).toBe(file);
    expect(referenceDescriptor(rt, '/work/P', file!)).toEqual({ name: 'original.mp4', url: '/project/.studio/reference/original.mp4' });
    expect((await projectFiles(rt, '/work/P', {})).map(f => f.path)).toEqual(['.studio/reference.json', '.studio/reference/original.mp4']);
    expect(await rt.fs.readText(file!)).toBe('video bytes');
  });
  it('does not resolve a reference outside the project or invent one when none exists', async () => {
    const rt = createTestRuntime({ files: { '/work/P/.studio/reference.json': JSON.stringify({ file: '../private.mp4' }), '/work/private.mp4': 'private' } });
    expect(await savedReference(rt, '/work/P')).toBeUndefined();
    expect(await prepareReference(rt, '/work/Empty')).toBeUndefined();
  });
});
