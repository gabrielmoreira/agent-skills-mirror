# Events and Methods

## Table of Contents
- [Overview](#overview)
- [AssistAppointmentResponseCompleted Event](#assistappointmentresponsecompleted-event)
- [Event Arguments](#event-arguments)
- [Rescheduling Multiple Appointments](#rescheduling-multiple-appointments)
- [Manual vs Automatic Handling](#manual-vs-automatic-handling)
- [Methods](#methods)
- [Common Scenarios](#common-scenarios)
- [Best Practices](#best-practices)

---

## Overview

The SfSmartScheduler provides events and methods for programmatic control over the assist view and appointment handling. Use them to:
- Intercept AI-generated appointments before they're added
- Implement custom validation logic
- Control assist view visibility programmatically
- Reset assist view state
- Handle appointment actions manually

**Key event:**
- `AssistAppointmentResponseCompleted` - Fires when AI creates/modifies/deletes appointments

**Key methods:**
- `ResetAssistView()` - Reset assist view to initial state
- `CloseAssistView()` - Close assist view
- `OpenAssistView()` - Open assist view

---

## AssistAppointmentResponseCompleted Event

### Event Overview

The `AssistAppointmentResponseCompleted` event fires whenever the AI completes processing a user's natural language request that results in an appointment action (add, edit, or delete).

**When it fires:**
- After the AI interprets the request and writes its confirmation text
- Before the change is applied to the scheduler (skipped when you set `Handled = true`)

| Request | Times raised | `Action` | `Appointments` contains |
|---------|--------------|----------|--------------------------|
| Add | Once | `Add` | The new appointment |
| Delete | Once **per removed appointment** | `Delete` | One removed appointment |
| Edit one appointment | Once | `Edit` | The edited appointment |
| Move several appointments ("move all Monday meetings to Tuesday") | Once | `Edit` | Every appointment that will move (may be empty) |

Items are your own business objects when `AppointmentsSource` holds them through `AppointmentMapping`; otherwise they are `SchedulerAppointment`.

**Use cases:**
- Custom validation before adding appointments
- Logging appointment changes
- Triggering external integrations
- Implementing approval workflows
- Custom business logic

### Subscribing to the Event

**XAML:**
```xaml
<smartScheduler:SfSmartScheduler x:Name="smartScheduler" 
                                 AssistAppointmentResponseCompleted="OnAssistAppointmentResponseCompleted"/>
```

**C#:**
```csharp
smartScheduler.AssistAppointmentResponseCompleted += OnAssistAppointmentResponseCompleted;
```

### Event Handler Signature

```csharp
using Syncfusion.Maui.Scheduler;
using Syncfusion.Maui.SmartScheduler;

private void OnAssistAppointmentResponseCompleted(
    object sender, 
    AssistAppointmentResponseCompletedEventArgs e)
{
    // All affected appointments (SchedulerAppointment or your mapped business objects)
    ReadOnlyCollection<object> appointments = e.Appointments;
    AppointmentAction action = e.Action;
    string response = e.AssistantResponse;
    
    // Set e.Handled = true to prevent automatic handling
    e.Handled = false; // Default: let scheduler handle automatically
}
```

---

## Event Arguments

`AssistAppointmentResponseCompletedEventArgs` (namespace `Syncfusion.Maui.SmartScheduler`, derives from `EventArgs`) describes the AI-generated appointment action.

| Property | Type | Access | Description |
|----------|------|--------|-------------|
| `Appointments` | `ReadOnlyCollection<object>` | get | All appointments affected by the request, including custom-mapped business objects |
| `Action` | `AppointmentAction` | get | Action performed: `Add`, `Edit`, or `Delete` |
| `AssistantResponse` | `string` | get; set | The AI's text response. Set it to change the message shown to the user (ignored when moving several appointments) |
| `Handled` | `bool` | get; set | Set `true` to stop the scheduler applying the action automatically |
| `Appointment` | `SchedulerAppointment` | get | **Obsolete.** Use `Appointments` instead |

> `Appointment` is marked `[Obsolete("This property is deprecated. Use Appointments instead.")]`. It holds only one appointment and does not carry custom-mapped objects. Do not use it in new code.

### Appointments

**Type:** `ReadOnlyCollection<object>`  
**Description:** Every appointment the request created, changed, or removed. Items are `SchedulerAppointment` instances, or your own business objects when the scheduler uses `AppointmentMapping`. Filter by type with `OfType<T>()`.

```csharp
using System.Linq;

private void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    foreach (var appointment in e.Appointments.OfType<SchedulerAppointment>())
    {
        string subject = appointment.Subject;
        DateTime startTime = appointment.StartTime;
        DateTime endTime = appointment.EndTime;
        string notes = appointment.Notes;
        // ... access other appointment properties
    }
}
```

**Custom-mapped business objects:** When `AppointmentMapping` maps your own class (for example `Meeting`), the collection contains those objects instead of `SchedulerAppointment`:

```csharp
private void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    foreach (var meeting in e.Appointments.OfType<Meeting>())
    {
        Console.WriteLine($"{e.Action}: {meeting.EventName} at {meeting.From}");
    }
}
```

### AssistantResponse

**Type:** `string` (get; set)  
**Description:** The AI's text response describing what it did. Assign a new value to replace the message. When several appointments move in one request, the value is empty and the control writes its own confirmation after the event, so changes are not shown.

```csharp
private void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    string aiResponse = e.AssistantResponse;
    // Example: "I've scheduled 'Team Meeting' for tomorrow at 2 PM"
    Console.WriteLine($"AI Response: {aiResponse}");

    // Replace the message shown to the user
    e.AssistantResponse = $"{e.Appointments.Count} appointment(s) processed.";
}
```

### Action

**Type:** `AppointmentAction` (enum)  
**Values:** `Add`, `Edit`, `Delete`

```csharp
private void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    switch (e.Action)
    {
        case AppointmentAction.Add:
            Console.WriteLine($"{e.Appointments.Count} appointment(s) added");
            break;
            
        case AppointmentAction.Edit:
            Console.WriteLine($"{e.Appointments.Count} appointment(s) updated");
            break;
            
        case AppointmentAction.Delete:
            Console.WriteLine($"{e.Appointments.Count} appointment(s) deleted");
            break;
    }
}
```

### Handled

**Type:** `bool` (get; set)  
**Description:** Controls whether the scheduler automatically applies the action

```csharp
private void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    // Set to true to handle the appointments manually
    e.Handled = true;
    
    // Now you must add/update/delete the appointments yourself
    if (e.Action == AppointmentAction.Add)
    {
        foreach (var appointment in e.Appointments.OfType<SchedulerAppointment>())
        {
            // Validate, then add to your AppointmentsSource
        }
    }
}
```

---

## Rescheduling Multiple Appointments

There is no public method for bulk rescheduling. Ask in natural language and the control applies the result:

- A request such as "move all my Monday meetings to Tuesday" matches every appointment in the source range (and resource, if named) and shifts each by the same day offset, keeping its duration.
- An appointment whose new slot overlaps another appointment on the same resource is skipped silently.
- If no target date is given, the assistant asks for one and the event does not fire.
- The event fires once with `Action = AppointmentAction.Edit`. `Appointments` holds the items that will move, with their **original** times (the move is applied after the event).
- `AssistantResponse` is empty here, and setting it has no effect.
- Set `Handled = true` to stop all of the moves.

```csharp
smartScheduler.AssistAppointmentResponseCompleted += (s, e) =>
{
    if (e.Action == AppointmentAction.Edit && e.Appointments.Count > 1)
    {
        // Times are still the pre-move values at this point
        foreach (var appointment in e.Appointments.OfType<SchedulerAppointment>())
        {
            Console.WriteLine($"Moving '{appointment.Subject}' from {appointment.StartTime:g}");
        }
    }
};
```

## Manual vs Automatic Handling

### Automatic Handling (Default)

By default, `e.Handled = false`, so the scheduler automatically applies the AI's action:

```csharp
private void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    // Log the action but let scheduler handle it automatically
    var subjects = e.Appointments.OfType<SchedulerAppointment>().Select(a => a.Subject);
    Console.WriteLine($"AI Action: {e.Action}, Subjects: {string.Join(", ", subjects)}");
    
    // e.Handled = false (default) - scheduler applies changes automatically
}
```

**Use automatic handling when:**
- You trust the AI's decisions
- No validation is needed
- You only want to log or observe actions

### Manual Handling

Set `e.Handled = true` to take control:

```csharp
private void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    e.Handled = true; // Prevent automatic handling
    
    if (e.Action == AppointmentAction.Add)
    {
        foreach (var appointment in e.Appointments.OfType<SchedulerAppointment>())
        {
            if (IsAppointmentValid(appointment))
            {
                AddAppointmentToScheduler(appointment);
            }
            else
            {
                DisplayAlert("Error", $"'{appointment.Subject}' failed validation", "OK");
            }
        }
    }
}
```

**Use manual handling when:**
- Custom validation is required
- Approval workflows are needed
- Integration with external systems is necessary
- Business rules must be enforced

---

## Methods

### ResetAssistView()

Resets the assist view to its initial state, clearing conversation history and input.

**Signature:**
```csharp
public void ResetAssistView()
```

**XAML:**
```xaml
<Grid>
    <Grid.RowDefinitions>
        <RowDefinition/>
        <RowDefinition Height="50"/>
    </Grid.RowDefinitions>
    
    <smartScheduler:SfSmartScheduler x:Name="smartScheduler"/>
    
    <Button Grid.Row="1" 
            Text="Reset Assistant" 
            Clicked="ResetButton_Clicked"/>
</Grid>
```

**C#:**
```csharp
private void ResetButton_Clicked(object sender, EventArgs e)
{
    smartScheduler.ResetAssistView();
}
```

**Use cases:**
- Clear conversation history
- Start fresh after errors
- Reset after completing a workflow
- Provide "New Conversation" functionality

### CloseAssistView()

Closes the assist view programmatically.

**Signature:**
```csharp
public void CloseAssistView()
```

**XAML:**
```xaml
<Grid>
    <smartScheduler:SfSmartScheduler x:Name="smartScheduler"/>
    
    <Button Text="Close Assistant" 
            Clicked="CloseButton_Clicked"
            HorizontalOptions="End"
            VerticalOptions="Start"
            Margin="10"/>
</Grid>
```

**C#:**
```csharp
private void CloseButton_Clicked(object sender, EventArgs e)
{
    smartScheduler.CloseAssistView();
}
```

**Use cases:**
- Close after successful appointment creation
- Dismiss after user completes task
- Close programmatically after timeout
- Implement custom close logic

### OpenAssistView()

Opens the assist view programmatically.

**Signature:**
```csharp
public void OpenAssistView()
```

**Example:**
```csharp
private void QuickScheduleButton_Clicked(object sender, EventArgs e)
{
    smartScheduler.OpenAssistView();
}
```

**Use cases:**
- Provide alternative entry points to assist view
- Open from menu or toolbar
- Auto-open on specific conditions
- Guided workflows that start with AI assistant

---

## Common Scenarios

### Scenario 1: Custom Validation

Validate appointments before adding them:

```csharp
private void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    if (e.Action != AppointmentAction.Add)
        return;

    e.Handled = true; // Take control

    foreach (var appointment in e.Appointments.OfType<SchedulerAppointment>())
    {
        // Validation 1: Check if subject contains required keyword
        if (!appointment.Subject.Contains("Important") && IsHighPriorityTime(appointment.StartTime))
        {
            DisplayAlert("Validation Error", 
                "High-priority time slots require 'Important' keyword in subject", 
                "OK");
            continue;
        }
        
        // Validation 2: Check duration
        var duration = appointment.EndTime - appointment.StartTime;
        if (duration.TotalHours > 4)
        {
            DisplayAlert("Validation Error", 
                "Meetings cannot exceed 4 hours. Please split into multiple sessions.", 
                "OK");
            continue;
        }
        
        // Validation 3: Check resource availability (custom logic)
        if (!IsResourceAvailable(appointment))
        {
            DisplayAlert("Resource Unavailable", 
                "The requested resource is not available. Please choose a different time.", 
                "OK");
            continue;
        }
        
        // All validations passed - manually add
        AddAppointmentToScheduler(appointment);
    }
}

private bool IsHighPriorityTime(DateTime time)
{
    // Example: 9am-11am are high-priority slots
    return time.Hour >= 9 && time.Hour < 11;
}

private bool IsResourceAvailable(SchedulerAppointment appointment)
{
    // Custom resource checking logic
    return true; // Simplified
}

private void AddAppointmentToScheduler(SchedulerAppointment appointment)
{
    // Add to the collection bound to AppointmentsSource
}
```

### Scenario 2: Approval Workflow

Require manager approval for certain appointments:

```csharp
private void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    if (e.Action != AppointmentAction.Add)
        return;

    var needApproval = e.Appointments.OfType<SchedulerAppointment>()
                                     .Where(RequiresApproval)
                                     .ToList();
    if (needApproval.Count == 0)
        return; // Let scheduler handle automatically

    e.Handled = true; // Prevent automatic addition

    foreach (var appointment in e.Appointments.OfType<SchedulerAppointment>())
    {
        if (needApproval.Contains(appointment))
        {
            AddToPendingApprovals(appointment);
            SendApprovalRequest(appointment);
        }
        else
        {
            AddAppointmentToScheduler(appointment);
        }
    }

    e.AssistantResponse = $"{needApproval.Count} appointment(s) sent for manager approval.";
}

private bool RequiresApproval(SchedulerAppointment appointment)
{
    // Example: Meetings with external clients or over 2 hours need approval
    return appointment.Subject.Contains("Client") || 
           (appointment.EndTime - appointment.StartTime).TotalHours > 2;
}

private void AddToPendingApprovals(SchedulerAppointment appointment)
{
    // Store in database or collection for approval queue
}

private void SendApprovalRequest(SchedulerAppointment appointment)
{
    // Send email, push notification, or other alert to manager
}
```

### Scenario 3: Logging and Analytics

Log all AI-generated appointments for analytics:

```csharp
private void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    foreach (var appointment in e.Appointments.OfType<SchedulerAppointment>())
    {
        var logEntry = new
        {
            Timestamp = DateTime.Now,
            Action = e.Action.ToString(),
            appointment.Subject,
            appointment.StartTime,
            AIResponse = e.AssistantResponse
        };

        // Send to your analytics service
        AnalyticsService.Track("AppointmentAction", logEntry);
    }

    // Let scheduler handle automatically (e.Handled = false by default)
}
```

### Scenario 4: Integration with External Systems

Sync appointments with external calendar or CRM:

```csharp
private async void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    if (e.Action != AppointmentAction.Add)
        return;

    e.Handled = true; // Handle manually to ensure sync completes
    var appointments = e.Appointments.OfType<SchedulerAppointment>().ToList();

    try
    {
        foreach (var appointment in appointments)
        {
            AddAppointmentToScheduler(appointment);
            await SyncToExternalCalendar(appointment);
            await SyncToCRM(appointment);
        }

        await DisplayAlert("Success", 
            $"{appointments.Count} appointment(s) scheduled and synced", 
            "OK");
    }
    catch (Exception ex)
    {
        await DisplayAlert("Sync Error", 
            $"Appointments created but sync failed: {ex.Message}", 
            "OK");
        LogError(ex);
    }
}

private async Task SyncToExternalCalendar(SchedulerAppointment appointment)
{
    // Call your calendar API
    await Task.Delay(100); // Simulated API call
}

private async Task SyncToCRM(SchedulerAppointment appointment)
{
    // Call your CRM API
    await Task.Delay(100); // Simulated API call
}
```

### Scenario 5: Conditional Auto-Close

Close assist view automatically after successful appointment creation:

```csharp
private void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    if (e.Action == AppointmentAction.Add && e.Appointments.Count > 0)
    {
        // Auto-close assist view after short delay
        Dispatcher.StartTimer(TimeSpan.FromSeconds(1.5), () =>
        {
            smartScheduler.CloseAssistView();
            return false; // Stop timer
        });
    }
}
```

### Scenario 6: Reset After Error

Reset assist view if the AI returned no usable appointment:

```csharp
private void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    bool hasValid = e.Appointments.OfType<SchedulerAppointment>()
                                  .Any(a => !string.IsNullOrEmpty(a.Subject));
    if (!hasValid)
    {
        DisplayAlert("Error", 
            "Could not understand your request. Please try rephrasing.", 
            "OK");
        
        smartScheduler.ResetAssistView();
    }
}
```

---

## Best Practices

### 1. Use `Appointments`, Not `Appointment`

`Appointment` is obsolete and carries only one `SchedulerAppointment`. Always read `Appointments`, which holds every affected item:

```csharp
// Avoid (obsolete, compiler warning CS0618)
// var subject = e.Appointment?.Subject;

// Use
foreach (var appointment in e.Appointments.OfType<SchedulerAppointment>())
{
    var subject = appointment.Subject;
}
```

### 2. Handle an Empty Collection

`Appointments` is empty when a multi-appointment move skipped every item because of conflicts. Check `Count` before relying on it:

```csharp
if (e.Appointments.Count == 0)
{
    Console.WriteLine("AI returned no appointments");
    return;
}
```

### 3. Provide User Feedback

Inform users about the outcome through `AssistantResponse`:

```csharp
private void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    var subjects = string.Join(", ", e.Appointments.OfType<SchedulerAppointment>().Select(a => a.Subject));

    e.AssistantResponse = e.Action switch
    {
        AppointmentAction.Add => $"Scheduled: {subjects}",
        AppointmentAction.Edit => $"Modified: {subjects}",
        AppointmentAction.Delete => $"Removed: {subjects}",
        _ => e.AssistantResponse
    };
}
```

### 4. Handle Exceptions

Wrap custom logic in try-catch:

```csharp
private void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    try
    {
        if (e.Action == AppointmentAction.Add)
        {
            e.Handled = true;
            foreach (var appointment in e.Appointments.OfType<SchedulerAppointment>())
            {
                ValidateAndAddAppointment(appointment);
            }
        }
    }
    catch (Exception ex)
    {
        DisplayAlert("Error", $"Failed to process appointments: {ex.Message}", "OK");
        LogError(ex);
    }
}
```

### 5. Keep Event Handlers Lightweight

Do quick checks in the handler and move heavy work to the background:

```csharp
private async void OnAssistAppointmentResponseCompleted(object sender, AssistAppointmentResponseCompletedEventArgs e)
{
    var appointments = e.Appointments.OfType<SchedulerAppointment>().ToList();

    if (!appointments.All(QuickValidate))
    {
        e.Handled = true;
        return;
    }
    
    await Task.Run(() => SyncToExternalSystems(appointments));
}
```

---

## Troubleshooting

**Issue:** Event not firing  
**Solution:** Subscribe the handler before using the assist view

**Issue:** `e.Appointments` is empty  
**Solution:** A multi-appointment move found a conflict for every item. Free the target slots or move fewer appointments

**Issue:** Delete handler runs several times for one request  
**Solution:** Expected: the event is raised once per removed appointment

**Issue:** Event never fires and an alert appears when sending a prompt  
**Solution:** Register an `IChatInferenceService` in the MAUI service container; the control resolves it with `GetService<IChatInferenceService>()`

**Issue:** `OfType<SchedulerAppointment>()` returns nothing  
**Solution:** The scheduler uses `AppointmentMapping`; filter by your business type instead (for example `OfType<Meeting>()`)

**Issue:** Warning CS0618 on `e.Appointment`  
**Solution:** Replace it with `e.Appointments`

**Issue:** Changes not appearing in scheduler  
**Solution:** If `e.Handled = true`, you must add/update/delete the appointments yourself

**Issue:** Methods (Reset/Close/Open) not working  
**Solution:** Call methods on the correct `SfSmartScheduler` instance

---

## Next Steps

- **Style your scheduler:** [styling.md](styling.md)
- **Customize assist view:** [assist-view-customization.md](assist-view-customization.md)
