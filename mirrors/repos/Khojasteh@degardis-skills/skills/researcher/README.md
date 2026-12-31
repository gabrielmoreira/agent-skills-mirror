# Researcher

**Version:** `1.0.0` · **License:** [MIT](../../LICENSE) · [Changelog](CHANGELOG.md)

Get help from your AI agent with scientific research, from the first question to the reply to reviewers.

## What Researcher does

Researcher is a skill for scientific research in any field. It's for students, researchers, and anyone else who needs an answer based on evidence. With it, your agent can help you:

- **learn** what is already known, and whether your idea is new;
- **plan** a study, a thesis, or a grant proposal;
- **do** research, such as analyzing your data or running a simulation;
- **write** a paper, improve a draft, or answer reviewers; and
- **check** a published paper or your own work.

AI agents make research mistakes that are hard to notice, because the text still sounds right. An agent may cite a paper that doesn't exist. It may replace a missing detail with a likely one. It may say that one thing causes another when the data only show that they occur together. Researcher is written to prevent mistakes like these.

### An example

You ask your agent whether students learn more when they take notes by hand than on a laptop.

A [well-known study from 2014][notes-2014] says yes. An agent may find that study, stop there, and tell you that laptops are bad for learning.

With Researcher, the agent should also look for studies that disagree. Researchers repeated the experiment in [2019][notes-2019] and in [2021][notes-2021], and found no clear difference. Then a [2024 review][notes-2024] combined 24 studies and found a small advantage for handwriting.

So you get a more careful answer: writing by hand may help a little, but the studies don't all agree. You also get the sources, so you can check the answer yourself.

> [!CAUTION]
> A skill is guidance, not a guarantee. Check the sources, numbers, and conclusions before you publish them or use them for a decision, especially about someone's health or safety. An agent can misunderstand or skip guidance, and this skill can have defects or gaps.

## What to expect from your agent

### You can see where each fact comes from

Your agent looks up each reference before it uses it. It checks that the work exists, that it says what it's cited for, and that the publisher hasn't withdrawn it. If the agent can't check a reference, it tells you.

Some facts are known only to you, such as the number of your ethics approval. The agent doesn't guess them. It puts a mark in the text, such as **[AUTHORS: ethics approval number]**, and gives you a list of the marks that are left.

If you ask whether an idea is new, you get the closest work that the agent found, and where and when it searched. No search can prove that nobody has had the idea before, so the agent doesn't promise that.

### You learn how sure the answer is

Before your agent gives you a conclusion, it looks for other explanations. The result could come from chance, from a measurement error, or from the way people were chosen for the study. If the evidence can't exclude an explanation like this, you read about it next to the conclusion.

The agent also separates what was planned from what was noticed later. If you look at enough numbers, some of them will form a pattern by chance. A pattern that someone noticed in the data needs other data to confirm it.

Sometimes the answer is that your data can't decide the question. The agent then tells you which data could. It also tells you if your idea is wrong or already known, because that can save you months of work.

### Your kind of research has its own standard

Not all research tests an idea. A survey may estimate a number. A study of a thousand genes may look for a few that deserve attention. Interviews may show what an experience means to people. Other work builds a tool or proves a theorem.

Your agent plans and judges each kind in its own way. For example, it doesn't add a statistical test to an interview study to make it look more scientific. If your study combines two kinds, it plans each one and then explains how they fit together.

### Your work stays yours

When your agent revises your text, it keeps your meaning. If it changes something the text claims, it shows you the new wording next to the old one.

If it finds a mistake in your analysis, it tells you what is wrong and which results are affected. It may remove a result that the mistake makes unusable, and it tells you when it does. It doesn't put its own analysis in your paper unless you ask for that.

You are responsible for what you publish, so the last step is yours. The agent prepares the paper or the registration of your study, but it sends nothing until you clearly tell it to. If a journal asks how you used AI, the agent writes a true description of what it did.

### Some steps wait for permission

- **Research about people or animals** often needs approval, for example from an ethics committee. Your agent helps you find out who decides and what the current rules are. It doesn't decide for them. Until the work is allowed, it doesn't contact anyone or open private records about people. It can still design the study and prepare the analysis.
- **Communities can have their own rules.** For example, an Indigenous people may decide about research on its land, its history, or its members. The agent looks for this before the work begins.
- **A paper you're reviewing for a journal** is confidential, and some journals don't allow AI tools to read it. The agent finds out what is allowed before it opens the file.
- **Your unpublished ideas and data** stay out of web searches and other online services unless you allow it.
- **Code from someone else** runs only if you agree, or if your request needs it.

