# ArchiMate views and rendering

Select a viewpoint that answers a stakeholder's concern. Include the elements and relationships that answer that question. Use consistent names and types across diagrams, catalogs, and design records. Link each view to its scope, evidence, and governing decisions. Keep detailed sequence or implementation views in the notation best suited to that concern and link them to the architectural concepts they elaborate. [The Open Group's viewpoint guidance](https://archimate-community.pages.opengroup.org/workgroups/archimate-101/)

Use the ArchiMate version adopted by the project. For a new baseline, record the version supported by the project's model and validation tooling. Check element types, relationship types, source and target compatibility, and direction against that version. Use a version-matched model validator when available and record the scope of its checks. Label assumptions, proposed elements, and gaps in evidence. [The Open Group ArchiMate specification](https://publications.opengroup.org/c260)

## Rendering formats

- For PlantUML, keep a `.puml` source and use its bundled ArchiMate notation where compatible with the project's version. Use explicit version-correct types when a bundled macro uses a different vocabulary. Reuse the project's render command and regenerate outputs when the project tracks them. [PlantUML ArchiMate support](https://plantuml.com/archimate-diagram)
- For the Mermaid fallback, label the view **ArchiMate-aligned** and write element types and relationship names in the diagram. Preserve the conceptual direction and indicate any visual shorthand in a legend. [Mermaid flowchart syntax](https://mermaid.js.org/syntax/flowchart)
- Keep established editable sources and rendering conventions when refreshing existing views. Select the fallback when PlantUML is unsupported for the view or publication environment. A required PlantUML check remains outstanding after a renderer outage or source error until it passes or the project approves a change to validation.

## Example application structure view

This ArchiMate 3.2 example shows the composition relationship from the invoicing application to its payment component. The PlantUML and Mermaid snippets are alternative renderings of the same view.

```plantuml
@startuml
!include <archimate/Archimate>
left to right direction
title Invoicing application structure
Application_Component(invoicing, "Invoicing application")
Application_Component(payments, "Payment component")
Rel_Composition(invoicing, payments, "contains")
@enduml
```

```mermaid
---
title: Invoicing application structure (ArchiMate-aligned, 3.2)
---
flowchart LR
    invoicing["Invoicing application<br/>Application Component"] -->|"Composition (whole to part)"| payments["Payment component<br/>Application Component"]
```
