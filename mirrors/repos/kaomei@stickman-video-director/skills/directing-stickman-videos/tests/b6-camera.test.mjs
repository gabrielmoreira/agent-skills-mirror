import test from 'node:test';
import assert from 'node:assert/strict';
import {motionReview} from '../scripts/b6-camera.mjs';
const shot=(start,camera={span:3})=>({start,camera});
test('fixed stage with cuts is not tracked movement',()=>{
 const m=motionReview({shots:[shot(0),shot(1.6),shot(4,{aim:[10,0,0]})]},6);
 assert.deepEqual(m.flags.map(x=>x.reason),['held-frame','held-frame','held-frame','repeated-frontality','check-depth-and-zoom-only']);
});
test('follow with animated offset and camera arc, native interpolation',()=>{
 const m=motionReview({tracks:{s:{keys:[[0,[0,1,0]],[6,[9,1,0]]],ease:'linear'}},shots:[shot(0,{aim:{base:'@s',offset:[0,0,1]},azimuth:{keys:[[0,-.5],[6,.5]]}})]},6);
 assert.deepEqual(m.flags,[]);assert.ok(m.shots[0].aimWidths>2.9&&m.shots[0].turnDegrees>57);
 assert.ok(Math.abs(m.probe_seconds[0]-3)<.04);
});
test('consecutive mild axial pushes get a review window',()=>{
 const m=motionReview({shots:[0,2].map(t=>shot(t,{span:{keys:[[t,4],[t+1.9,3.1]]}}))},4);
 assert.ok(m.flags.some(x=>x.reason==='same-axis-push'));
});
test('short reaction and bad references',()=>{
 assert.deepEqual(motionReview({shots:[shot(0)]},1).flags,[]);
 assert.throws(()=>motionReview({tracks:{x:'@x'},shots:[shot(0,{aim:'@x'})]},1),/Invalid camera track/);
});
