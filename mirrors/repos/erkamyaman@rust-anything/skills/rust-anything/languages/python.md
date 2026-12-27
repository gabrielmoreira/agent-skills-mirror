# Python ports

The bridge is PyO3, and `enable` can switch the unit on in place. Types come from the hints; an
unhinted parameter takes its default's type, else `f64` when the body uses it as a number, else
`serde_json::Value`. These count: `-`, `/`, `//` and `**` with it; a comparison with a number literal
(`x < 1`); `min`, `max`, `abs`, `round`, `divmod` and `math.*` calls; `*` next to a float literal
(`x * 0.5`); `+` next to a number literal; `%` after one. `x * 2` does not, since `"ab" * 2` repeats
a string. Only a plain parameter name as an operand or call argument counts: `(x) - 1`, `-x` and
`abs(f(x))` do not. `*args`, `**kwargs` and generators keep a function in Python.

## Constructs

- **Errors**: `raise` becomes `Err("ValueError: message")`. A built-in exception goes by its name,
  the original's own class by its dotted path (`Err("mypkg.errors.ParseError: message")`), which the
  bindings import; a class whose constructor takes other arguments than the message, or none, is
  made without running its `__init__` and prints the message, and `except` on it still catches it.
  When such a class has its own `__str__`, it is raised as one subclass of the same name and module,
  built once and reused: `isinstance` and `except` work, and the error pickles and copies, but
  `type(e) is ParseError` is false. `diff` compares the exception type, not the message (both after
  `record --messages`), and counts a `TypeError` from the bindings (arguments they rejected) as
  agreeing with any error.
- **None**: `Optional[T]` and `T | None` are `Option<T>`; decide per parameter what `None` means.
  A parameter whose default is neither `None` nor a literal (`lat=LAT`) is `Option<...>` too:
  `None` when the caller leaves it out, and an explicit `None` arrives as `Some(Value::Null)`
  (`Some(None)` in an `Option<Option<T>>`), so the port can raise where the original does.
- **Numbers**: ints never overflow in Python. `int` is `i64`; inside JSON values an int beyond 2**53
  crosses as `{"$int": "digits"}`, and `crate::pynum::Num` turns ints beyond `i64` into floats. Ints the
  original passes through must come back as ints: compute int-or-float values with
  `crate::pynum::Num` (`true_div`, `modulo`, `max`, `min`), not `f64` or `serde_json::Value`.
  When the user decides `i64` is enough for the real inputs, one line in `known-diffs.jsonl` says
  so for the whole function: `{"fn": "add", "when": "int-beyond-i64", "reason": "..."}`, with no
  `args` or `actual`. It explains mismatches of that function when the original result holds an
  int outside `i64` (a `{"$int": "..."}` that does not fit), or when an argument does and the port
  refuses it with an `OverflowError`. `record` adds these argument values for typed `int`
  parameters, so a port that takes `i64` reports the difference until this line accepts it.
- **Strings**: `len`, indexes and slices count code points: use `chars()`, never byte offsets.
- **Collections**: `dict` keeps insertion order (`indexmap` where order reaches output). Tuples,
  sets, bytes and dicts with non-string keys cross as `$tuple`, `$set`, `$bytes` and `$dict`
  markers; set iteration order comes from Python's hashing, so sort before output.
- **Classes**: hierarchies become traits plus composition, `isinstance` checks become enums.

## Traps

- **Floor division**: `//` floors and `%` takes the divisor's sign (`-7 // 2` is `-4`,
  `-7 % -2` is `-1`, `-7 % 2` is `1`); Rust truncates. Use `Num::modulo` or explicit floor math;
  `rem_euclid` agrees only for a positive divisor.
- **Rounding**: `round(2.5)` is `2` and `round(0.5)` is `0` (halves to even); Rust's `round` goes
  away from zero.
- **NaN in comparisons**: `max(nan, 1, 2)` is `nan` (the first value wins unless a later one
  compares greater); `-0.0 % 1.0` is `0.0`.
- **Lone surrogates**: a `str` can hold one (from `errors="surrogateescape"`), a Rust `String`
  cannot. Where the port takes a `String` (alone, in a list, as a dict key or a struct field) the
  bindings raise `TypeError: argument 'a': str holds a lone surrogate, which a Rust String cannot
  hold`, and `diff` shows the case as a mismatch where the original returned. To carry such
  strings, leave the parameter unhinted or make it `serde_json::Value` in `port.rs` and run
  `refresh`: the string arrives as `{"$utf16": [code units]}`, and returning that marker hands
  Python back the same string. A string where a high surrogate code point comes right before a
  low one (`chr(0xD800) + chr(0xDC00)`, not `"\U00010000"`) would read back from its units as
  another string, so it arrives as `{"$codepoints": [...]}` instead, in recordings too.
- **Letters**: `str.isalpha` takes letters only, where Rust's `char::is_alphanumeric` also takes
  digits and more. Match the original's rule by general category.
- **numpy**: `record` cannot generate `np.ndarray` arguments. Record the app instead, or port the
  function with a caller that takes plain lists. Code under numba, Cython or `@jax.jit` is already
  machine code: porting it gains little speed.
- **Clock and random** (`time.time`, `datetime.now`, `random`, `uuid.uuid4`): `record --pin-clock`
  fixes them, and the port reads the same values from `src/port/pinned.rs`. For production, give
  `pinned::uuid4(real)` a real generator, such as `|| Uuid::new_v4().as_u128()` with the `uuid`
  crate. Use `pinned::import_uuid4(real)` for a UUID made while the module is imported. If an
  older `pinned.rs` lacks these functions, delete it and run `record --pin-clock` again with the
  options and inputs used before, including inputs kept by `fuzz`: recording without them loses
  those cases.

## Recording

- `record <crate> --from-tests -- pytest` records every call the suite makes to the unit.
- Untyped code: every fourth recorded case passes integral numbers as ints, which is what exposes
  an `f64` port.
