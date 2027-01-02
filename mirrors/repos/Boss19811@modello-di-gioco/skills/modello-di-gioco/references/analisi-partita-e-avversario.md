# Match analysis and opponent adaptation

## Contents
- What this module does
- The compact input
- Reading the input
- Questions about the opponent, moment by moment
- From symptom to solution
- From the input to the corrective week
- Absences, player traits and rotation (adaptation by this skill)
- Output formats

## What this module does

The coach pastes a few facts about the last match and the next opponent. The skill turns them
into a corrective week: one problem to fix, the solution in the model that fixes it, and the days
where it is trained.

- **The model does not change from match to match.** Only the details of the plan change:
  which build-up, which pressing trigger, how many stay in the rest defence, who plays where.
  Changing the model every week would mean teaching the team again from zero.
- The skill does **not** watch video or compute statistics. It works only with what the coach
  writes. If a fact is missing, it says what it assumed.
- The compact input format below is a design of this skill, not of the book.

## The compact input

Two lines: our match, then the next opponent. Fields are separated by `|`. English or Italian
keys both work; fields can come in any order and any of them can be left out.

```text
MATCH: L 1-2 away | LOST: left wing, our third, ~8 | CONCEDED: 1) counter after our corner 2) cross from our right | BUILD-UP: their 2 strikers on CBs and GK, we went long | FITNESS: faded after 60′; out RB (injured), ST (suspended)
OPP: 4-4-2 | PRESS: high, 2 strikers, on back passes | THEY BUILD: long to a tall striker, second ball | THREATS: fast left winger stays high; corners
```

| Field | EN key | IT key | What to write |
|---|---|---|---|
| Result | MATCH | PARTITA | Result, home or away, how the score moved |
| Lost balls | LOST | PP | Where we lost the ball most: third (our, middle, their) and corridor (wing, half-space, centre), about how many times |
| Goals conceded | CONCEDED | GS | For each goal: the moment it came from and the zone |
| Build-up | BUILD-UP | COSTRUZIONE | Where our build-up got stuck and what they did to stop it |
| Fitness and absences | FITNESS | FORMA | When the team dropped, who is out next match, who is tired |
| Their system | OPP | AVV | Their shape (4-4-2, 4-3-3, back three…) |
| Their press | PRESS | PRESSIONE | How high, with how many, on which signal |
| Their build-up | THEY BUILD | COSTRUISCONO | Short from the GK or long; with two or three at the back |
| Their threats | THREATS | PERICOLI | Their dangerous players by trait (speed, height, long throw) and set pieces |

Corridors and sides are always seen from our attacking direction: "left wing" is our left.

## Reading the input

1. **Facts, not adjectives.** "We were soft" or "no intensity" is not a fact. Turn it into a
   moment and a zone. If that cannot be done, ask one question or take the most likely reading
   and say which one.
2. **Ask little.** With at least two facts about our match or one about the opponent, do not
   ask, except for our formation if it is missing: state the other assumptions in one line. With
   less, ask at most 3 questions in one message.
3. **One problem per week.** Pick the **highest error**: the one that cost goals or came back
   most often, in the moment that hurts most. At most one secondary problem, and only as a
   Friday detail or a lever in Thursday's drills.
4. **Separate three causes**: a gap in the model (the team does not yet do what it trains), a
   feature of the next opponent, fitness or absences. Each one goes in a different place of
   the week (see the tables below).
5. **One episode is not a trend.** A single goal from a single mistake goes in the video and in
   a question to the player, not in the whole week, unless it repeats an error already seen.
6. **The next match decides between equals.** If two problems weigh the same, choose the one
   the next opponent will expose. Say the choice in one line.

## Questions about the opponent, moment by moment

Each of their moments is one of ours: their build-up is our pressing, their press is our
build-up, what they do on losing the ball is our counter, what they do on winning it is our
rest defence. Answer what the input allows; leave the rest as "to watch in the match".

