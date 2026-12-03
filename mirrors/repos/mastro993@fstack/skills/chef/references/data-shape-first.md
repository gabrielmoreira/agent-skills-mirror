# Data shape first

Get the data shape right before writing logic, and put the domain in that shape instead of in conditionals. The right structure makes the logic obvious, makes invalid states unrepresentable, and deletes branches.

- Define the core types and the stored shape first. Trace every place the data is read and written, and pick the structure that fits the main paths: a map for lookups by key, an ordered list for scans, an index or queue where the access pattern calls for one, one normalized record instead of copies kept in sync.
- Model the domain: one status field (a union, enum, or state machine) instead of booleans or phase checks that must agree; a typed model instead of loose parameters that travel together; a map, registry, or discriminated union instead of a branch chain spread across files; one reducer or transition function instead of state changed from several places.
- DRY the structure, not every line: each shape has one definition, while two similar lines of logic can stay.
- Scaffold first. After removing dead code, lay what every later step builds on (shared types, the schema, test fakes, the check you will rerun), then the feature.
- Keep plain code plain when its shape is clear, local, and unlikely to grow. An abstraction earns its place by deleting branches or invalid states.

**Test:** the logic that uses the new shape has fewer branches than before. The change adds no branch to an existing if/else chain and no boolean that must stay in sync with another.
