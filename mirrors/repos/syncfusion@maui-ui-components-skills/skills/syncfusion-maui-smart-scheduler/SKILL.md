---
name: syncfusion-maui-smart-scheduler
description: Implements Syncfusion .NET MAUI AI-Powered Scheduler (SfSmartScheduler). Use when implementing natural language appointment scheduling, AI-powered scheduling, AI-powered control handling (date navigation, view switching), resource-aware booking, or conflict detection in MAUI apps. Covers AI scheduling, natural language CRUD operations, AI navigation, resource booking, and appointment summarization.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# .NET MAUI AI-Powered Scheduler (SfSmartScheduler)

Implement Syncfusion's AI-powered scheduler, which combines the Scheduler with AI intent understanding. Let users create, update, delete, and explore appointments in natural language, and **navigate the calendar and switch views through AI prompts**.

## When to Use This Skill

Use this skill to:
- Implement natural language appointment scheduling in MAUI apps
- Enable users to create/update/delete appointments with plain language
- Let users navigate the calendar and switch views via AI prompts (e.g. "go to next Monday", "switch to week view")
- Build resource-aware booking systems (rooms, equipment, people)
- Add AI-powered conflict detection to scheduling applications
- Implement smart appointment summarization features
- Create conversational scheduling interfaces
- Customize assist view appearance and behavior
- Handle AI-powered scheduling events and responses
- Style AI assistant components

**Choose SfSmartScheduler over the standard Scheduler when:**
- Users prefer conversational interfaces over forms
- The app needs context (current view, resources, availability)
- Conflict detection and resolution is critical
- Resource availability checking is required
- Quick appointment summarization is valuable
- Users should navigate the calendar and switch views in natural language

## Component Overview

Users interact with the calendar through prompts such as:
- "Schedule team meeting tomorrow at 2pm"
- "Book conference room A for Friday afternoon"
- "Find free time slots for project review this week"
- "Summarize my meetings for tomorrow"
- "Switch to week view" (AI-powered view switching)
- "Go to next Monday" (AI-powered date navigation)

`SfSmartScheduler` derives from `SfScheduler`, so set `AppointmentsSource`, `AppointmentMapping`, `ResourceView` and `AllowedViews` directly on it.

### Key Features

- **Natural-language CRUD:** Create, update, delete appointments in plain language, no forms required (recurring appointments are not created or edited)
- **AI-powered control handling:** Navigate the calendar (`DisplayDate`) and switch views through AI prompts, limited to `AllowedViews`
- **Resource-aware booking:** Book a configured `SchedulerResource` by name (case-insensitive); the assistant asks when the name is missing
- **Conflict detection:** Reject exact duplicate slots on Add, and overlapping slots when editing
- **Smart summarization:** Generate concise summaries of upcoming or selected appointments
- **Adaptive assist panel:** Configure height, width, and layout for phone, tablet, desktop
- **Customizable assist button:** Enable/disable or replace with custom templates
- **Event support:** Choose automatic AI-driven changes or manual handling via events

## Key Rules

- Target .NET 10 or .NET 11 and install `Syncfusion.Maui.SmartScheduler`.
- Register an `IChatInferenceService` in the MAUI service container. Without it the control shows an alert and does nothing.
- Treat `AssistViewSettings.Prompt` as text that pre-fills the input box, not as a system prompt.
- Use `List<string>` for `SuggestedPrompts`.
- Read affected appointments from `AssistAppointmentResponseCompletedEventArgs.Appointments` (`ReadOnlyCollection<object>`).
- Do not use `e.Appointment`: it is obsolete, holds one `SchedulerAppointment` only, and does not carry custom-mapped objects.
- Filter `Appointments` with `OfType<SchedulerAppointment>()`, or with your business type when `AppointmentMapping` is set.
- Set `e.Handled = true` only when you apply the changes yourself.

