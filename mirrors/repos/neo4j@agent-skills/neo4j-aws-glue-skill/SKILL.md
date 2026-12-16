---
name: neo4j-aws-glue-skill
description: Set up and run the Neo4j Connector for AWS Glue — a custom JDBC connector
  (Neo4j JDBC driver + SQL translator, class org.neo4j.jdbc.Neo4jDriver) for AWS Glue Studio
  Visual ETL. Covers uploading neo4j-aws-glue jar to S3, Secrets Manager credentials, custom
  connector and connection setup, blueprint schema, importing nodes and relationships
  (Label_TYPE_Label virtual tables) from S3 Parquet/CSV into Neo4j or AuraDB, exporting Neo4j
  to S3, and fixing "Glue ETL Marketplace" errors. Does NOT handle Glue PySpark scripts using
  org.neo4j.spark.DataSource — use neo4j-spark-skill. Does NOT handle Bolt Java driver app code —
  use neo4j-driver-java-skill. Does NOT handle Cypher authoring — use neo4j-cypher-skill. Does NOT
  handle LOAD CSV or neo4j-admin import — use neo4j-import-skill.
version: 1.0.0
allowed-tools: Bash WebFetch
---

# Neo4j Connector for AWS Glue

Custom JDBC connector for AWS Glue = Neo4j JDBC driver + translator that rewrites Glue's SQL so driver can turn it into Cypher. Glue sees Neo4j as relational: labels → tables, properties → columns, relationships → virtual tables `<StartLabel>_<TYPE>_<EndLabel>`.

Docs (source of truth for versioned facts — fetch when unsure):
- Overview: https://neo4j.com/docs/neo4j-aws-glue/
- Install + quickstart: https://neo4j.com/docs/neo4j-aws-glue/getting-started/
- Read/write rules: https://neo4j.com/docs/neo4j-aws-glue/operations/
- Errors: https://neo4j.com/docs/neo4j-aws-glue/reference/#_faq_and_troubleshooting
- SQL → Cypher translation, URL params, types: https://neo4j.com/docs/jdbc-manual/current/
- Releases (jar): https://github.com/neo4j/neo4j-aws-glue/releases

## When to Use

- Installing Neo4j connector in AWS Glue (S3 jar, custom connector, connection)
- Glue Studio Visual ETL job: S3 / RDBMS / any Glue source → Neo4j or AuraDB
- Glue Visual ETL job: Neo4j → S3 Parquet/CSV
- Debugging `Glue ETL Marketplace:` errors with `org.neo4j.jdbc.Neo4jDriver`

## When NOT to Use

- **Glue job script with `org.neo4j.spark.DataSource` / Spark connector jar** → `neo4j-spark-skill`
- **Java app using the Bolt driver** → `neo4j-driver-java-skill`
- **Java app using Neo4j JDBC outside Glue** → JDBC manual: https://neo4j.com/docs/jdbc-manual/current/
- **Writing Cypher for blueprint or checks** → `neo4j-cypher-skill`
- **Designing graph model before import** → `neo4j-modeling-skill`
- **Bulk file load without Glue (`LOAD CSV`, `neo4j-admin import`)** → `neo4j-import-skill`
- **Creating an Aura instance** → `neo4j-aura-provisioning-skill`

## Decision table

