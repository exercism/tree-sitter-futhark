# tree-sitter-futhark

This is a [tree-sitter](https://tree-sitter.github.io/) grammar for [Futhark](https://futhark-lang.org/).
Exercism's representer uses it to parse solutions on the [Futhark track](https://exercism.org/tracks/futhark).

## What it covers

The grammar follows the [Futhark language reference](https://futhark.readthedocs.io/en/latest/language-reference.html) for the current compiler (0.25).
It parses:

- `def`, `let` and `entry` declarations, with size parameters (`[n]`), type parameters (`'t`), typed parameters and return types
- user-defined operators such as `def (+++) ...`
- type declarations, including tuple, record, array, unique (`*[]t`), sum (`#a | #b`), function, dependent and existential (`?[k].[k]t`) types
- `import`, `open`, `include`, `local`, modules, module types and `val` specifications
- `let ... in` chains (with `in` left out between lets), local functions, and in-place updates (`let a[i] = v`)
- `if`, `loop` (`for i < n`, `for x in xs` and `while`), `match`/`case` and `assert`
- lambdas, operator sections (`(+)`, `(!= x)`, `(x +)`, `(i32.<=)`, `(.field)`), backtick operators and ranges (`a..<b`, `a...b`, `a..b...c`)
- indexing and slicing (`a[i]`, `a[i, j]`, `a[i:j:s]`), field access (`r.x`, `t.0`) and `with` updates
- integer, float, character, string and boolean literals, with type suffixes

As in Futhark itself, `a[i]` (no space) indexes `a`, while `f [i]` applies `f` to an array literal.

## What it doesn't parse yet

- attributes (`#[inline]`)
- type ascription (`e : t`) outside parentheses (`(e : t)` parses)
- local module opens (`M.(x + y)`)
- higher-order module types beyond simple `module type S = { ... }` signatures

User-defined operators take the precedence of their first character, so `+++` binds like `+`.
The grammar does not apply Futhark's finer rules for operators that start with `||`, `&&`, `<<`, `>>` or `|>`.

## Building and testing

```sh
npx tree-sitter-cli@0.25.10 generate
npx tree-sitter-cli@0.25.10 test
```

The corpus tests are in `test/corpus/`. The generated parser in `src/` is committed, and CI checks that it matches `grammar.js`.

## Licence

MIT. See [LICENSE](LICENSE).
