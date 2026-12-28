---
title: Identifier naming
applicability:
- When the work writes or changes code that will be kept
- When a name for something in code that will be kept is proposed or judged apart from writing that code
x-claim-provenance:
- claim: The length of a name should be proportional to the size of its scope and inversely proportional to the number of times it is used within that scope; types and type-like words, and words clear from the surrounding context, are omitted from most variable names; letters are not dropped to save typing; a constant's name explains what the value denotes rather than deriving from the value.
  source: https://google.github.io/styleguide/go/decisions
  scope: Go Style Decisions, Naming; normative but not canonical for Go at Google.
- claim: Identifier names should be easily readable, readability is favored over brevity, Hungarian notation is not used, and abbreviations or contractions are not used as part of identifier names.
  source: https://learn.microsoft.com/en-us/dotnet/standard/design-guidelines/general-naming-conventions
  scope: .NET Framework Design Guidelines, 2nd edition (2008), page updated 2023-10-03.
- claim: A name should make clear what the purpose of the entity is, so meaningless words such as Manager, Wrapper, or Util are avoided.
  source: https://kotlinlang.org/docs/coding-conventions.html
  scope: Kotlin coding conventions, Choose good names; page dated 30 November 2026.
- claim: Names visible to the user as public parts of an API should follow conventions that reflect usage rather than implementation.
  source: https://peps.python.org/pep-0008/
  scope: PEP 8, Naming Conventions, Overriding Principle.
---

A name is the part of a declaration its readers meet everywhere else: at each use, in a search result, in a stack trace, in a review. It is read far more often than the declaration and usually without it, so it has to carry what the reader needs at the point of use. A name that says too little sends every reader to the definition, and one that says something untrue is believed.

Name what the thing is or does for its users, in the project's own vocabulary. Take the word the project, its domain, and its documentation already use for the concept, and keep one word for one concept: a second word reads as a second thing, and one word for two things hides their difference. Where the project has no word, take the domain's before coining one. Name a function for what it does or returns for its caller, a value for what it denotes rather than how it is computed or stored, a constant for what its value means rather than the value, and a boolean for the condition that holds when it is true. A name visible outside its unit reflects how it is used, not how it is implemented, so the implementation can change without making the name untrue.

Give a name the precision its scope needs. The wider the scope and the farther a use sits from the declaration, the more the name must say alone; a name used within a few lines can be short because its meaning is in view. Leave out what the context already states: the enclosing type, module, or package, and the type itself, which the declaration and the tooling give, unless two forms of one value share a scope and must be told apart. Write words whole. An abbreviation is acceptable where the project or the domain already uses it, and dropping letters to save typing is not.

A word that would fit almost anything, such as manager, wrapper, or util, says that something exists without saying what it is. When no more exact name comes, the difficulty is often in the thing named, which does more than one job or has no clear owner: that is a question about its design, not about its name.

Say in the name what distinguishes things that differ. Names that differ only by a number, a suffix such as new, or spelling make the reader learn the difference elsewhere. A unit, a scale, or a bound that a wrong guess would get wrong, such as seconds against milliseconds or an inclusive against an exclusive end, belongs in the name wherever the type does not carry it.

The form of a name, such as its casing, prefixes, and word order, follows the project's convention under [[guide:code-style]]. Whether an existing name is worth changing follows the rename safeguard in [[guide:structural-transformations]]: a better name alone does not justify renaming something consumers already use.
