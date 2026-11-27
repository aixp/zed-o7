# zed-o7

Oberon-07 support for the [Zed](https://zed.dev) editor. The language is the
language of the compiler `o7c`.

- Extension id: `o7`. Language name: `Oberon`. File suffix: `Mod`.
- Tree-sitter grammar (directory `tree-sitter-oberon`): highlighting,
  outline, bracket matching, indentation, toggle comment, Vim text objects.
- Language server [`o7-language-server`](https://github.com/aixp/o7-language-server):
  diagnostics, go to definition, hover, references, rename, completion,
  document and workspace symbols, semantic tokens.

## Installation

### Language server

The extension finds the server in this order:

1. The setting `lsp.o7-language-server.binary.path` (with `binary.arguments`
   and `binary.env`).
2. The executable `o7-language-server` on the `PATH`.

Install the server on the `PATH`:

```sh
cargo install --locked --git https://github.com/aixp/o7-language-server
```

Or download a release archive from
<https://github.com/aixp/o7-language-server/releases>.

This version of the extension does not download the server.

### Extension (development)

1. Install Rust with `rustup` (Zed builds the extension with the target
   `wasm32-wasip2`).
2. In Zed: command palette, `zed: install dev extension`, select this
   directory.

If the extension `oberon` (another Oberon extension) is installed, uninstall
it first. It also registers the language `Oberon` for `.Mod` files.

## Project file

The procedures of `SYSTEM` and some predeclared names (`REAL`, `FLT`)
depend on the target of the compiler. The server thus needs the target of
each program. Write the description of the MCU of each program (the target,
the Flash and RAM regions, optional values such as `vectors`) in the
project file `o7.toml` of `o7c` (the README of `o7c` describes the file), in
the top directory of the project. One project can have programs for
different targets:

```toml
search = ["lib/Micro"]

# STM32F446RE: 512 KiB Flash, 128 KiB RAM, 113 vectors.
[[program]]
name = "blinky"
root = "blinky/Blinky.Mod"
target = "thumbv7em-m4f"
flash = [0x0800_0000, 0x8_0000]
ram = [0x2000_0000, 0x2_0000]
vectors = 113
search = ["lib/Micro", "lib/Micro/hsebyp"]

# ESP32-H2: the program is in HP SRAM.
[[program]]
name = "blinky-h2"
root = "blinky-h2/Blinky.Mod"
target = "rv32imac"
flash = [0x4080_0000, 0x2_0000]
ram = [0x4082_0000, 0x1_8000]
soc = "esp32h2"
```

The server uses the target and the search directories of each program. It
also checks the other values of the description of the MCU with the rules
of the compiler.

With a project file, Zed needs no settings for the server:

- Each file gets the diagnostics, the completion and the hover text of the
  target of its program.
- A file that programs for different targets import shows the diagnostics of
  each target. A message of only some programs has their names at its end:
  `... (program blinky-h2, target rv32imac)`.
- The errors of `o7.toml` show in that file while an Oberon file of the
  project is open. Save `o7.toml` to apply a change.
- The project file of a file is the nearest `o7.toml` upward from the file.
  It is not important which directory Zed has open.

This needs `o7-language-server` 0.3.0 or later (a project file with
`target`, `flash` and `ram`). Version 0.2 of the server accepts only the
old project file with the key `board`.

The Tree-sitter highlighting does not know the target: it shows each
`SYSTEM.Name` as a procedure of `SYSTEM`, and each predeclared name of each
target as predeclared. The diagnostics of the server show a name that the
target does not have.

## Settings

Use the server settings `searchPaths` and `target` for a project without a
project file. They are described in the README of `o7-language-server`.
Without a project file the `target` is required: there is no default. A file
that has a project file does not use these settings. Example (Zed
`settings.json`, or `.zed/settings.json` in the project):

```json
{
  "lsp": {
    "o7-language-server": {
      "initialization_options": {
        "searchPaths": ["lib", "lib/Micro", "lib/Micro/hsebyp"],
        "target": "thumbv7em-m4f"
      },
      "settings": {
        "searchPaths": ["lib", "lib/Micro", "lib/Micro/hsebyp"],
        "target": "thumbv7em-m4f"
      }
    }
  }
}
```

The extension gives `initialization_options` to the server at the start, and
`settings` as the section `o7-language-server` of the workspace
configuration.

Semantic tokens are off by default in Zed. To use the tokens of the server
together with the Tree-sitter highlighting:

```json
{ "languages": { "Oberon": { "semantic_tokens": "combined" } } }
```

`languages/oberon/semantic_token_rules.json` maps the token types of the
server to theme styles.

## Indentation

The indentation rules follow the style of Wirth: the declarations and
statements of a block are indented; `BEGIN`, `ELSIF`, `ELSE`, `END` and
`UNTIL` align with the line that opens the block; a line that starts with `|`
aligns with `CASE`. A statement on one line (`IF a THEN b ELSE c END`) does
not change the indentation of the lines that follow.

Zed changes the indentation only for new lines, pasted lines and lines with a
closing keyword. It does not format the file.

## Grammar

The grammar accepts each text that the lexer and the parser of `o7c` accept.
Where `o7c` rejects a construct with a semantic message (for example the
order of the declaration sections, or `ELSE` in `CASE`), the grammar accepts
it.

Notes:

- The external scanner (`src/scanner.c`) reads comments (nested; a comment
  without an end takes the rest of the file) and numbers (a number before
  `..` is an integer: `1..5`).
- Three pairs of constructs have the same syntax: `M.x` and `r.x`
  (`field_access`), `x(T)` and `f(a)` (`call_expression`), a call without
  parameters and a designator (`procedure_call`). The semantic tokens of the
  server give the exact kind.
- Each part of `IF`, `WHILE` and `CASE` contains the next part (field
  `alternative`) or the closing `END`. `indents.scm` needs this structure.

The generated files (`src/parser.c`, `src/grammar.json`,
`src/node-types.json`, `src/tree_sitter/`) are in the repository, because Zed
compiles `src/parser.c` and does not run the generator.

Commands (tree-sitter CLI 0.25 or later):

```sh
cd tree-sitter-oberon
tree-sitter generate --abi 14   # after a change of grammar.js
tree-sitter test                # test/corpus
tree-sitter parse --quiet --stat <files>.Mod
```

All 168 files in `tests/exec`, `tests/codegen`, `tests/lib`, `lib/Micro` and
`examples` of the compiler repository parse with no `ERROR` and no `MISSING`
node.

`extension.toml` refers to the grammar with a commit (`rev`) of this
repository and the sub-directory `path = "tree-sitter-oberon"`. A change of
the grammar thus needs two commits: the grammar, then the new `rev`. For
local work, `repository = "file:///<path>/zed-oberon"` is permitted. Do not
commit this value.

## License

MIT. See `LICENSE`.
