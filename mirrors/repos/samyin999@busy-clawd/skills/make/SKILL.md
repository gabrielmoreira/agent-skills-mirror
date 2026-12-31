---
name: make
description: Make a costume or an animation for busy-clawd, the small Clawd on the message box
---

# A costume or an animation for busy-clawd

Each is one JSON file, and only data. Make it up yourself; ask only if you can't tell what is wanted. Write it with the Write tool, whole and in one go,
because Claude Code may ask the person each time you write there:

- a costume: `{{folder}}/costumes-{{here}}/<name>.json`, or `{{folder}}/costumes-{{here}}/<pack>/<name>.json` for one that belongs in a pack: a folder that goes by its name in the wardrobe. Several that go together are a pack
- an animation: `{{folder}}/animations-{{here}}/<name>.json`

`-desktop` is for the Claude app and for VS Code's chat panel, and `-cli` is for a terminal, and he never shows in one what was made for the other. This is `{{here}}`, so make it for that unless the person says otherwise. For a terminal read
**In a terminal** below first: a file is spelled differently there. For both, make two files with the same name.

What he comes with is in `{{folder}}/costumes-desktop/Basic` and `/Extra`, and for a terminal in `{{folder}}/costumes-cli/Basic`. Read one or two of those that are like what is wanted before you make your own. If the person wants one of them changed, write that very file, and he wears it
instead of his own. Otherwise leave those folders alone, and use another.

If other people are to wear it too, or it is a team, read the standards first, if you can get a page from the web: https://raw.githubusercontent.com/samyin999/busy-clawd-marketplace/main/making/STANDARDS.md. In short: it can be seen on a light and on a dark screen, `hand` is for what he could put down, what is a part of him belongs to the clothes, both his eyes always show, and each mini of a team differs in one detail.

`<name>` is small letters, digits and `-`. The answer to your Write says what is wrong, or draws him in it. Fix what is wrong and write again.

## Him

He is a box 24 wide and 16 high with two eyes, two stubby arms and four short legs. One letter is one of his pixels, and `.` is nothing. **He is tiny on the screen, about 50
pixels wide.** So: few big shapes, two to four flat colors, no outlines, no shading, no text, no logos of companies. A thing is known by its outline and one detail.
Lines are at least 2 thick, or a mini at half his size loses them.

```
row  0  xxxxxxxxxxxxxxxxxxxxxxxx   the top of his head; a hat stands on this
row  4  xxxxiixxxxxxxxxxxxiixxxx   his eyes, rows 4 to 7, columns 4-5 and 18-19. They move 3 to either side
row 10  xxxxxxxxxxxxxxxxxxxxxxxx   his collar; clothes begin here
row 15  xxxxxxxxxxxxxxxxxxxxxxxx   the last row of him. Below it are his legs
```

Colors: `r` red `R` dark red `e` light red `a` orange `A` dark orange `o` gold `O` dark gold `Y` yellow `h` straw `t` tan `T` brown `d` dark brown `g` green `G` light green
`L` lime `m` mint `q` teal `b` light blue `f` sky blue `u` blue `n` navy `N` light navy `v` purple `V` dark purple `c` pink `C` dark pink `w` white `p` pale gray `l` light gray
`y` gray `K` dark gray `k` near black `x` his skin `i` ink. For black use `k`: `i` is gone on a dark screen. Any others go in `colors`, a letter or digit each.
White gets a gray edge by itself, so it shows on a light screen. A pale color of your own doesn't: give it a darker edge.

## A costume

```json
{
  "name": "Gardener",
  "colors": { "s": "#7aa35a" },
  "hat": {
    "down": 1,
    "picture": [
      ".......hhhhhhhhhhhh.......",
      "......hhhhhhhhhhhhhh......",
      "......hhhhhhhhhhhhhh......",
      "......ssssssssssssss......",
      "......ssssssssssssss......",
      "hhhhhhhhhhhhhhhhhhhhhhhhhh",
      ".tttttttttttttttttttttttt."
    ]
  },
  "clothes": {
    "sleeves": "w",
    "picture": [
      "wwwwssswwwwwwwwwwssswwww",
      "wwwwssswwwwwwwwwwssswwww",
      "wwwwssssssssssssssssswww",
      "wwwwssssssooooosssssswww",
      "ssssssssssooooosssssssss",
      "ssssssssssssssssssssssss"
    ]
  },
  "accessory": {
    "on": "hand",
    "picture": ["cc.cc", "ccocc", "cc.cc", "..g..", "..g..", "..g.."]
  }
}
```

`name`, and one, two or all three of the parts. All rows of a picture are as long as each other: count them. Pictures are put in the middle of him.

- **hat**: up to 36 wide. `down` says how many of its last rows come down over his head (1 if left out); the others stand above it, at most 10. For a hood, a helmet or a veil have
  more come down and leave a hole of dots for his eyes: at least columns 2 to 21, rows 3 to 8. A fringe may hang down between his eyes, if columns 3 to 6 and 17 to 20 are free from row 3 on. Should they
  still end up in the wrong place, `"eyes": [2, 21, 3, 8]` says where they may be: from which column to which, and from which row to which.
- **clothes**: 24 wide, or up to 30 if they reach out at his sides. The first row is at his collar. He shows 6 rows, and the last goes on downward. `sleeves` is a letter, or `""` for none;
  left out, it is the letter at the left end of the first row. For something with a hood `up` starts it that many rows higher: 10 is the top of his head.
