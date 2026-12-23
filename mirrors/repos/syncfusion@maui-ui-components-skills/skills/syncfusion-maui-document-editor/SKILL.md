---
name: syncfusion-maui-document-editor
description: Implements the Syncfusion .NET MAUI Document Editor (SfDocumentEditor) for creating, opening, editing, reviewing, and printing Word documents in MAUI apps. Use this skill whenever the user adds a Word-style editor or ribbon to a .NET MAUI app, works with DOCX, DOTX, SFDT, or TXT documents, or automates text, tables, lists, images, hyperlinks, styles, comments, tracked changes, find and replace, form fields, or editing regions from C# or XAML. Also use it for SfDocumentEditor setup, ServiceUrl and DOC or RTF conversion, EditorReady, read-only documents, and Document Editor troubleshooting.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# Implementing the .NET MAUI Document Editor

The Syncfusion .NET MAUI Document Editor (`SfDocumentEditor`) lets users create, edit, format, review, and print Word documents inside a .NET MAUI app. On Android, iOS, Mac Catalyst, and Windows, it shows a Word-style ribbon. Every editing action is also available as an asynchronous method, so your code can drive the editor.

## When to Use This Skill

Use this skill when the user wants to:

- Add a Word-style editor with a built-in ribbon to a .NET MAUI app.
- Create, open, save, or print DOCX, DOTX, SFDT, or TXT documents.
- Insert or edit text, fields, page numbers, a table of contents, footnotes, endnotes, text boxes, tables, lists, images, and hyperlinks from code.
- Read or apply styles and character or paragraph formatting.
- Build a review flow with comments, tracked changes, read-only mode, or restricted editing.
- Fill templates that use form fields and editing regions.
- Find and replace text, or read the selection, bookmarks, and undo state.
- Fix a Document Editor problem, such as a document that does not open, a save that shows a picker, or a method that does nothing.

## Component Overview

**Key Capabilities:**
- **Document management:** create, open, save, and print documents. Supported formats are SFDT, DOCX, DOTX, and TXT.
- **Built-in ribbon:** Word-style commands on Android, iOS, Mac Catalyst, and Windows.
- **Code-driven editing:** asynchronous methods for text, fields, tables, lists, images, and hyperlinks.
- **Page layout:** print or web layout, zoom, page navigation, page setup, and breaks.
- **References:** bookmarks, hyperlinks, footnotes, endnotes, and a table of contents.
- **Review and protection:** comments, tracked changes, read-only mode, form fields, and editing regions.
- **Events:** document open, content, zoom, page, command, key, printing, comment, and revision events.

## Documentation and Navigation Guide


### Getting Started
**Read:** [references/getting-started.md](references/getting-started.md)

When to read: installing the package, registering the handler, adding the control for the first time, or opening a first document.

- Prerequisites for Visual Studio, Visual Studio Code, and Rider
- NuGet package `Syncfusion.Maui.DocumentEditor`
- Handler registration with `ConfigureSyncfusionCore`
- Adding the control in XAML and C#
- Opening a document in the `EditorReady` event

### Open, Save, and Print
**Read:** [references/open-save-print.md](references/open-save-print.md)

When to read: creating a new document, opening or saving files, checking unsaved changes, read-only mode, or printing.

- `DocumentFormat` values and their meaning
- `NewDocumentAsync`, `OpenDocumentAsync`, `SaveDocumentAsync`, `SaveAsDocumentAsync`, and `PrintAsync`
- `DocumentName`, `IsDirty`, and `IsReadOnly`
- `DocumentOpening`, `DocumentOpened`, and `DocumentOpenFailed` events

### Layout and Pages
**Read:** [references/layout-and-pages.md](references/layout-and-pages.md)

When to read: changing the layout type, zoom, page numbers, scrolling, page gaps, rulers, the navigation pane, page setup, breaks, or screen reader support.

- `LayoutType` values `Pages` and `Continuous`
- `ZoomFactor` and `FitPage`
- `PageCount`, `CurrentPage`, and `ScrollToPageAsync`
- `PageGap`, `SetScrollPositionAsync`, `ShowRuler`, `ShowBookmarks`, and `ShowNavigationPane`
- `DefaultSectionFormat`, `InsertPageBreakAsync`, and `InsertSectionBreakAsync`
- `EnableScreenReader`

### Insert Content
**Read:** [references/insert-content.md](references/insert-content.md)

When to read: inserting text, fields, page numbers, a table of contents, footnotes, endnotes, text boxes, or opening an editor dialog.

- `InsertTextAsync` and `InsertFieldAsync`
- `InsertPageNumberAsync`
- `InsertTableOfContentsAsync`, `TableOfContentsOptions`, and `UpdateTableOfContentsAsync`
- `InsertFootnoteAsync`, `InsertEndnoteAsync`, and `InsertTextBoxAsync`
- `ShowDialogAsync` with `DocumentDialogType`

### Images and Hyperlinks
**Read:** [references/images-and-hyperlinks.md](references/images-and-hyperlinks.md)

