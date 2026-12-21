# TypeScript and JavaScript ports

The bridge is napi-rs (or wasm-bindgen), and `enable` can switch the unit on in place. Types come
from TS annotations, JSDoc or a sibling `.d.ts`; `port.rs` has them after `bridge`. Generated
helpers live in `src/js.rs`, and in `src/utf16.rs` when the unit works with string offsets.
`bridge` leaves `src/js.rs` out when no function needs it for its arguments or result. To use a
`js::` helper below in such a crate, create the file empty, run
`rust-anything refresh <crate>` and add `use crate::js;` to `port.rs`.

## Constructs

- **Errors**: `throw` becomes `Err`, from constructors and methods as from functions. Return the
  original's class as a prefix for the built-ins: `Err("RangeError: negative step")` throws a
  `RangeError` with the message `negative step` (also `TypeError`, `SyntaxError`,
  `ReferenceError`, `URIError`, `EvalError`, and `AggregateError`, thrown with no inner errors).
  `Err("Error: text")` and plain `Err("text")` both throw a plain `Error` with the message `text`.
  For a class of the original's own, return the plain text: the port throws a plain `Error`,
  which `diff` accepts for it, and for a subclass of a built-in (`class ParseError extends
  SyntaxError`) the built-in prefix works too (`Err("SyntaxError: text")`). Copy the message word
  for word: `diff` labels a case whose only difference is the text `error wording only`, and a
  unit recorded with `record --messages` fails on it.
- **undefined and null**: `T | undefined`, `T | null` and every parameter with a default are
  `Option<T>`. Inside a `serde_json::Value`, `undefined` is the marker `{"$undefined": true}`:
  build it with `js::undefined()`, test it with `js::is_undefined`.
- **Numbers**: `number` is `f64`. Bitwise operators truncate to `i32` (`>>>` to `u32`), so
  convert explicitly. NaN, the infinities and `-0` cross as `{"$num": "NaN"}` markers.
- **Strings**: JS indexes UTF-16 code units, Rust `str` UTF-8 bytes. Use `src/utf16.rs` for every
  offset, length and slice; a substring that can cut a surrogate pair goes back as
  `js::utf16_string(utf16::slice_units(..))`, not a `String`.
- **Collections**: `Map`, `Set` and object keys keep insertion order: `indexmap` where order
  reaches output, and `shift_remove` (not `remove`) for `delete`. Integer-like object keys come
  first, in numeric order (`Object.keys({b: 1, 2: 1, a: 1, 1: 1})` is `["1", "2", "b", "a"]`).
- **Classes**: hierarchies become traits plus composition, `instanceof` checks become enums.
  A function parameter keeps the function in JS.
- **RegExp**: a `RegExp` parameter or result is `js::RegExp { source, flags }` in the port, and
  crosses as `{"$regexp": {"source": "a+", "flags": "g"}}` (`docs/types.md`). Compile it with the
  engine you choose; `bridge` prints the cost of each parameter that reaches `new RegExp`.

## Traps

- **Printing numbers**: `${n}` gives `1e+21`, `1e-7` and `0` for `-0`; use
  `js::number_to_string`, never `{}`.
- **Rounding**: `Math.round(-2.5)` is `-2`, Rust's `round` gives `-3`: use `js::math_round`.
  `(2.5).toFixed(0)` is `"3"`, Rust's `{:.0}` rounds to even.
- **`parseInt`** reads a prefix (`parseInt("12px")` is 12) and **`sort`** without a comparator
  compares as strings (`[10, 9, 1]` sorts to `[1, 10, 9]`). A comparator that can return NaN
  needs `js::sort`.
- **Regex**: `/i` without `u` never matches a non-ASCII letter to an ASCII one; Rust `(?i)` does
  (`ſ` and `s`, the Kelvin sign and `k`): write `(?i-u)`. Lookaround, backreferences and the `y`
  flag need `fancy-regex`; the `d` flag and `lastIndex` are UTF-16 offsets.
- **Lone surrogates**: a JS string can hold one, a Rust `String` cannot. The generated guard throws
  a `TypeError` for such an argument instead of altering it; report it as a difference.
- **`Intl`, `localeCompare`, `normalize`, `toLocale*`** run on V8's ICU data; ICU4X crates cover
  them but differ at the edges (V8 splits katakana compounds that ICU4X keeps whole). Record CJK,
  Thai and accented inputs.
- **`Date.parse` and `new Date(string)`** accept formats no crate parses the same way and read a
  zoneless date-time in local time: port only the formats the data holds.
- **`URL`, `URLSearchParams`**: the `url` crate follows the same WHATWG standard. `atob`
  validates first, `btoa` takes Latin-1, `TextDecoder` replaces bad UTF-8 and drops a BOM.
- **Clock and random** (`Date.now()`, `new Date()`, `Math.random`): `record --pin-clock` fixes
  them, and the port reads the same values from `src/port/pinned.rs`.

## Recording

- `record <crate> --from-tests -- npx jest` (any runner) records the calls the suite makes.
  Exports that are not function declarations (`export const f = () => ...`) are listed as not
  captured.
