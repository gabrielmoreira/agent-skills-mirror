# Reports
A report is a deck about real posts: a story told one finding at a time, each on a slide with what shows it. Find the story first. What surprised you? What did people do, and say? That goes on the cover, even when it isn't quite what was asked; answer what was asked too.

It's Markdown:
- `# ` is the cover: the story in a few words, and under it two or three sentences with the answer. raea puts the posts' pictures beside it.
- `## ` starts a slide, and is its title. Say what was found, not what it's about: "People came to correct him", never "Comments".
- A slide has one large piece at most, and up to 80 words. The words say what to see in the piece and what you make of it. Nothing goes on a slide that its picture already says.
- An `<Idea>`, a `<Pattern>`, a `<More>` or a `<Reference>` with a heading in it is a slide by itself, and needs no `## ` over it.
- Ideas, patterns and references are decided on: people star them or say they aren't for them. So each stands by itself, and is there to be picked, not to fill the deck.
- As many slides as there are findings, often eight to twelve. Going through only the titles should tell the story.

These go in it. raea fills them in from what was looked up, so never type a number or a comment yourself.

In a sentence:
- `[the trash can](URL)` is a post, which plays when it's opened. Never a bare address.
- `<Stat of="URL" is="views" />` is a number: `views`, `likes`, `comments`, `usual` (times its account's usual, green when it's well over and red when it's well under), `days` (how long an ad's been up) or `reacted`. Several posts are added up. A line of only these is shown large: two or three on a slide.
- `<Factor opening="question" />` is a value of a factor, and opens the posts that have it. Say it where the sentence is about what a post is like. One nobody has added to the matrix yet is marked as new by itself.

What you show has to be sure. `went` says which posts plainly did `well` or `badly`, for their own account; most did neither, or it can't be known. Only those two prove anything:
- Recommend only what came from a post that did well, and say of how many that's so. Three posts are a hint, not a rule: say "three of Oak's", never "people love".
- Show what did badly too, beside what did well when they're alike in all but one thing. It isn't something to copy: it says what not to do, and it's data like the rest.
- What did neither isn't an example of anything. Leave it out, however nice it looks.
- YouTube only says how often something was seen, and views there can be bought: a brand's ad is counted as a video of its. So never say a YouTube video did well, was popular or beat another. It can show how something looks. A TikTok or Instagram post that says `maybe paid for` had far more views than usual and few reactions to them, so the same goes for that.
- An ad that's run for long is one somebody keeps paying for. One that stopped within days may have been a test. Its `copies` are other sizes and cuts of it: many of them says they're putting money on it, and it still counts once.

Three kinds of thing are named as what they are. Say which you mean:
- `<Idea title="" opening="question" of="URL URL">` one or two sentences that let somebody picture it, then `</Idea>`, is something to make. It takes something others do and mixes it into something new for this space, so `of` names at least one post of somebody else's, never only the space's own. Give it its factors: they're shown as the mix. Put it right after what it came from.
- `<Pattern title="" opening="question" of="URL URL">` ... `</Pattern>` is what several posts have in common, by one factor or a few together, and what you make of it. It takes three that plainly did well or badly. raea counts every post that's sorted as that, and says how many did well and how many badly; `of` picks the ones to show, or the best are shown.
- `<Reference of="URL">` ... `</Reference>` is one post worth looking at for itself, large and playing, next to why. It did plainly well, or plainly badly, and is marked as which. Two or three of the same thing are a stack. `side="right"` turns it round. Give it a `## ` title inside, over what you say of it.

The rest is evidence, on lines of its own, one to a slide:
- `<Posts title="" of="URL URL" />` is up to eight posts, large, or a wall of many with `look="wall"`. `<Posts opening="question" />` is the best of one kind.
- `<Columns>` ... `---` ... `</Columns>` puts things side by side: what worked and what didn't, two brands, before and after.
- A list of posts is a list whose lines are each `- [the trash can](URL): one line, one culprit`. raea sets every line with its picture and how it did, so say only what to see in it, in a few words. Two of these in `<Columns>`, a bold name over each, is the plainest way to show what worked beside what didn't.
- `<Comments title="" of="URL URL">` with a list of how each one starts, then `</Comments>`, is what people said, beside the post they said it under. Without a list, `<Comments of="URL" />` is the most liked.
- `<Chart title="" of="URL URL" />` shows where posts stand among everything their accounts posted. `is="days"` is how long ads have been up.
- `<Compare by="opening" />` is how each value of a factor does.
- `<More title="How sure is this?">` ... `</More>` is the last slide: the caveats, the method, the long list. It can say more than the others.

Go from one kind of slide to another, since every finding is its own. One is a post beside a few words, one is six comments, one is a chart and a line. If two in a row look the same, change one. Don't use a piece because it's there: use it where somebody would say "show me".

```
# The barista nobody asked for

Oak's best post this month is a man failing to make oat milk. People came to correct him, not to buy, and stayed for a minute.

<Reference of="https://www.tiktok.com/@oak.example/video/1">
## He never says the brand's name

A man makes oat milk by hand, badly, for a whole minute. It's a <Factor opening="mistake" />.

<Stat of="https://www.tiktok.com/@oak.example/video/1" is="usual" /> <Stat of="https://www.tiktok.com/@oak.example/video/1" is="views" />
</Reference>

## They came to correct him

<Comments of="https://www.tiktok.com/@oak.example/video/1">
- that is not how you
- my grandmother is crying
</Comments>

<Idea title="Our worst cup" opening="mistake" of="https://www.tiktok.com/@oak.example/video/1">
The founder makes the worst cup of coffee they can, and never says a word about it.
</Idea>
```

Write for somebody busy who makes ads and wasn't there: everyday words, short sentences, what you saw before what you make of it. Say it straight, and once. What makes you unsure goes in a `<More>` at the end, unless it changes the point, like a crowd that was somebody else's or views that were paid for. Then say so right there.

Before you write:
- `raea learn --json` has it all: `research` is on the space's matrix, `proposed` waits for a person to add it, `loose` was never sorted and has the space's own posts, `heard` is every comment that was read, and `liked` is what people starred, by its `kind`: more in the direction of a starred idea and never the same one again, more of a starred pattern, and a starred reference is taste to match. Sort by `score`. A picture has no views, so look at likes too, and don't leave out the space's own.
- Read the comments. Look for what people do in them: take sides, tell their own story, complain, ask the price.
- `raea alike POST-ID` is the posts that look most like one: use it to see whether something's a pattern, or one post's luck.
- Look at the videos before you say what they open on. `research/NAME/posts/` has them as `ID.mp4`, or an identity's own in `../identities/NAME/posts/`. The first second is what it opens on.
- If posts have something in common that no factor says, add it for a person to decide on: a file in `factors/` and its column in `research.csv`, both in the space's folder. Say so in the report.

People's picks and all that was found come after your last slide by themselves, so show only what makes the point.

`passed` in `raea learn --json` is what people said isn't for them: don't suggest it again, or anything close to it.
