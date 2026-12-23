# Comments in the .NET MAUI Document Editor

This reference covers setting the comment author, adding, showing, reading, replying to, resolving, deleting, and navigating comments, and the comment events.

## Table of Contents

- [Set the comment author](#set-the-comment-author)
- [Add a comment](#add-a-comment)
- [Show comments](#show-comments)
- [Get comments](#get-comments)
- [Reply to a comment](#reply-to-a-comment)
- [Resolve or reopen a comment](#resolve-or-reopen-a-comment)
- [Delete comments](#delete-comments)
- [Delete all comments](#delete-all-comments)
- [Navigate between comments](#navigate-between-comments)
- [Comment events](#comment-events)
- [Troubleshooting](#troubleshooting)

## Set the comment author

The `CurrentUser` property sets the author name for new comments and tracked changes. The default value is an empty string.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         CurrentUser="John" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor
{
    CurrentUser = "John"
};
```

## Add a comment

Call `InsertCommentAsync` with the text to add a comment to the current selection. The author is the `CurrentUser` value.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Add Comment" Grid.Row="1" Clicked="OnAddCommentClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnAddCommentClicked(object? sender, EventArgs e)
{
    await documentEditor.InsertCommentAsync("Please review this paragraph.");
}
```

## Show comments

The `ShowComments` property shows or hides the comments in the review pane. The default value is `false`. Insert at least one comment before you set `ShowComments` to `true`.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         ShowComments="True" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor
{
    ShowComments = true
};
```

## Get comments

Call `GetCommentsAsync` to get the comments in the document, with their replies. Each `CommentInfo` provides:

- `Id`: the identifier of the comment.
- `Author`: the author of the comment.
- `Text`: the text of the comment.
- `Date`: the date of the comment, as a nullable `DateTimeOffset`.
- `IsResolved`: `true` when the comment is resolved.
- `Replies`: the replies to the comment, as a list of `CommentInfo`.

```csharp
using Syncfusion.Maui.DocumentEditor;

IReadOnlyList<CommentInfo> comments = await documentEditor.GetCommentsAsync();
foreach (CommentInfo comment in comments)
{
    System.Diagnostics.Debug.WriteLine($"{comment.Author}: {comment.Text} ({comment.Replies.Count} replies)");
}
```

## Reply to a comment

Call `ReplyToCommentAsync` with the `Id` of a comment, which you get from `GetCommentsAsync`, and the reply text.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Reply To Comment" Grid.Row="1" Clicked="OnReplyToCommentClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnReplyToCommentClicked(object? sender, EventArgs e)
{
    IReadOnlyList<CommentInfo> comments = await documentEditor.GetCommentsAsync();
    if (comments.Count > 0)
    {
        await documentEditor.ReplyToCommentAsync(comments[0].Id, "Done.");
    }
}
```

## Resolve or reopen a comment

Call `ResolveCommentAsync` with the comment `Id` to resolve it. Pass `false` for the second argument to reopen it. The `resolve` parameter defaults to `true`.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Resolve Comment" Grid.Row="1" Clicked="OnResolveCommentClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnResolveCommentClicked(object? sender, EventArgs e)
{
    string commentId = (await documentEditor.GetCommentsAsync())[0].Id;

    await documentEditor.ResolveCommentAsync(commentId);
}
```

To reopen the same comment, call `ResolveCommentAsync(commentId, false)`.

## Delete comments

Call `DeleteCommentAsync` with a comment `Id` to delete that comment.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Delete Comment" Grid.Row="1" Clicked="OnDeleteCommentClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnDeleteCommentClicked(object? sender, EventArgs e)
{
    string commentId = (await documentEditor.GetCommentsAsync())[0].Id;
    await documentEditor.DeleteCommentAsync(commentId);
}
```

## Delete all comments

Call `DeleteAllCommentsAsync` to delete every comment in the document.

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnDeleteAllCommentsClicked(object? sender, EventArgs e)
{
    await documentEditor.DeleteAllCommentsAsync();
}
```

## Navigate between comments

Call `NavigateCommentAsync` to move the selection to the next comment. Pass `false` to move to the previous comment. The default is `true`, which moves to the next comment.

```csharp
using Syncfusion.Maui.DocumentEditor;

await documentEditor.NavigateCommentAsync();
await documentEditor.NavigateCommentAsync(false);
```

## Comment events

### CommentChanging

The `CommentChanging` event fires before a comment changes. `CommentChangingEventArgs` provides:

- `Action`: the action about to run, as a `CommentActionType` value.
- `CommentId`: the identifier of the comment. It is `null` for a new comment.
- `Text`: the text of the comment or reply. It is `null` for actions without text.
- `Author`: the author of the comment.
- `Cancel`: set to `true` to leave the comment unchanged. In that case, `CommentChanged` does not fire.

The event fires for changes that start with API methods, such as `InsertCommentAsync`. For changes made in the editor's comment pane, only `CommentChanged` fires.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         CommentChanging="OnCommentChanging" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

documentEditor.CommentChanging += OnCommentChanging;

private void OnCommentChanging(object? sender, CommentChangingEventArgs e)
{
    // Prevent comments from being deleted.
    e.Cancel = e.Action == CommentActionType.Delete;
}
```

### CommentChanged

The `CommentChanged` event fires after a comment is posted, edited, replied to, resolved, reopened, or deleted. `CommentChangedEventArgs` provides `Action`, `CommentId`, `Text`, and `Author`. The last three can be `null` when the editor does not report them.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         CommentChanged="OnCommentChanged" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

documentEditor.CommentChanged += OnCommentChanged;

private void OnCommentChanged(object? sender, CommentChangedEventArgs e)
{
    System.Diagnostics.Debug.WriteLine($"{e.Action} by {e.Author}");
}
```

The `CommentActionType` enum has these values: `Post`, `Edit`, `Reply`, `Resolve`, `Reopen`, `Delete`, `Begin`, and `End`.

## Troubleshooting

**Problem: `ShowComments` has no visible effect.**
Cause: the document has no comments yet. The docs say to insert at least one comment first.
Fix: call `InsertCommentAsync` before you set `ShowComments` to `true`.

**Problem: a comment cannot be deleted.**
Cause: a `CommentChanging` handler set `Cancel` to `true` for the delete action.
Fix: check the handler logic for `CommentActionType.Delete`.

**Problem: `ResolveCommentAsync`, `ReplyToCommentAsync`, or `DeleteCommentAsync` targets the wrong comment.**
Cause: the comment `Id` came from an earlier list, and the document has changed since.
Fix: call `GetCommentsAsync` again before each call, then use the `Id` from the new list.

**Problem: `CommentChanged` does not fire for an action.**
Cause: a `CommentChanging` handler set `Cancel` to `true`, so the change did not happen.
Fix: check the `CommentChanging` handler.

**Problem: `CommentId` or `Author` is `null` in an event handler.**
Cause: the editor does not report these values for every action. A new comment has no `CommentId`.
Fix: check for `null` before you use the value.