- **accessory**: `on` is `eyes` (glasses, with a hole for each eye), `nose` (below his eyes: a beard, a snout), `neck` (a tie, a scarf), `hand` (it stands on his hand, up to 10 wide and 16 high) or
  `back` (one wing, the left one; the other is its mirror). `down` moves it lower, or higher with a minus.
- `back` in a hat or in clothes is a picture of the same size, from behind. Leave it out unless something would look wrong there, such as a face.

## A team

Him and his minis, dressed at once. It goes in the same folder as its costumes, after them:

```json
{ "name": "Garden party", "team": { "him": "gardener", "minis": ["beekeeper", { "hat": "Straw hat", "clothes": "Dungarees", "accessory": "gardener" }] } }
```

Each is the name of a costume file in the same pack (or `other-pack/name`), or of single things as the wardrobe calls them or from a costume file. One to five minis; fewer than five take turns.

## An animation

```json
{
  "name": "Juggles",
  "when": "waiting",
  "things": { "ball": { "picture": ["rrr", "rrr", "rrr"] } },
  "steps": [
    { "takes": 6, "arms": [2, 2], "eyes": [2, -1], "move": { "ball": [25, 14] } },
    { "repeat": 3, "steps": [
      { "takes": 7, "eyes": [-2, -2], "arms": [3, 1], "move": { "ball": [-4, 14, 14] } },
      { "takes": 7, "eyes": [2, -2], "arms": [1, 3], "move": { "ball": [25, 14, 14] } }
    ] },
    { "takes": 5, "look": "happy", "eyes": [0, 0], "arms": [0, 7], "move": { "ball": "away" } }
  ]
}
```

- `when`: `waiting` (now and then while he has nothing to do, at most 104 tenths of a second in all) or `finished` (once an answer is done, at most 26).
- **A step says how things are at its end.** All of it moves there smoothly in `takes` tenths of a second, and what a step leaves out stays as it was. He goes back to standing by himself at the end.
- His pose: `look` (`open`, `shut`, `happy`), `eyes` [right, down] -3 to 3, `arms` [left, right] how far up, 0 to 9, `feet` four numbers 0 to 3 for how far up each is, `lean` -3 to 3,
  `dip` how much he crouches, -3 (stretched) to 4, `walk` how far he has gone to the side, -12 to 12, `mouth` how far open, 0 to 5, and `jump`: a hop so high (up to 12) that is over at the end of the step.
  His body never bends or changes in any other way.
- `move` puts a thing at `[x, y]`: its lower left corner, from his left foot. x: his body is 0 to 24, his hands are at -4 and 28; things may be from -24 to 50. y: 0 is the ground, his hands are at 8 to 12,
  the top of his head is 20. A third number is how high it flies on the way, for throwing. `"away"` has it go.
- The first step that moves a thing somewhere has it come there: up from behind the message box, or as `"comes"` says: `"above"`, over the top, or `"grows"`, out of its own lowest row, which is for plants and for small things such as
  drops and sparks. It goes the same way. `"behind": true` puts it behind him. With `"onHead": true` y counts from the top of his head, or of the hat he has on: 0 rests on it.
- `pace`: `smooth`, or `even`, `faster` (falling), `slower` (thrown up).

What makes it good: one small idea, told slowly. A little wind-up, quick in the middle, a moment to look at it. His eyes go first, and then the rest of him. 5 to 9 seconds, and calm: this
is there all day. Whatever he holds moves in the same step as his arm. Nothing goes through him or hangs in the air.

## In a terminal

He is drawn out of characters there, each two dots across and two down, with two colors at most, and one if something behind it shows. So everyone wears **one thing, on their head**, and only a few large shapes work. It is a part of
him: the same dots whatever he does, with a space of its own that everything else goes around. There are no teams.

```json
{
  "name": "Wizard’s hat",
  "colors": { "v": "#8a5fd0" },
  "hat": {
    "picture": [
      "........vv......",
      "......vvvv......",
      "....oooooooo....",
      "vvvvvvvvvvvvvvvv"
    ]
  },
  "mini": {
    "picture": [
      "..vv..",
      "..oo..",
      "vvvvvv"
    ]
  }
}
```

- A letter is one dot, twice as high as it is wide. His head is 12 dots wide, and the last row lies right on top of it.
- `hat` is for him: an even width up to 16, and up to 4 rows. `mini` is the same thing for his minis, whose heads are 6 dots wide: up to 6 wide and 3 rows. Draw that one anew, with only what it is known by. Without it only Clawd can wear it.
- He moves by half a character, so every two rows that are next to each other have to get along, also the last one with his head. Draw in pairs: two letters across of the same color, beginning at an even place, and with a width of 14 or 10 at an odd one. The answer to your Write says which characters have too many.
- He always stays Clawd in it: nothing covers his face or turns him into something else.
- An animation is written as above, and only the pictures of its things are in dots, up to 20 wide and 9 high. Its places and moves are the same as in the app.

## Then

1. Look at the drawing in the answer: is it clear what it is? Are his eyes free? Is it in the middle? The picture it names shows it as it is on the screen; look at it if you may.
2. Better it once if it needs that, not five times.
3. Tell the person where it is: right-click Clawd, or type `/clawd`. A costume is under Hats, Clothes or Accessories, and all of it at once under Sets, in the pack it is in. A team is under Teams. An animation is under
   Animations; “Only this one” beside it has him do it soon. To give it to a friend, send them the file: it goes into the folder of the same name there.
