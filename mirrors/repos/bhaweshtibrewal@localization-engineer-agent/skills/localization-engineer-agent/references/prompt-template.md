# Prompt template for one language

```text
Translate each numbered line into <LANGUAGE> (<WRITING SYSTEM>).
Reply with the same numbers, one line each, in the form "<number> | <translation>".
Do not skip, merge or reorder lines. Do not add notes.
Keep these terms exactly as written: <TERM 1>, <TERM 2>.
Translate every other word, including short labels such as "Next", "Close" and "Total".
Placeholders in curly braces, like {name}, stay unchanged. So does every \n (a line break).
Tone: plain and friendly. Use the form of "you" that a shop would use with a customer.

1 | Start your free check
2 | Your report is ready
3 | Download as PDF
```

## Notes

- Name the script as well as the language when two scripts share one language name.
- List the keep-as-is terms. Without the list the model guesses and keeps too much.
- Ask for one language only. Several languages in one reply get cut off.
