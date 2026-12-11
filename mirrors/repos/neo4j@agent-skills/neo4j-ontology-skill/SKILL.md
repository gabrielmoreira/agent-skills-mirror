---
name: neo4j-ontology-skill
description: Author, upgrade, and validate Neo4j Ontology Graph Specification v2.0.0
  (ontology graph spec) documents in YAML or JSON. Use when writing or editing an
  ontology, defining nodes, relationships, properties, Neo4jType data types, constraints
  (key/unique/must_exist), labels, endpoint cardinality, extensions (indexes, display,
  tools with CANONICAL_READ_QUERY/CANONICAL_WRITE_QUERY, data_source_tables,
  data_source_mappings), upgrading 1.x documents to 2.0.0, or validating against the
  live-resolved spec schema and format rules. Does NOT handle Cypher authoring or
  loading an ontology into a database — use neo4j-cypher-skill. Does NOT cover generic
  graph data modeling advice — use neo4j-modeling-skill.
compatibility: uv required to run scripts/validate.py (PEP 723 inline deps)
version: 2.0.0
---

## When to Use

- Authoring a Neo4j Ontology Graph Specification v2.0.0 document from a domain description
- Editing ontology YAML/JSON: nodes, relationships, properties, types, constraints, cardinality, indexes, tools, data source tables/mappings, custom data
- Upgrading a 1.0.0 / 1.1.0 / 1.2.0 ontology document to 2.0.0
- Validating an ontology document against the live-resolved JSON Schema and format rules

## When NOT to Use

- **Writing general Cypher queries or loading/applying an ontology to a database** → `neo4j-cypher-skill` (ontology Cypher procedures do not exist yet)
- **Generic graph modeling advice (node vs property vs label, anti-patterns, supernodes)** → `neo4j-modeling-skill`

---

## Authoring Workflow

### Step 1 — Gather domain intent

Identify entity types (nodes), connections (relationships + direction), properties per element, keys/mandatory fields, endpoint cardinality, and any optional extensions (indexes, canonical query `tools`, data source tables/mappings). If the domain or required shape is unclear, ask what is being modeled and which questions the ontology must answer. Do NOT guess a domain.

### Step 2 — Draft the document

Default YAML (more readable); use JSON when requested. Apply Core Facts below. Load [references/format-reference.md](references/format-reference.md) for full `labels`, constraint objects, indexes, `tools`, `data_source_tables` / `data_source_mappings`, semantic rules, 1.x → 2.0.0 migration diffs, and the full `Neo4jType` list.

### Step 3 — Validate

```bash
# From skill directory:
uv run scripts/validate.py <document.{yaml,yml,json}>
# From repo root:
uv run neo4j-ontology-skill/scripts/validate.py <document.{yaml,yml,json}>
```

Exit 0 = valid · exit 1 = schema or format-rule violations (one line per path) · exit 2 = parse/read/fetch error. PEP 723 script — `uv` resolves `jsonschema` and `pyyaml` automatically.

Schema resolution order: `--schema <path-or-url>` (explicit, no fallback) → document's `schema` URL → published `current` alias (`2.0.0`) → repo raw fallback. Set `schema` to the published versioned URL (`https://neo4j.com/docs/ontology-graph-spec/2.0.0/schema.json`) so older documents still validate against their own version.

### Step 4 — Fix and re-validate

Fix every reported schema and rule error; re-run Step 3. Repeat until exit 0. Validation is MANDATORY — never deliver a document with a non-zero exit.

---

## Core Facts (v2.0.0)

- **Required root fields**: `schema`, `id` (unique kebab-case id), `version` (STRING — user revision label; quote in YAML: `version: "1"`). Root and every object use `additionalProperties: false`; unknown fields rejected.
- **`schema` URL**: published versioned URL under plain key `schema` (NOT `$schema`; no surrounding whitespace).
  - New document: fetch `https://neo4j.com/docs/ontology-graph-spec/current/schema.json`, read its `$id` (currently `https://neo4j.com/docs/ontology-graph-spec/2.0.0/schema.json`), write that versioned URL. Never write `/current/` (it moves).
  - Existing document: keep its `schema` URL; change only when upgrading, then re-validate.
  - Version tagged on GitHub whose `/<version>/schema.json` is not 200 → unpublished; don't use it.