```csharp
smartScheduler.AssistAppointmentResponseCompleted += (s, e) =>
{
    foreach (var appointment in e.Appointments.OfType<SchedulerAppointment>())
    {
        Console.WriteLine($"{e.Action}: {appointment.Subject}");
    }
};
```

## Documentation and Navigation Guide

### Getting Started

📄 **Read:** [references/getting-started.md](references/getting-started.md)

**When to read:** First-time setup, project initialization, AI service configuration

**Steps covered:**
- Create a new MAUI project (Visual Studio, VS Code, Rider)
- Install the Syncfusion.Maui.SmartScheduler NuGet package (Syncfusion.Maui.SmartComponents is a dependency)
- Enable voice input (`EnableVoiceInput`)
- Register handlers (`ConfigureSyncfusionCore()`)
- Configure AI services (Azure OpenAI, OpenAI, Ollama)
- Initialize SfSmartScheduler (XAML and C#)
- Create a first appointment with natural language

### Natural Language Operations

📄 **Read:** [references/natural-language-operations.md](references/natural-language-operations.md)

**When to read:** Implementing conversational appointment management, supported language patterns, mapping business objects to appointments

**Steps covered:**
- Map custom business objects with `AppointmentMapping` and read them from `e.Appointments`
- Create, update, and delete appointments in natural language
- Use time, date, and subject phrases (dates are relative to today)
- Reference resources in natural language
- Combine several operations in one command
- Use supported phrases and patterns
- Navigate dates by prompt ("go to next Monday", "jump to December 1st")
- Switch views by prompt ("switch to week view", "show me month view")

### Resource-Aware Features

📄 **Read:** [references/resource-aware-features.md](references/resource-aware-features.md)

**When to read:** Implementing resource booking, conflict detection, availability checking, appointment summarization

**Steps covered:**
- Book resources (rooms, equipment, people) by configured resource name
- Check availability and conflicts by asking the assistant
- Understand the Add, edit, and multi-move conflict rules
- Summarize appointments
- Find free time (12:00 AM to 11:59 PM, up to 5 ranges)

### Assist View Customization

📄 **Read:** [references/assist-view-customization.md](references/assist-view-customization.md)

**When to read:** Customizing assist panel appearance, layout, button templates, prompts, voice input

**Steps covered:**
- Enable voice input (`SchedulerAssistViewSettings.EnableVoiceInput`)
- Enable or disable the assist button (`EnableAssistButton`)
- Replace the assist button (`AssistButtonTemplate`)
- Set the assist view height (`AssistViewHeight`) and width (`AssistViewWidth`)
- Set the header text (`AssistViewHeaderText`)
- Set the placeholder text (`Placeholder`)
- Pre-fill the input box (`Prompt`)
- Configure suggested prompts (`SuggestedPrompts`)
- Show or hide the banner (`ShowAssistViewBanner`)
- Adapt layouts for phone, tablet, and desktop

### Events and Methods

📄 **Read:** [references/events-and-methods.md](references/events-and-methods.md)

**When to read:** Custom event handling, programmatic assist view control, multi-appointment rescheduling

**Steps covered:**
- Handle `AssistAppointmentResponseCompleted`
- Use event arguments: `Appointments`, `Action`, `AssistantResponse`, `Handled` (`Appointment` is obsolete)
- Know when the event fires (Delete raises it once per appointment; a multi-move raises it once with every moved item)
- Reschedule several appointments in one request and read them from `e.Appointments`
- Choose manual or automatic appointment handling
- Call `ResetAssistView()`, `CloseAssistView()`, and `OpenAssistView()`
- Add custom validation and approval workflows
- Intercept AI-generated appointments

### Styling

📄 **Read:** [references/styling.md](references/styling.md)

**When to read:** Customizing assist view appearance, colors, fonts, branding

**Steps covered:**
- Set `AssistStyle` properties
- Customize the placeholder color
- Style the assist view header (text color, background, font)
- Customize fonts (size, family, attributes)
- Configure auto-scaling fonts
- Apply complete styling examples (XAML and C#)
- Integrate with themes
- Apply corporate branding
