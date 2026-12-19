import {describe,expect,it} from 'vitest';
import {createTestRuntime} from '../../src/testing/memory';
import {deleteVersion,readVersion,saveVersion,studioMetadata} from '../../src/video/preview/studio-data';
import type {PreviewState} from '../../src/video/preview/protocol';

const state=(source:unknown)=>({source} as unknown as PreviewState);

describe('Studio versions',()=>{
 it('deletes one saved version, its entry and its snapshot, and keeps the others',async()=>{
  const rt=createTestRuntime({files:{'/work/P/video.json':'{}'}});
  const first=await saveVersion(rt,'/work/P',{title:'one'},'First');
  const second=await saveVersion(rt,'/work/P',{title:'two'},'Second');
  await deleteVersion(rt,'/work/P',first.id);
  expect((await studioMetadata(rt,'/work/P',state({}))).versions.map(v=>v.id)).toEqual([second.id]);
  expect(await rt.fs.stat('/work/P/.studio/versions/'+first.id+'.json')).toBeNull();
  expect(await readVersion(rt,'/work/P',second.id)).toEqual({title:'two'});
 });
 it('refuses a version that is not in the list, and an id that is not one',async()=>{
  const rt=createTestRuntime({files:{'/work/P/video.json':'{}'}});
  const kept=await saveVersion(rt,'/work/P',{title:'one'},'First');
  await expect(deleteVersion(rt,'/work/P','missing-version-id')).rejects.toThrow('already deleted');
  await expect(deleteVersion(rt,'/work/P','../video')).rejects.toThrow('Invalid version ID');
  expect((await studioMetadata(rt,'/work/P',state({}))).versions.map(v=>v.id)).toEqual([kept.id]);
 });
});