- **Ids vs property names**: `nodes`, `relationships`, `constraints`, `indexes`, and `tools` are maps keyed by stable local ids (`from.node` / `to.node` reference node ids — label renames never break references). **Properties are different**: in 2.0.0, a property's map key IS its database name — `Property.name` is removed. Property keys must be non-blank (max 256 Unicode code points).
- **Labels**: `label: X` is shorthand for `labels: { identifier: X }`. Use `labels` only when `implied` or `optional` labels exist.
- **Property types & value rules**: `type` comes from the 39-token `Neo4jType` enum (case-sensitive; spaced temporals like `ZONED DATETIME`; `LIST<T>`, `VECTOR<T>`). `UUID` and `VECTOR<...>` have no `LIST<>` form. Pair `VECTOR<...>` with `dimension` (integer) on the property. Set `pattern` OR `one_of`, never both. Properties also support `aliases`, `description`, `reference`.
- **Constraints**:
  - Shorthand property flags: `key: true`, `unique: true`, `must_exist: true` (snake_case — NOT `mustExist`). Single-property only.
  - Longhand `constraints` map (`id → { type: EXISTS|KEY|PROPERTY_TYPE|UNIQUE, properties: [...], name?: ... }`): required for composite (≥ 2 properties) or named constraints. `EXISTS` and `PROPERTY_TYPE` must cover exactly 1 property. `properties` must name properties on the same element.
  - Shorthand ADDS to longhand constraints — never declare both for the same property/type. Constraint and index `name`s share one database namespace; keep explicit names unique across the model.
- **Endpoint cardinality**: `count` exact OR `min_count`/`max_count` ranged (never both; non-negative; `min_count <= max_count`). Absent = unconstrained (0..*).
- **Extensions** (fixed keys per element; unknown keys rejected):
  - Root: `data_source_tables`, `data_source_mappings`, `tools`, `custom`
  - Node: `indexes`, `display`, `tools`, `custom`
  - Relationship: `indexes`, `tools`, `custom`
  - Labels / Property / Constraint: `custom` only
  - `custom` is free-form owner data (namespace by org/tool key) and MUST NOT contain `null` values or `null` list items.
- **Tools** (`extensions.tools` on root, node, or relationship — new in 2.0.0):
  - Key = tool id matching `^[a-zA-Z0-9_-]{1,64}$`.
  - Required: `type` (`CANONICAL_READ_QUERY` | `CANONICAL_WRITE_QUERY`), `name`, `description`, `query` (Cypher with `$param`).
  - Optional: `parameters` (every declared param is required; `type` restricted to 8 JSON-Schema types: `STRING`, `INTEGER`, `FLOAT`, `BOOLEAN`, `LIST<STRING>`, `LIST<INTEGER>`, `LIST<FLOAT>`, `LIST<BOOLEAN>`). Descriptive only — spec never executes queries.
- **Data source mappings** (breaking in 2.0.0):
  - `NODE` / `RELATIONSHIP` identify rows via `identifying_properties` OR `identifying_columns` (replaces removed `key`). Use one style across the entire model — never mix. Every mapping of the same node/relationship must use the same identifying set.
  - `RELATIONSHIP` matches endpoints via `from_node_identifier` / `to_node_identifier` lists (replaces removed `from_node` / `to_node`). Each item sets `relationship_column` + exactly one of `node_property` or `node_column`.
- **Absent means none**: omit empty maps/lists (`properties: {}`, `aliases: []`, `custom: {}`).

---

## Upgrading 1.x → 2.0.0

To upgrade a 1.0.0 / 1.1.0 / 1.2.0 document by hand (or let a v2 library decode + re-encode it automatically):