## Fields it knows

Every field has its own ways to make a mistake. In ecology, an animal that nobody saw may still live there. In finance, a list of today's companies leaves out the ones that failed. In history, it matters who wrote a document, and for whom.

Researcher has guidance of this kind for these fields:

| Area | Fields |
| --- | --- |
| Medicine and health | Treatment and prevention, diagnosis and screening, epidemiology, health services, nutrition, human physiology and sport, laboratory research on diseases and drugs, biomedical engineering |
| Life sciences and agriculture | Molecular and cell biology, genomics, microbiology, neuroscience, animal biology, plant biology, ecology, evolution, crops and forestry, livestock and veterinary medicine, fisheries, food science |
| Physical and earth sciences | Physics, chemistry, materials science, astronomy, geology, climate and oceans, pollution of water, soil, and air |
| Engineering and design | Mechanical, civil, and aerospace engineering, electrical engineering, chemical engineering, energy systems, robotics, architecture and design |
| Mathematics and computing | Mathematics, statistics, algorithms, machine learning, computer systems, computer security, software engineering, human-computer interaction |
| Social sciences | Economics, finance, management and marketing, political science, sociology, anthropology, psychology, education, communication and media, geography and planning |
| Humanities | History, archaeology, linguistics |

If your field isn't in the table, you can still use Researcher. The agent first finds out what your field accepts as good evidence.

## Methods it knows

Many methods are used in more than one field. Researcher has guidance for these:

- **Working with numbers:** statistics, surveys, and combining the results of many studies.
- **Finding causes without an experiment:** for example, comparing places before and after a new law.
- **Working with words:** interviews, observations, historical documents, and large collections of text.
- **Working with computers:** simulations, tests of algorithms, and models that learn from data.
- **Working with special data:** maps and satellite images, genetic data, online posts, and records of who cites whom.
- **Comparing products:** the effect of a product on the environment, from its production to its disposal.
- **Proving a statement:** writing a mathematical proof, or looking for the first step that fails in someone else's.

## What it can't or won't do

- **It can't work in a laboratory or in the field.** Your agent can plan an experiment and prepare its analysis. Someone else must carry it out and bring back the data. Until then, the idea is still untested.
- **It can't search without a search tool.** If your agent has no access to research literature, it works with the papers you give it and says so. It may ask you for a paper that it can't open.
- **It can't tell you that someone cheated.** If the numbers in a paper don't agree, the agent shows you where, and what could explain it. An honest mistake is the first possibility. In a serious case, it tells you who can investigate.
- **It can't give you medical advice.** A study describes a group of people. It doesn't say what you should do.
- **It won't help with serious harm.** The agent doesn't work out dangerous details, such as how to make a disease spread more easily, whatever the reason.

Everyday questions, market research, and product research are outside its scope.

Researcher shares some habits with the other skills in this collection, such as asking before crossing a limit. See [what the skills are designed to do](../../docs/design-principles.md).

## What you can ask for

Copy a request below and change it to fit your work. Your own words are fine. What matters is the result you ask for and the limits you set.

### Learn what is known

**Find out what research shows**

```text
Do teenagers sleep more when school starts later?
Tell me what the research shows. I'm preparing a proposal for our school board.
```

You get the answer first. Then you see the evidence for and against it, how strong that evidence is, and what is still unknown. If you need more depth, ask for a systematic review. That's a review that follows a fixed plan and tries to find every relevant study.

**Find out whether an idea is new**

```text
Has anyone used sound recordings to estimate how many insects live in a field?
You may search for this idea in these words.
```

You get the closest existing work and the exact difference between it and your idea. If someone has already done the same thing, you get that work.

**Find a question for your research**

```text
Suggest research questions about heat in cities for my master's thesis.
I have eight months, no budget, and experience with satellite images.
```

You get a few questions that you could really answer with what you have. For each one, you learn who would care about the answer, what it takes, and what could go wrong.

### Plan your research

**Plan a study**

```text
Plan a study to find out whether a ten-minute walk before class improves attention.
I can ask about 60 students at my university to take part.
```

