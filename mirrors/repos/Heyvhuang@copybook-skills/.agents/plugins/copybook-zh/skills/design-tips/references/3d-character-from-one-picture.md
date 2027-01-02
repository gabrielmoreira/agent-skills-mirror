# Turn one picture into a 3D character

One front view of your character: your agent builds it in Blender piece by piece, even the back, and gives you a GLB.

## Steps

1. Copy the prompt.
2. With Blender installed, send the prompt and your picture, my-character.png, to Claude Code or Codex.
3. You get: A GLB for your game, a side by side with your picture and a turnaround.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
my-character.png is a front view of my character. Build it in 3D in Blender so that from the front nobody can tell your model from my picture, and from every other side it is still the same person, never a cut-out.

Trace the outline of every piece in the picture first: hair, face, ears, mustache, coat, each button, hands, trousers, boots. Model each piece as its own solid, as deep and as round as it is in real life: a full skull with an ear on each side, a nose and brow that stand out, hands with separate fingers, sleeves that hang clear of the coat, boots with a heel. Before any color, look at the plain grey model from the front, the sides and the back, and close up on the head. If a view looks like a flat board, fix the shape first.

Then lay my picture onto everything that faces the front, with no lighting on top. Where a surface turns away, don't stretch the picture round the corner. Paint the same cloth, skin and hair there and blend the join, so no stripes show.

Render it from the same spot as my picture, put the two side by side, and fix the biggest difference you see. Do that until you honestly can't tell which one is which. Then turn it an eighth at a time, with the head and the hands close up at each stop. The worst view decides: fix that one and look again.

Then make it light enough for a game: under 30,000 triangles in all, feet on the ground, facing forward, with the picture packed inside. Load that GLB into an empty scene and render it from the front, both sides and the back, because that file is what my players see. If it lost something on the way, fix it there.

Give me the GLB, the side by side and the turnaround, all made from that file. Tell me which parts you had to guess.
```

## Background

Every time I turn a drawing into a 3D model with one of those generators, it comes out just okay, and some of the details are warped. One of my characters got a head full of little spikes for hair.

The pieces in the prompt are from my picture, an old sea captain. Swap his mustache, coat and buttons for what yours has.

On the far left is the picture I gave Astra. 27 minutes after I sent an earlier version of this prompt, the rest was a model in Blender, down to a back the picture never shows. Not perfect, but it's him.

That one was heavy. With the prompt above, Opus 5.6 made him again in 13 minutes with 29,428 triangles. The side of his head is rougher than in the picture. He still has no rig, so he can't walk.

You can put one agent on each character and build the whole crew at once.

## Source

From [Copybook](https://copybook.page/t/turn-one-picture-into-a-3d-character): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2136839465096155565) on 26 Dec 2026. Last check: works on Opus 5.6, 1 Jan 2027.