1. Set `schema: "https://neo4j.com/docs/ontology-graph-spec/2.0.0/schema.json"`.
2. **Properties**: remove every `Property.name`; re-key the property by its `name` value and update references in `constraints`, `indexes`, `data_source_mappings` (and manually in `custom`). Resolve any colliding names first.
3. **Mappings**: rename `key` → `identifying_properties`; replace `from_node` / `to_node` with `from_node_identifier` / `to_node_identifier` lists (`node_property` + `relationship_column`); drop unused target `label`.
4. Run `uv run scripts/validate.py <file>` and fix all reported errors.

Full before/after diffs and library migration notes (JVM, JS/TS, Go `/v2`, Rust) in [references/format-reference.md](references/format-reference.md).

---

## Minimal Example (v2.0.0)

`library.ontology.yaml` — 2 nodes, 1 relationship, 1 canonical read tool:

```yaml
schema: "https://neo4j.com/docs/ontology-graph-spec/2.0.0/schema.json"
id: library
version: "1"
name: Library
nodes:
  author:
    label: Author
    properties:
      id: { type: STRING, key: true }
      name: { type: STRING, must_exist: true }
  book:
    label: Book
    properties:
      isbn: { type: STRING, key: true }
      title: { type: STRING, must_exist: true }
relationships:
  wrote:
    type: WROTE
    from: { node: author, max_count: 1 }
    to: { node: book }
extensions:
  tools:
    books_by_author:
      type: CANONICAL_READ_QUERY
      name: Books by author
      description: List books written by an author.
      query: "MATCH (a:Author {id: $authorId})-[:WROTE]->(b:Book) RETURN b"
      parameters:
        authorId: { type: STRING, description: Author id }
```

Validates exit 0 via `scripts/validate.py`. Full YAML + JSON examples in [references/format-reference.md](references/format-reference.md).

---

## References

Load on demand:

- [references/format-reference.md](references/format-reference.md) — full v2.0.0 field tables, `Neo4jType` tokens, constraints, indexes, `tools`, `data_source_tables` / `data_source_mappings`, semantic rules + max lengths, 1.x → 2.0.0 migration diffs, libraries, YAML + JSON examples
- Published docs & schemas: `https://neo4j.com/docs/ontology-graph-spec/` (`/<version>/schema.json` immutable per release; `/current/schema.json` moving alias → `2.0.0`)

## Spec Status

v2.0.0 is live with official libraries for JVM (Kotlin/Java), JavaScript/TypeScript (`@neo4j/ontology-graph-spec@2.0.0`), Go (`github.com/neo4j/ontology-graph-spec/go/v2`), and Rust (`ontology-graph-spec`). Ontology Cypher procedures do not exist yet; applying an ontology to a database is out of scope here.

---

## Checklist

- [ ] Root fields `schema`, `id`, `version` present; `version` quoted string; `schema` = published versioned URL (new document: `$id` of `/current/schema.json`; never `/current/`; plain `schema`, no whitespace)
- [ ] No unknown fields on root or any object; no `$schema`; no `Property.name`
- [ ] `nodes`/`relationships` keyed by stable ids; `from.node`/`to.node` reference existing node ids; property keys are database names (non-blank, ≤ 256 chars)
- [ ] Every node has `label` or `labels.identifier`
- [ ] `Neo4jType` tokens exact (case-sensitive, spaced temporals); `dimension` paired with `VECTOR<...>`; never both `pattern` and `one_of`
- [ ] Constraints: no duplicate shorthand + longhand; `EXISTS`/`PROPERTY_TYPE` cover 1 property; `properties` exist on same element; explicit constraint + index names unique
- [ ] Relationship ends: `count` never combined with `min_count`/`max_count`; non-negative; `min_count <= max_count`
- [ ] Extensions match element's fixed shape; `custom` contains no `null` values/items
- [ ] `tools` keys match `^[a-zA-Z0-9_-]{1,64}$`; parameter types from 8-token `ToolParameterType` enum
- [ ] Mappings use `identifying_properties` OR `identifying_columns` (never mixed) and `from_node_identifier`/`to_node_identifier` (no `key`/`from_node`/`to_node`)
- [ ] No empty maps/lists written
- [ ] `uv run scripts/validate.py <file>` exits 0