| Their moment | What to find out | What it sets in our plan |
|---|---|---|
| Their build-up | Do they start short from the GK? Two or three at the back? When do they go long? | Our 4-4-2 block height, which trigger we wait for, whether the line prepares to drop |
| Their organised defence | How many press our first line? Do they follow our holding midfielders? High, medium or low block? | 2+4 or 3+2, third player and long ball as exits, 2-3-5 or 2-2-6 in their half |
| Their defensive transition | Do they press at once or drop back? How many stay behind the ball? | First choice after winning it: depth at once or a safe first pass out of pressure |
| Their offensive transition | How many stay high when they defend? Is there a fast wide player waiting? | Our rest-defence count (2+2, 3+2, 4+2) and how many attack |
| Set pieces | Who is tall? Who takes them? How many of theirs stay out of the box? | Marking on their set pieces, rest defence on ours |

## From symptom to solution

The solutions come from the model's own content (`sistema-di-gioco.md`, `principi.md`). Days are
written for a Sunday match (in Italian answers G+2, G-1): MD+2 Tuesday, MD+3 Wednesday (5-session
week), MD+4 Thursday, MD-2 Friday, MD-1 Saturday.

| Symptom in the input | First thing to check | Solution in the model | Where in the week |
|---|---|---|---|
| Balls lost in our third against two pressing strikers | Is the GK used as the extra player? Do the holding midfielders move before the press? | 2+4: GK and centre-backs make 3 v 2; midfielders wait behind their strikers and go when the GK looks at the centre-back | MD+2 simple situation if it is the highest error; MD+4 build-up situation against two strikers; MD-2 GK and centre-back timing |
| Balls lost in our third against three pressing players | Do we still build with two at the back? | 3+2 with a holding midfielder between the centre-backs, or the far full-back tucked in; GK weak with his feet: long ball and second ball | MD+4 situation against three; MD-2 the dropping midfielder's timing |
| Build-up stuck: our holding midfielders always marked | Does the marked player stay in the lane he should clear? | The marked player drags his marker away; the ball goes beyond through the third player; if all are covered, long ball and second ball with six players close | MD+3 small groups (5-session week); MD+4 situation with man-oriented pressing |
| Balls lost in the middle third, in the centre | Do receivers scan before receiving? Do they receive facing their own goal? | Half-turned reception, third player when marked, diagonal passes; consolidate when depth is closed | MD+2 or MD+3 with few players; MD+4 development situation |
| Goals conceded on the counter after losing the ball in attack | Was the rest defence counted on their high attackers, plus one? | Recount for the next opponent (a fast wide player waiting counts as a striker); counter-press only with three team-mates within about 10 m | MD+4 attack situation with a counted rest defence; MD-2 rest defenders' positions |
| Goals conceded after our own set piece | How many stayed out of the box for their counter? | Rest defence on set pieces counted as in open play: their players left high, plus one | MD-2 set pieces |
| Long balls behind our line | Did the line step up with an uncovered ball? | Line rule: step up with a covered ball; with an uncovered ball stop, then drop when the carrier loads the kick | MD+3 or MD+4 defensive situation with long balls allowed |
| Our press beaten easily | Did we press without a trigger, or with the team stretched? | Press only on the four triggers and with the team compact; curved runs that close the inside pass | MD+4 themed match; MD-2 the triggers of the front two |
| Many crosses conceded from one flank | Does the winger drop to the midfield line? Does the full-back face their winger alone? | 4-4-2 block with the winger back on the midfield line; the far full-back and the other midfielder tuck in; delay, do not dive in | MD+4 defensive situation on that flank |
| Possession but no chances against a low block | How many in the last row? Do we arrive in the box or wait in it? | 2-3-5 with five in the last row; 2-2-6 only with the ball settled in their half and one of their strikers high; cut-back from the by-line | MD+4 attack situation in their half |
| Few counter-attacks after winning the ball | Does the player who wins it already know who is running? | Depth first if it is there; the front four go, at least two (one more than their strikers) stay below the ball line | MD+4 transitions inside every drill; MD-2 speed drill |
| Team faded after 60′ | Is it fitness, or rotation and load? | Not a tactical fix: Thursday's duration in blocks with short rests at match pace, planned substitutions, from 60′ press only on the clearest triggers | MD+4 duration; load rules in the week plan |

