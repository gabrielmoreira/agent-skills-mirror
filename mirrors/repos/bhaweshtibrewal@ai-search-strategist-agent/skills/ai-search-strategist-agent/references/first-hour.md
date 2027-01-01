# The first hour: whom do the answers trust?

An AI answer with web search rests on a handful of pages. Find those pages first. A place on one of them often comes sooner than a
new page of your own gets found.

## 1. Ten questions (10 minutes)

Fill in the brackets with the words your buyers use in emails, not with yours.

| Kind | Question |
|---|---|
| Category | best <category> for <your kind of buyer> |
| Category | <category> for <one person or a small team> with <one limit: no budget, no IT, one location> |
| Problem | how do I stop <the problem that makes them look> |
| Problem | <task> without <what they hate about it> |
| Choice | <best-known rival> or <second one> for <your kind of buyer> |
| Way out | alternative to <best-known rival> that <the thing they lack> |
| Price | what does a <category> cost for <size> |
| You | is <your name> any good |
| You | <your name> or <best-known rival> |
| Doubt | is <category> worth it for <size> |

## 2. The answers (30 minutes)

- **The agent does the first round.** With web search it asks all ten itself and saves each answer with its links. That is one engine in one
  mood. It is enough to start and it must be named: "asked by <tool>, <date>".
- **You do the five that matter most** in the engines your buyers use, signed out or in a private window, with web search on. Copy the
  whole answer with its sources.
- One text file each, `answers/01-chatgpt.txt`: `Question:`, `Engine:`, `Date:`, then the answer.
- The same question gives another answer tomorrow. Ask the three most important ones three times.

## 3. The count (1 minute)

```text
python3 scripts/answer_sources.py answers/ --brand "<name>" --domain <your site> --rival <their site>
```

## 4. Are the doors open? (5 minutes)

Open `<your site>/robots.txt`. A blocked name here cannot be fixed by any text. Read on 31 December 2026:

| Name in robots.txt | Blocked means |
|---|---|
| `OAI-SearchBot` | Not shown in ChatGPT search answers, at most a plain link. A change takes about 24 hours. `GPTBot` is about training, another matter ([OpenAI](https://developers.openai.com/api/docs/bots)) |
| `PerplexityBot` | It is the one that brings sites into Perplexity's results, and they advise to allow it ([Perplexity](https://docs.perplexity.ai/guides/bots)) |
| `Claude-SearchBot` | Not indexed for Claude's search. `ClaudeBot` is about training ([Anthropic](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler)) |
| `Googlebot` | The page has to be indexed and allowed to show a snippet. No special file, no special markup is needed for AI Overviews and AI Mode ([Google](https://developers.google.com/search/docs/appearance/ai-features)) |

So nobody has to sell you an "AI file" for Google. A closed door goes to SEO Implementation Engineer Agent
(`seo-implementation-engineer-agent`).

## 5. The order

1. A wrong fact about you, wherever it stands. The page the answer took it from is in its links.
2. The pages that carry three or more of your questions.
3. Questions where you are named and not linked: your own page for exactly that question.
4. Questions where a rival's own page is the source: yours, with a number only you have.
5. Everything on one question only waits.