| Need | Path |
|---|---|
| First-time setup | Steps 1–3, then job steps |
| Import nodes | Step 4 (blueprint) → Step 5 |
| Import relationships | Nodes done → Step 6 |
| Export to S3 | Step 7 |
| Job/preview fails | [Troubleshooting](#troubleshooting) |
| Glue PySpark script, not Visual ETL | Not covered by docs → `neo4j-spark-skill` |

## Entry criteria

- AWS account with Glue Studio, S3 bucket, Secrets Manager access
- Neo4j 5+ or AuraDB reachable from Glue (Aura: public endpoint; self-managed: network path from Glue VPC)
- Glue version **5.0 or later** — `[derived]` connector jar is Java 17 bytecode; Glue 4.0 and older run Java 8 and fail with `UnsupportedClassVersionError`
- Import: target graph model known (labels, relationship types, properties)

If Neo4j URI, Glue version, or target model missing: state what's missing, ask. Do NOT guess.

## Outputs

- Custom connector (example name `Neo4j-Connector-for-AWS-Glue`)
- Connection (example name `aws-glue-connection-to-neo4j-auradb`)
- Visual ETL job(s) + count checks in Neo4j proving the run succeeded

---

## Step 1 — Upload jar, store credentials

1. Download latest `neo4j-aws-glue-<version>.jar` from https://github.com/neo4j/neo4j-aws-glue/releases. Use the jar without `original-` prefix.
2. Upload to S3:
   ```bash
   aws s3 cp neo4j-aws-glue-<version>.jar s3://<bucket>/connectors/
   ```
3. Store credentials in Secrets Manager with keys exactly `user` and `password`:
   ```bash
   aws secretsmanager create-secret --name neo4j-glue-credentials \
     --secret-string "{\"user\":\"$NEO4J_USERNAME\",\"password\":\"$NEO4J_PASSWORD\"}"
   ```
   Record the Secret ARN. Never echo password values in output.

Aura `.env` files use `NEO4J_USERNAME`/`NEO4J_PASSWORD` — secret keys must still be `user`/`password` (driver connection properties).

## Step 2 — Create custom connector

Glue console → **Connectors** → **Create custom connector**:

| Field | Value |
|---|---|
| Name | `Neo4j-Connector-for-AWS-Glue` |
| Connector S3 URL | `s3://<bucket>/connectors/neo4j-aws-glue-<version>.jar` |
| Connector type | JDBC |
| Class name | `org.neo4j.jdbc.Neo4jDriver` |
| JDBC URL base | `jdbc:neo4j+s://<host>?enableSQLTranslation=true` |
| URL parameter delimiter | `&` |

- Aura host: `<dbid>.databases.neo4j.io`. Self-managed without TLS: `jdbc:neo4j://<host>:7687?enableSQLTranslation=true`.
- `enableSQLTranslation=true` is mandatory — without it Glue's SQL is sent to Neo4j as Cypher and fails.
- Other URL params (database, timeouts): see JDBC manual → https://neo4j.com/docs/jdbc-manual/current/

## Step 3 — Create connection

Connector → **Create connection** (only possible after Step 2):

| Field | Value |
|---|---|
| Name | `aws-glue-connection-to-neo4j-auradb` |
| Connection credential type | `default` |
| AWS Secret | Secret from this account → secret from Step 1 |
| Additional options | `user` = `${user}`, `password` = `${password}` |

Additional options are required — they map secret keys to driver properties. Missing → auth failure.

**Verify**: create a throwaway Visual ETL job with Neo4j connector as source, table name = any existing label. **Data preview** shows rows → setup done. Preview fails → [Troubleshooting](#troubleshooting).

---

## Step 4 — Create blueprint schema (imports only)

Glue expects schema on write; Neo4j is schema-optional. Before any import, the target DB must contain at least one node per target label with **every property** to be imported, and one relationship per target type with its properties. Missing → `table does not exist` / `Column "" not found in schema`.

Run in Query / Browser / `cypher-shell` (delegate authoring to `neo4j-cypher-skill`). Use placeholder key values that cannot collide with real data:

```cypher
CREATE (m:Movie {title: '__glue_blueprint__', released: 1999})
CREATE (p:Person {name: '__glue_blueprint__', born: '1964'})
CREATE (p)-[:ACTED_IN {role: 'placeholder'}]->(m)
```

Then create uniqueness constraints on node key properties (used by relationship `MERGE`, Step 6):

```cypher
CREATE CONSTRAINT person_name IF NOT EXISTS FOR (p:Person) REQUIRE p.name IS UNIQUE;
CREATE CONSTRAINT movie_title IF NOT EXISTS FOR (m:Movie) REQUIRE m.title IS UNIQUE;
```

Rules (verified against connector 1.7.x / JDBC 6.15 unless marked):
- Property names must match source column names exactly (case-sensitive).
- `[derived]` Property types must match source column types (string vs integer vs list). Glue reads target schema from blueprint values.
- Keep blueprint data until **all** import jobs finish. Schema is read from existing data — delete blueprint first and relationship inserts create empty nodes with every column dumped on the relationship.
- Real data as blueprint (docs quickstart uses `'The Matrix'`) + constraint → import of same row fails `Node(..) already exists with label ...`. Without constraint → duplicate node. Use placeholders.
- After all imports verified: show + confirm, then remove placeholders:
  ```cypher
  MATCH (n) WHERE n.name = '__glue_blueprint__' OR n.title = '__glue_blueprint__' DETACH DELETE n;
  ```

## Step 5 — Import nodes

Glue console → **Visual ETL** → new job (e.g. "Import data from Parquet on S3 into AuraDB"):

1. Source: **Amazon S3** → S3 location of node files → **Infer schema**.
2. Optional transform: **Drop Fields** for columns not in blueprint. Data exported from another Neo4j → drop `v$id`.
3. Target: `Neo4j-Connector-for-AWS-Glue` → connection `aws-glue-connection-to-neo4j-auradb` → **Table name** = label (e.g. `Movie`).
4. One source→target flow per label; node flows may run in parallel in one job.
5. Run job. Verify:
   ```cypher
   MATCH (n:Movie) RETURN count(n);
   ```

Writes are `CREATE`, no upsert mode via Visual ETL. Re-run: with uniqueness constraint → job fails `already exists`; without → duplicate nodes. Before re-run: ask user; delete previous load (keep blueprint).

## Step 6 — Import relationships

Start only after node import completed (same job in series, or separate job after node job).

1. Source: S3 files with relationship rows.
2. Transform: **SQL Query** shaping output to columns = start-node key property + relationship properties + end-node key property, e.g.:
   ```sql
   SELECT person_name AS name, role, movie_title AS title FROM myDataSource
   ```
   Output **only** the key column per node. Every node-property column joins the `MERGE` pattern: `MERGE (:Person {name, born})` — with constraint → fails `already exists` when `born` differs; without → duplicate node.
3. Target: Neo4j connector → **Table name** = `<StartLabel>_<TYPE>_<EndLabel>` (e.g. `Person_ACTED_IN_Movie`).
4. Run job. Verify:
   ```cypher
   MATCH (:Person)-[r:ACTED_IN]->(:Movie) RETURN count(r);
   ```

Column → graph mapping (from JDBC driver):
- Column matching a start-node property → start node `MERGE` key; end-node property → end node `MERGE` key; else → relationship property.
- Same name on both nodes → start node only. Use distinct property names per label.
- Relationship is always `CREATE` — **re-run duplicates relationships**.
- No column matches a node property → driver `CREATE`s empty nodes. Count check catches it.

Key choice:

| Source data | Key columns |
|---|---|
| From files / RDBMS / another Neo4j | Business key properties (`name`, `title`) |
| Exported from **same** DB, IDs unchanged | `v$person_id`, `v$movie_id` allowed |

`v$...` columns are Neo4j element IDs — only valid in the DB that produced them. IDs from another DB match nothing → **0 relationships, no error**. Docs quickstart uses `v$` columns; switch to business keys when moving data between databases.

Details: https://neo4j.com/docs/jdbc-manual/current/sql2cypher/#s2c_manipulating_relationships

## Step 7 — Export Neo4j to S3

1. Visual ETL → new job (e.g. "Export data from AuraDB to Parquet on S3").
2. Source: `Neo4j-Connector-for-AWS-Glue` → connection → **Table name** = label (`Movie`) or relationship table (`Person_ACTED_IN_Movie`).
3. Data preview populates → connection + translation OK.
4. Optional: **Drop Fields** (e.g. `v$id`) if target is another Neo4j.
5. Target: Amazon S3 → format Parquet/CSV → location.
6. Run job. Verify object count / row count in S3 vs `MATCH (n:Movie) RETURN count(n)`.

Columns returned: `v$id` (element ID) + all properties seen on label. Relationship tables add `v$<start>_id`, `v$<end>_id`, start/end node properties, relationship properties.

---

## Troubleshooting

Most errors surface in Visual ETL **Data preview**; job runs show full stack trace in run details.

| Error (contains) | Cause | Fix |
|---|---|---|
| `failed to retrieve table schema ... BoltServiceUnavailableException: Unable to connect` | Wrong URI or credentials, or Glue can't reach DB | Recheck JDBC URL base (`neo4j+s://` for Aura), secret keys `user`/`password`, additional options `${user}`/`${password}`, network path |
| `table does not exist` | Target label / relationship virtual table not in DB | Step 4 blueprint; check spelling + case of table name |
| `JDBC Data Sink: Column "" not found in schema` | Blueprint label lacks a source column's property | Add property to blueprint node, or **Drop Fields** |
| `Node(..) already exists with label` | Row collides with existing node under uniqueness constraint (re-run, real-data blueprint, or extra node column in relationship SQL) | Clean previous load; placeholder blueprint; key-only columns (Step 6) |
| `[derived]` `UnsupportedClassVersionError` | Glue 4.0 or older (Java 8) | Job details → Glue version 5.0+ |
| `[derived]` `ClassNotFoundException: org.neo4j.jdbc.Neo4jDriver` | Wrong S3 path, or `original-*.jar` uploaded | Re-upload shaded jar; fix Connector S3 URL |
| `[derived]` Cypher syntax error on `SELECT ...` | `enableSQLTranslation=true` missing | Add to JDBC URL base |
| Relationship job succeeds, count unchanged | `v$` IDs from another DB, or key values don't match | Use business keys (Step 6) |
| Duplicate nodes / relationships | Job re-run (`CREATE` semantics) | Clean previous load before re-run |
| Empty nodes after relationship import | Blueprint deleted / column names don't match node properties | Restore blueprint; rename columns in SQL Query transform |

Unlisted error → fetch reference page above, then JDBC manual. Still unresolved → report exact error text to user; do NOT change unrelated settings.

## Write safety

- Before running import job: state target labels/types, row counts from source, and that re-runs duplicate. Get user confirmation.
- Before any `DELETE` / `DETACH DELETE` cleanup: show query + count of affected nodes, get explicit confirmation.
- Credentials only in Secrets Manager. Never put passwords in JDBC URL or job parameters.

## Checklist

- [ ] Glue version 5.0+
- [ ] Shaded `neo4j-aws-glue-<version>.jar` (not `original-*`) in S3
- [ ] Secret with keys `user` / `password`
- [ ] Connector class `org.neo4j.jdbc.Neo4jDriver`, URL has `enableSQLTranslation=true`, delimiter `&`
- [ ] Connection additional options `user=${user}`, `password=${password}`
- [ ] Data preview works on an existing label
- [ ] Imports: placeholder blueprint has every label, type, property (matching types); kept until imports finish
- [ ] Uniqueness constraints on node key properties
- [ ] Nodes imported before relationships
- [ ] Relationship SQL outputs only key column per node; business keys unless IDs come from same DB
- [ ] Placeholders removed after user confirmation
- [ ] User confirmed before each import run (re-run = duplicates)
- [ ] Post-run `count()` checks match source row counts
