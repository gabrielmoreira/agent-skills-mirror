# Splitting a question

A good sub-question has one ask and one place where the answer lives.

| Wide (split it) | Narrow |
|---|---|
| How do these tools handle auth and pricing? | Which sign-in methods does tool A document? |
| Is library X good? | Which Python versions does library X list as supported? |
| What do people think of Y? | What does Y's changelog say changed in its last major release? |

## Tips

- One question per entity per attribute is a safe default. Three tools times four attributes is twelve readers.
- Put the expected answer shape in the question: a list, a yes or no, a number with its unit.
- Say where to look first when you know it (the docs, the changelog, the source repo).
- Too many readers costs more than it saves. Group tiny lookups about the same page into one reader.

## Caps

Pick a cap that lets all answers fit in the merge context with room to spare. Divide the room you want to spend by
the number of readers. A cap of about a thousand characters works well for most lookups. Tune it.