You get a plan that someone else could follow, with the approvals you need before you start. If 60 students are too few to answer the question, you learn that now and not after the study.

You can also ask for one part of a plan, such as the number of participants or the questions for an interview.

**Improve a grant proposal**

```text
Shorten this grant proposal to six pages. Keep the aims and the budget as they are.
```

You get the shorter proposal and a list of the changes to what it claims or promises. If the agent sees a problem that you didn't ask about, it tells you and leaves that part as it is.

### Do the research

**Analyze your data**

```text
Does the new fertilizer increase the harvest? The data are in harvest.csv, one row for each plot.
We chose by chance which plots got the fertilizer. Nobody has looked at the results yet.
```

You get the answer, the size of the difference, and how certain it is. You also learn whether the answer changes when the data are analyzed in another reasonable way. The steps are included, so that someone else can repeat them. Your original file isn't changed.

This also works for material without numbers, such as interviews or old letters.

**Find something new**

```text
Which common way of filling gaps in daily temperature records works best?
Test them on simulated data. I want to publish the result if it's new.
```

The agent looks for existing answers first. It decides how to judge the methods before it sees any results. Then it runs the tests and looks for mistakes in its own work. You get a new result with its limits, or a clear reason why there isn't one.

### Write about your research

**Write a paper from your results**

```text
Write the methods and results sections of our paper from the files in results/.
We want to send it to [name of the journal].
```

You get text that follows the journal's current instructions. Each claim is supported by your results or by a source. If your results don't support something you want to say, the agent tells you and suggests what you can say.

**Improve the language**

```text
Improve the English in this manuscript. Don't change what it claims.
```

If clearer words would change the meaning of a sentence, the agent leaves the sentence as it is and shows you a suggestion.

**Answer reviewers**

```text
Here are the reviewers' comments on our paper. Revise the paper and write our reply.
```

You get a short list of decisions that only you can make, an answer to each comment, and the revised text. The agent doesn't agree with a comment only to please the reviewer. If a reviewer is wrong, the reply explains why.

### Check research

The agent doesn't change the work it checks.

**Check a paper before you rely on it**

```text
Can we rely on this paper? We want to use its method in our laboratory.
```

You get an answer for each important claim. A claim can be:

- supported by the evidence;
- supported, but only in a more limited form;
- not supported by the evidence in the paper, although it may still be true;
- shown to be false; or
- not verified, with the check that is still missing.

**Repeat a published result**

```text
Use the authors' code and data to calculate the numbers in Table 2 of this paper again.
```

You learn which numbers are the same and which are different. For each difference, the agent looks for the cause and tells you whether it affects the paper's conclusion.

**Get comments before you submit**

```text
Review my draft as a strict journal reviewer would. Don't change the text.
```

You get the problems that affect your conclusions, each with a way to solve it. Smaller comments come separately.

## Write a good request

A short request is enough to start. These details help your agent guess less:

- what you want to know, and who will use the answer;
- what you have, such as data, notes, time, money, or equipment;
- where you want to publish or send the text, if you know; and
- what the agent may do, such as use public datasets, install software, or pay for computing.

Some work needs more information:

- **For data,** say how they were collected and whether anyone has already seen the results. The agent needs this to decide how strong the conclusion can be.
- **For data about people,** say which approval or consent you have, and whether it allows an AI service to read the data.
- **For someone else's unpublished work,** say how you got it, and whether its author or the journal allows AI help.

## Get Researcher

Download the latest packaged [Researcher skill][packaged-skill] as a ZIP. A skill is a set of instructions your agent may act on. Before you install any third-party skill, check its instructions and executable files, and make sure you trust where it came from.

Then follow the [installation guide][installation-guide] to put it where your agent can use it.

More help:

- [How to get good results](../../docs/using-skills.md) explains how to write a request.
- [Troubleshooting](../../docs/troubleshooting.md) helps when the agent doesn't use the skill or the result looks wrong.
- [Share a report](../../docs/feedback.md) if something still doesn't work.

[notes-2014]: https://doi.org/10.1177/0956797614524581
[notes-2019]: https://doi.org/10.1007/s10648-019-09468-2
[notes-2021]: https://doi.org/10.1177/0956797620965541
[notes-2024]: https://doi.org/10.1007/s10648-024-09914-w
[packaged-skill]: ../../../../releases/latest/download/researcher.zip
[installation-guide]: ../../docs/installation.md
