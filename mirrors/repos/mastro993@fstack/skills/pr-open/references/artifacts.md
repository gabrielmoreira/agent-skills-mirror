# Artifacts

A Markdown or HTML file in the pull request's Artifacts tab, on github.com. Use one for evidence that helps the review and doesn't fit the body: a verification report, a benchmark, a long log or trace, an interactive demo. Publish none when the body already says it all. Screenshots and videos stay in the body, as [previews.md](previews.md) says.

1. Write one self-contained file per subject: `.md`, or `.html` with its CSS, scripts, and images inline. Start it with the command that produced it and the commit it ran on. Check it as previews.md says before attaching.
2. Publish it on the commit it describes. The name is lowercase words with hyphens; publishing it again under the same name adds a version:

   ```bash
   gh api -X PUT repos/<owner>/<repo>/pulls/<n>/artifacts/<name> \
     -f type=<generic for .md, embedded_html for .html> -f commit_oid=<full sha> -F body=@<file> --jq .number
   ```

3. Link it with `gh pr edit`, beside the result it backs: `[<name>](https://github.com/<owner>/<repo>/pull/<n>/artifacts/<number>)`. State the result in the body too: the tab is a preview, and a reviewer who hasn't turned it on can't open it.

When GitHub refuses, put a log or report in a `<details>` block in a comment, link that instead, and say so in the reply. Over 65,536 characters, comment only the part that backs the result, and put the whole file on a prerelease asset or the repository's approved artifact store.
