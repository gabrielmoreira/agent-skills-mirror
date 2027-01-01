# Live parity and status

## What each line of live_diff.py means

| Line | Why it costs you | Repair |
|---|---|---|
| gone: the new site answers 404 | Links from other sites and from Google end nowhere | Bring the page back, or a permanent redirect (301) to the page that answers the same question. Not to the home page |
| sent to the home page | The visitor does not find what they came for | A redirect to the closest page |
| Not compared: live leads to another address | The live site sends visitors on, the new one shows a page of its own | Open both. Keep the redirect, or be sure that the new page is meant |
| noindex is on | Set on the test site and forgotten. The page leaves Google | Remove it from the template or the header of the live build. Search the project for `noindex` |
| prices differ | A buyer sees one price here and another at checkout | Take the number from the payment provider and use one source for all pages |
| legal text differs | A promise to your users changed, perhaps while copying | Copy the live text back. A wanted change needs a new date and perhaps a notice to users |
| nearly no text in the HTML | The page is built in the browser. Many crawlers of AI tools do not run scripts | Render the text on the server or at build time |
| form gone, form fields gone | Leads stop and nobody tells you | Put it back. Send a test |
| the mail or phone link is gone | The one way to a person | Put it back |
| addresses of a preview or test site are left | Visitors land on your test site, or on your own machine | Use relative links and one setting for the site address |
| draft text is left | "Lorem ipsum" in front of buyers | Real words, or take the block out |
| the canonical points to another address | You tell Google that another page is the real one | The own live address of each page |
| measuring stops | Your numbers fall to zero and look like a bad launch | Put the same id back, if you still want it |
| new tracker | The cookie and privacy text may not cover it | Name it there first, or leave it out |
| title, description, h1, share picture, structured data | May be wanted. A new title can change what you are found for | Read old and new side by side |

The rule on redirects is Google's: a permanent redirect to the new address, and not many old pages to the home page. Source, read on
31 December 2026: [Site moves with URL changes](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes).

`accepted.txt` holds the lines you wanted, exactly as printed. Keep it with the project. It is the note of what changed on purpose.

## One capabilities status file

- Each capability is listed as Live or Rolling out in one data file (key `status_file`). Pages render a small tag from
  it, so shipping means flipping one value with no page edit.
- Each entry carries its source: a merged change, a deploy or a same-day registry read. While rolling, it names the
  release that flips it. Merged but unreleased means rolling.
- The build stops on a missing field. Nobody types a status word on a page.

## Drafting notes never ship

- The build fails on HTML comments, to-confirm markers and placeholder tokens in public output.

## Text inside images

- When the message of the site changes, check text baked into images (social cards, banners, cover images), not only text
  fields.
