# Page blueprints for answer engines

Answer engines run on top of normal search. A page that is crawlable, clear and useful is the base. These blueprints
make the useful part easy to lift and easy to trust.

## The answer-first block

- Make the heading the reader's real question, in their words.
- Put a complete answer in the first two to four sentences under it. No warm-up, no "in this article".
- Define each key term in one sentence that would still make sense quoted alone.
- One idea per block. Use lists for steps and tables for comparisons.
- Keep every fact in the server-rendered HTML. Text drawn by scripts is often invisible to AI fetchers.

## Product or service page, in order

1. A one-sentence definition of the product.
2. The pain it removes, shown through a concrete customer story.
3. The mechanism, step by step.
4. The intended audience.
5. What sets it apart, told only through facts about this product.
6. Customer questions, each answered directly.
7. Proof: docs, demos, data and sources.
8. Limits. List the jobs it is not built for, so assistants stop inventing features.
9. The named owner, the first publish date and the last real update.

## Title, H1 and first section

- Title: the phrase people search, plus the brand.
- H1: a plain sentence for humans, 70 characters or fewer.
- First H2: the main search intent phrased as a question. The opening paragraph beneath it answers it in full.
- Meta description: one sentence ending on a concrete proof point or limit.

## Page types and matching schema

| Schema that fits | Page type | Its single job |
|---|---|---|
| CollectionPage with ItemList | Hub | Groups every page of a topic under clear headings, with counts |
| Article with BreadcrumbList | Guide | Settles one search intent fully |
| DefinedTerm (DefinedTermSet on the hub) | Glossary entry | Gives one term a quotable definition |
| SoftwareApplication | Integration | Shows the product working alongside another tool, steps in plain HTML |
| WebPage with BreadcrumbList | Use case | Walks one buyer type through one job |
| SoftwareApplication or Product | Product | Explains the offer and the mechanism |
| Product with Offer | Pricing | Sets out each plan, its limits and a short FAQ |

Schema must describe what the visible page already says. Check the engine's current docs before adding markup for
a rich result type, since engines retire them. Each spoke links to its siblings, its hub and the pages where people
buy. Every page carries the shared Organization and WebSite graph.
