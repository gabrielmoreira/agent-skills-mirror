# Lint rules

What `note_lint.py` checks, per genre.

| Check | founder | announce | nudge | caption |
|---|---|---|---|---|
| Links to booking or demo pages | flag | flag | flag | flag |
| Sales offer phrases | flag | flag | flag | flag |
| Overclaim words | flag | flag | flag | flag |
| Long dashes | flag | flag | flag | flag |
| Exclamation marks | flag | flag | flag | flag |
| Word range | 120 to 600 | 30 to 120 | 10 to 60 | 15 to 80 |

Turn off a house style check with `--allow dash` or `--allow exclamation` when the sender's style allows it.
The ranges are defaults. Pass `--min` and `--max` to change them.

In the four good-news genres it also flags press release openings: "thrilled to", "excited to announce", "proud to announce",
"huge milestone", "big news".

## Hard messages (`--genre hard --about ...`, 60 to 350 words)

It flags words that hide the size, words that hide who did it, half an apology, bad news dressed as good news and promises
you may break. It flags news that is not in the first 45 words. Then it lists parts that are not in the text:

| About | Parts it looks for |
|---|---|
| all | a way to answer you, I or we as the one who did it |
| price | both prices, the start date, how to leave or stay |
| outage | start and end time, how many it hit, what happened to data or orders, what is different now |
| missed | target and result, cash and how long it lasts |
| layoff | last day, what they are paid, whether more will follow |
| leaving | last day, who takes over, what stays the same |
| shutdown | last day, how to take data out, money already paid, when data is deleted |

It matches English words and common date and money forms. A part written in another way shows as missing: read the line and
decide. It cannot know if a figure is true.