## From the input to the corrective week

1. **Match reading** (three lines, before the week): what happened, the highest error, the
   opponent's one or two key traits.
2. **Principle of the week** = the solution of the highest error. If the four-week cycle had
   planned another moment, the cycle gives way for this week: say so.
3. **Place it in the week** (3 sessions: Tuesday, Thursday, Friday; 5 sessions add Wednesday
   and Saturday):

| Day | What enters | How |
|---|---|---|
| Tuesday (MD+2) | Our last match, not the next opponent | Video clips on the highest error; the same error as a simple situation with low opposition; usual rules for players who played at least 60′ |
| Wednesday (MD+3), 5-session week | The problem at unit and small-group scale | Few players, about 150 m² each; the game corrects without stops |
| Thursday (MD+4) | The plan for the whole team | Situation of the week in the zone where the problem happens, then a themed match in which one side plays with the next opponent's shape and way of pressing or building |
| Friday (MD-2) | Pair and individual details | Little opposition, short series; set pieces from the input; game plan 15-20′ |
| Saturday (MD-1), 5-session week | Review | Game plan and set pieces with simple drills |

4. **Same drills, one lever.** Keep the team's known drills and change one lever to bring in
   the opponent: how many press, where they press, how they build. Do not invent a new drill
   for every opponent.
5. **Themed match card.** Describe the opponent's way of playing as the shape and rules of one
   side (e.g. "the defending side presses with two strikers in a 4-4-2 and goes on every back
   pass"). Numbers only: never write who imitates which opponent.
6. **What to check at the next match**: two or three yes/no questions tied to the highest error
   (e.g. "Did the GK play the free centre-back when their striker came out and pressed?").

## Absences, player traits and rotation (adaptation by this skill)

> The book gives the principle "change the task, not the principle" and the adaptation table in
> `sistema-di-gioco.md`. The cases below apply it to the match input: they are an adaptation built by
> this skill. Say so when you use them.

| Absence or trait | Effect on the plan |
|---|---|
| Reserve GK, or GK weak with his feet | No build-up inside the box; the extra player comes from a dropping midfielder (3+2), or long ball and second ball |
| A centre-back out, the replacement is slow | The line steps up only with a covered ball; the GK stays off his line to cover the space behind |
| A full-back out, no natural replacement | A centre-back plays there and stays in the rest-defence back row; or the 1-3-5-2 if the wingers can defend 1 v 1 |
| A holding midfielder out | The replacement keeps the rest-defence task first; the other midfielder chooses when to join the attack |
| The striker out | Pick by trait: if the replacement comes short, the attacking midfielder attacks depth; if he cannot hold the ball, long balls into space, not to his feet |
| A fast winger available | He stays wide and high; depth first in offensive transition; on his side the full-back plays inside (one wide, one inside) |
| Several players tired (two full matches in a row, little sleep, work shifts) | Lower block height, press only on the clearest triggers, substitutions decided in the week |
| Mandatory young players (league rules) | Decide their roles first, then adapt tasks; check the official bulletin every season |

**Rotation by available players**: decide the likely XI by Thursday, so the themed match is
played with the players who will start. Whoever will come on trains the same tasks on Friday.
Youth teams: the same reasoning with prudent loads; injuries and return to play belong to qualified staff.

## Output formats

**Corrective week** (post-match input):
1. Match reading, three lines; then one line of assumptions if fields were missing.
2. The usual week header and table (`settimana-dilettanti.md` or `settimana-professionisti.md`).
3. Cards: one for each situation, tension block, themed match and speed drill, as in every week (SKILL.md, section 7).
4. One line on absences and rotation, then what to check at the next match.
5. The mandatory closing line, once, at the end.

**Counter-moves against an opponent** (no match data, only the opponent):
1. One line per moment from the opponent table: "They … → we …", using only the model's
   solutions.
2. Which drill of the week carries each counter-move (Thursday or Friday), with a card if asked.
3. This plan is a card: it ends with the mandatory closing line.
