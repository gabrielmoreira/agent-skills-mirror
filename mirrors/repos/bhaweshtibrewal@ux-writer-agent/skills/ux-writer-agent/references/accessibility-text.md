# Accessibility text

Words people hear through a screen reader or read out of context. Write them with the same care as visible words.

## Alt text

- Say what the image shows and why it is there, in one short sentence. "Chart: sign-ups doubled in March."
- Decorative images get empty alt text (`alt=""`) so screen readers skip them.
- Do not start with "Image of". The reader already says it is an image.
- Text inside an image goes in the alt text word for word, or better, out of the image.

## Accessible names for icon buttons

- Every icon-only button needs a name: the verb and the object. "Delete project", not "Trash" or "Icon".
- The name matches the tooltip when there is one.
- Toggle buttons say the action or the state consistently. "Mute notifications" with a pressed state, not a label
  that flips between "Mute" and "Unmute" while the state also flips.

## Link text

- A link makes sense out of context. Screen reader users often list all links on a page.
- "Read the pricing guide", not "click here" or "learn more". If design needs "Learn more", give it an accessible
  name such as "Learn more about pricing".
- Say when a link opens a new tab or downloads a file. "Download the report (PDF, 2 MB)".

## Live updates

- Content that changes without a page load (a toast, a new message, a finished upload) is announced in a live region.
- Polite for routine updates ("Upload complete"). Assertive only for errors that block the user.
- Announce the result, not the process. "3 files uploaded", not a stream of percentages.

## Form errors

- Each error is tied to its field (for example with `aria-describedby`) so it is read when the field gets focus.
- The error says what is wrong and how to fix it. "Enter a date after today", not "Invalid input".
- On submit with errors, move focus to a summary at the top that links to each field.
- Never mark a field as required by colour alone. Say "required" in the label or its accessible name.