When to read: inserting pictures, setting size, alt text, or wrapping, enabling resize handles, or working with links.

- `InsertImageAsync` and `ImageInsertOptions`
- `EnableImageResizer` and reading the selected image
- `InsertHyperlinkAsync`, `RemoveHyperlinkAsync`, and `HyperlinkClicked`

### Tables
**Read:** [references/tables.md](references/tables.md)

When to read: inserting a table, changing rows or columns, deleting table parts, merging cells, auto-fitting, or aligning cell content.

- `InsertTableAsync` and `SelectTableRegionAsync`
- `InsertTableRowOrColumnAsync` and `DeleteTablePartAsync`
- `CanMergeTableCellsAsync` and `MergeTableCellsAsync`
- `AutoFitTableAsync` and `SetTableCellVerticalAlignmentAsync`

### Lists
**Read:** [references/lists.md](references/lists.md)

When to read: applying bullets or numbering, choosing a numbering pattern, changing indent, or continuing or restarting numbering.

- `ApplyBulletAsync` and `ApplyNumberingAsync`
- `ListLevelPattern` values
- `IncreaseIndentAsync`, `DecreaseIndentAsync`, and `ClearListAsync`
- `ContinueNumberingAsync` and `RestartNumberingAsync`

### Styles and Formatting
**Read:** [references/styles-and-formatting.md](references/styles-and-formatting.md)

When to read: listing styles, reading the style at the cursor, or applying or clearing direct formatting.

- `GetStylesAsync` and `GetStyleNamesAsync` with `StyleType`
- `GetSelectionContextAsync` for the current style name
- `ApplyCharacterFormatAsync`, `ApplyParagraphFormatAsync`, and `ClearFormattingAsync`

### Selection and Bookmarks
**Read:** [references/selection-and-bookmarks.md](references/selection-and-bookmarks.md)

When to read: selecting content, reading selected text, working with bookmarks, deleting the selection, or reading the selection format or context.

- `SelectAllAsync`, `GetSelectedTextAsync`, and `DeleteSelectionAsync`
- `InsertBookmarkAsync`, `SelectBookmarkAsync`, `GetBookmarksAsync`, and `DeleteBookmarkAsync`
- `GetSelectionFormatAsync` and `GetSelectionContextAsync`

### Clipboard and Undo or Redo
**Read:** [references/clipboard-and-undo-redo.md](references/clipboard-and-undo-redo.md)

When to read: cut, copy, or paste from code, controlling paste formatting, undo and redo buttons, or grouping many edits.

- `CutAsync`, `CopyAsync`, and `PasteAsync` with `PasteOption`
- `EnableLocalPaste`
- `Undo`, `Redo`, `CanUndo`, and `CanRedo`
- `BeginBatchEditAsync` and `EndBatchEditAsync`

### Find and Replace
**Read:** [references/find-and-replace.md](references/find-and-replace.md)

When to read: searching for text, moving between matches, replacing text, setting search options, or changing the highlight color.

- `FindAsync`, `FindNextAsync`, and `FindPreviousAsync`
- `FindOptions` with `MatchCase` and `WholeWord`
- `ReplaceAsync` and `ReplaceAllAsync`
- `SearchHighlightColor` and `ShowOptionsPaneAsync`

### Comments
**Read:** [references/comments.md](references/comments.md)

When to read: adding, showing, replying to, resolving, deleting, or navigating comments, or handling comment events.

- `CurrentUser`, `InsertCommentAsync`, and `ShowComments`
- `GetCommentsAsync` and `CommentInfo`
- `ReplyToCommentAsync`, `ResolveCommentAsync`, `DeleteCommentAsync`, `DeleteAllCommentsAsync`, and `NavigateCommentAsync`
- `CommentChanging` and `CommentChanged` events

### Track Changes and Protection
**Read:** [references/track-changes-and-protection.md](references/track-changes-and-protection.md)

When to read: turning on tracked changes, accepting or rejecting revisions, filling form fields, restricting editing, or managing editing regions.

- `EnableTrackChanges`, `ShowRevisions`, and `GetRevisionsAsync`
- `AcceptChangeAsync` and `RejectChangeAsync`
- `GetFormFieldsAsync` and the form field types
- `ShowRestrictEditingPaneAsync`
- `InsertEditingRegionAsync`, `RemoveEditingRegionAsync`, `NavigateToNextEditingRegionAsync`, `ToggleEditingRegionHighlightAsync`, and `IsSelectionInEditingRegionAsync`

### Events
**Read:** [references/events.md](references/events.md)

When to read: reacting to content, document, zoom, or page changes, blocking a ribbon command, reading key presses, cancelling printing, or handling `BeforeAcceptRejectChanges`.

- `ContentChanged` and `DocumentChanged`
- `ZoomChanged` and `PageChanged`
- `CommandExecuting` and `KeyDown`
- `Printing` and `BeforeAcceptRejectChanges`
