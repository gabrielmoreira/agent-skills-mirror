/**
 * What the words of a request or of a reference shot's reading say about how the shot should be built
 * (generate/prompt-advice.ts): a layer move is composited, and footage is asked for as a clean full frame.
 */
import { describe, expect, it } from 'vitest';
import { drawnInAsked, layerMoveFillProblems, promptAdvice, readsAsLayerMove, shotReadsAsLayerMove } from '../../src/video/generate/prompt-advice';

describe('an object moved like a layer in an editor', () => {
  it('is read from the words in English and Chinese, and not from ordinary motion', () => {
    expect(readsAsLayerMove('The arc floor lamp glides across the floor as if it were dragged in an image editor.')).toBe(true);
    expect(readsAsLayerMove('The vase is dragged along the table like a layer, its selection box following.')).toBe(true);
    expect(readsAsLayerMove('台灯像在修图软件里被拖动一样，平移到左边。')).toBe(true);
    expect(readsAsLayerMove('A woman drags a suitcase through the station, handheld.')).toBe(false);
    expect(readsAsLayerMove('A screen recording of an image editor, the cursor hovers over the menu.')).toBe(false);
    expect(readsAsLayerMove('The camera glides slowly past the lamp.')).toBe(false);
  });

  it('warns about a clip request that asks a video model for it, and about nothing else', () => {
    const list = [
      { file: 'assets/room-drag.mp4', prompt: 'Locked-off camera. The lamp glides smoothly as if it were dragged in an image editor; its light moves with it.', seconds: 7 },
      { file: 'assets/walk.mp4', prompt: 'A man walks through a market, handheld.', seconds: 5 },
      { file: 'assets/room.png', prompt: 'A room as an image editor would show it, with a layer dragged aside.' },
    ];
    const advice = promptAdvice(list);
    expect(advice.map((p) => [p.level, p.at])).toEqual([['warning', '[0].prompt']]);
    expect(advice[0]?.message).toContain('the way an editor moves a layer');
    expect(advice[0]?.fix).toContain('a picture of the background without the object, the object as a cut-out picture of its own');
    expect(promptAdvice(undefined)).toEqual([]);
  });

  it('is read from the reading of a reference shot, and warned of when a generated clip fills that shot', () => {
    const read = {
      layout: 'a full-frame photoreal picture (an image-editor canvas without UI chrome) with a thin selection box on the dragged object', job: 'hook',
      design: [{ kind: 'highlight', content: 'the selection box of the dragged object (the lamp)', moves: 'follows the lamp exactly' }],
      content: [{ kind: 'footage', content: 'the edited image: a room whose lamp is moved', moves: 'the lamp glides across the room continuously; camera fixed' }],
    };
    const plain = { layout: 'a person to camera, full frame', content: [{ kind: 'footage', content: 'a presenter', moves: 'talks, small gestures' }] };
    expect(shotReadsAsLayerMove(read)).toBe(true);
    expect(shotReadsAsLayerMove(plain)).toBe(false);
    expect(shotReadsAsLayerMove(undefined)).toBe(false);
    const generated = (f: string): boolean => f === 'assets/room-drag.mp4';
    const problems = layerMoveFillProblems([read, plain, read, read], ['assets/room-drag.mp4', 'assets/room-drag.mp4', 'assets/screen.mp4', undefined], generated);
    // Shot 1 only: shot 2 is not a layer move, shot 3 shows a recording, shot 4 is a scene.
    expect(problems.map((p) => [p.level, p.at])).toEqual([['warning', 'shots[0].footage']]);
    expect(problems[0]?.message).toContain('reference shot 1');
  });
});

describe('graphics asked for inside a clip', () => {
  it('are found in what a prompt asks for, not in what it rules out', () => {
    expect(drawnInAsked('A presenter at a desk, with a small round picture-in-picture of his face in the corner.')).toBe('picture-in-picture');
    expect(drawnInAsked('主播讲解，画面底部带字幕。')).toBe('字幕');
    expect(drawnInAsked('A presenter at a desk. No captions, no on-screen text, no watermark.')).toBeUndefined();
    expect(drawnInAsked('主播面向镜头讲解，不要字幕，没有水印。')).toBeUndefined();
    expect(drawnInAsked('A bottle with the brand logo printed on its label stands on a table.')).toBeUndefined();
  });

  it('earn a clip request a warning that points to a clean full frame', () => {
    const advice = promptAdvice([{ file: 'assets/host.mp4', prompt: 'A presenter talks to the camera, split-screen with the app on the left.', seconds: 6 }]);
    expect(advice.map((p) => p.level)).toEqual(['warning']);
    expect(advice[0]?.message).toContain('asks for "split-screen" inside the clip');
    expect(advice[0]?.fix).toContain('clean full frame');
  });
});