- `record` runs the `.ts` sources as they are, with no bundle. Its resolve hook follows what
  bundlers allow and Node does not: extensionless imports, `./x.js` for `./x.ts`, folder `index`
  files, tsconfig `paths` aliases (from the `tsconfig.json` nearest each exported file, with its
  `baseUrl` and the configs it `extends` by a relative path) and workspace packages by name (to
  their `src/` when they have one). The recording's fingerprint and `gate`'s `size` follow the
  same imports.
- A bundle is still needed only for what Node itself cannot run or resolve: JSX (`.tsx`),
  decorators, imports of CSS or other assets, `paths` that come only from a tsconfig `extends`
  takes from a package (`@tsconfig/...`) or from a file not named `tsconfig.json`, and bare imports
  resolved through `baseUrl` with no `paths`. Then record from the build with
  `--module dist/x.mjs`, or pass `--node-arg=--import=tsx`. `record` runs that file, while
  staleness is judged on the TS sources: rebuild it before every `record`.
- `record` retries with `--experimental-transform-types` when type stripping rejects syntax such
  as `enum`. The `paths` sets are merged for the unit: if two tsconfigs define the same pattern, the
  first export's targets apply to every file. A workspace package name resolves to `index` under
  the package's `src/` (or its folder when it has no `src/`), not to its `exports` or `main`: check
  the declared entry, and record from that file when it differs. A relative `.js` import loads an
  existing sibling `.js` before the `.ts`, so make sure such build output is current or removed.
- What each parameter type draws, and how `record --messages` changes what the port must match:
  `rust-anything explain inputs` and `explain messages`. Where the real domain is smaller than the
  declared type (a `string` that reaches `new RegExp`), narrow the type or add real data with
  `--inputs` and `fuzz --generator <command>`.

## Bridge kinds

napi is for porting and measuring in Node: `record`, `diff`, `bench` and `gate` run it there. A
library that also runs in browsers ships as wasm-bindgen. One `port.rs` serves both: port and gate
with napi, then `bridge <repo> <unit> --kind wasm --name <crate>-wasm`, copy `src/port.rs` into
that crate and run `refresh`. `bridge` says which applies to the unit.

## Adapters and their guard

A library whose public API takes functions, classes or option objects built by factories is
bridged through an adapter: a small TS file of plain-data functions that call the library
(`adapter/mask.ts` exporting `transform(value: string, spec: MaskSpec): string`). Its input
checks need not be ported. Put them in a guard module next to it, `<file>.guard.js` (or `.cjs`,
`.mjs`, `.ts`, `.mts`, `.cts`), exporting one function per export with the same name and
parameters, which throws on input the adapter refuses and returns nothing otherwise:

```js
// adapter/mask.guard.js
export function transform(value, spec) {
  if (typeof value !== 'string') throw new TypeError(`transform: value must be a string`)
}
```

The adapter calls it first (`import * as guard from './mask.guard.js'`, then
`guard.transform(value, spec)`), so the recording holds the guard's errors, and the generated
`index.cjs` calls the same function before Rust is called, so the port sees only input that
passed and never repeats a check or its message. `bridge` and `refresh` find the file by its name
(say it in their notes); an export without a function of its name in the guard is called as is.
`index.cjs` loads the guard from the repository by its path relative to the crate, so keep both
where they are (`package` does not copy it). A `.ts` guard needs a Node that strips types
(22.18+ or 23.6+).

## Declare the domain

`record`, `fuzz` and `gate`'s held-out step draw inputs from each parameter's declared type. When
the port only needs to agree with the original on part of that (the patterns a library builds
itself, not any string a caller could pass to `new RegExp`), declare it in `rust-anything.json`:

```json
"domain": {
  "params": { "transform": { "pattern": ["\\d+", "[a-z]+", { "$regexp": { "source": "x", "flags": "g" } }] } },
  "generator": "node gen/inputs.mjs"
}
```

- `params`: per function and parameter, the values it takes, written as recorded values (markers
  included). Generated cases draw that argument from the list; held-out inputs keep it as recorded
  and change the others.
- `generator`: a command that prints inputs in the `record --inputs` format, as
  `fuzz --generator` takes it (with `RUST_ANYTHING_SEED` and `RUST_ANYTHING_CASES` set). It
  replaces the built-in generator in `record`, `fuzz` (unless `--generator` is given) and the
  held-out step.

`record`, `fuzz` and `gate` print the domain they drew within, so a narrowed check never reads as
a full one. `--inputs` lines are recorded as they are. The choice is a product decision: a
narrower domain makes the port smaller, and the port then promises nothing outside it.

## Compile-once options

An options-heavy function (`transform(value, spec)` called with the same `spec` thousands of
times) rebuilds its options on every call. Give the port a handle instead:

```rust
pub struct Spec { /* the compiled options: regexes, tables */ }
pub fn compile_spec(spec: serde_json::Value) -> Result<Spec, String> { ... }
pub fn transform(value: String, spec: &Spec) -> Result<String, String> { ... }
```

A parameter `name: &T` next to a `pub fn compile_<name>` that takes one argument and returns `T`
makes `refresh` generate a handle (napi only): `index.cjs` compiles each `spec` object once,
keeps its handle in a `WeakMap` keyed by that object, and passes the handle on later calls. The
JS API, the recording and `diff` are unchanged (each recorded case has its own object). The
handle is keyed by identity: an options object changed after its first call keeps its first
handle, so callers that change one in place must pass a new object. wasm crates and async
functions still convert the options on every call.
