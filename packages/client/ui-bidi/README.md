---
description: "Authored-prose base direction for right-to-left scripts in the dsh web client: per-block resolution from the words a block uses, code and quoted runs excluded, interface direction untouched."
kind: "package-reference"
---

# @deepseek-ai/dsh-client-ui-bidi

## Summary

`dsh-client-ui-bidi` gives a prose block the base direction its own text needs. A Persian, Arabic, or Hebrew sentence inside this left-to-right application otherwise inherits the shell's direction, so the bidirectional algorithm resolves its trailing punctuation against the paragraph end and the full stop is drawn at the edge where the sentence visually starts. The plugin marks the blocks that use a Persian word with `dir` and a stylesheet, and it never changes the interface direction: the shell, its panels, and every layout offset stay left-to-right. It is off until a composition mounts it.

## Table of Contents

- [Use this package](#use-this-package)
- [Understand the implementation](#understand-the-implementation)
- [Model Experience](#model-experience)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)

-----

<a id="use-this-package"></a>
## Use this package

Mount `@deepseek-ai/dsh-client-ui-bidi` to render authored prose correctly when users write in a right-to-left script. It has no settings and no service: the browser half sweeps the document, watches for inserted text and streamed replies, and removes every mark and its stylesheet when the plugin unloads.

### What a reader sees

A Persian sentence keeps its full stop at the end of the sentence, its columns align on the right, and a Persian block inside an otherwise English answer reads in its own direction. English prose renders exactly as before. Inline code, math, and terminal output stay left-to-right wherever they appear.

### When a block is right-to-left

A block is right-to-left when it **uses** a Persian word. Quoted runs are mentions rather than use, so `this word "به" is a farsi word` stays left-to-right while `این کلمه "to" در انگلیسی معنی "به" می دهد` reads right-to-left. Code, paths, identifiers, and numbers are not words of the sentence, so `origin/task/T-162-console-rebuild شاخهٔ اصلی دست‌نخورده ماند` and `RATE_LIMIT شما به سقف رسیده‌اید` both read right-to-left. A single Persian letter inside an English sentence does not change its language.

-----

<a id="understand-the-implementation"></a>
## Understand the implementation

Two rules that look right and are not:

- **Counting letters or words** reads `merge یا rebase انجام نشد` as English, because its Latin letters outnumber its Persian ones.
- **`unicode-bidi: plaintext` and `dir="auto"`** both resolve a paragraph from its first strong character (UAX #9 P2/P3), so a sentence that opens with a path or an identifier mirrors.

The plugin resolves the direction itself and writes it on the block. The stylesheet isolates a marked block so a Latin run inside Persian prose cannot move the punctuation around it, and it keeps code, math, and terminals in their own left-to-right order. Writing surfaces are the one place the first-strong rule is correct — a draft has no earlier decision to keep — so text fields use `unicode-bidi: plaintext` and follow what is being typed.

A table owns its columns: cells are skipped so that one Latin cell such as `AGPL` or a version number does not align left while its Persian neighbours align right.

<a id="model-experience"></a>
## Model Experience

### Token effect

None. The plugin adds no model-visible input, no prompt text, and no tool.

### KV Cache effect

None. The plugin does not change the request.

<a id="known-limitations-and-deferred-work"></a>
## Known Limitations and Deferred Work

- **This is a heuristic, not language identification.** Nothing here knows what language a sentence is written in; it infers one from the words present. Only an author-supplied `lang` attribute would be exact.
- **A Persian word inside an English error message makes that block right-to-left,** which follows from the rule above. Preferring English there would need a first-word rule, and that rule would mirror every Persian sentence that opens with an English verb.
- **One element holds one direction.** An element carrying both an English paragraph and a Persian one takes a single direction; separating them needs per-paragraph markup the plugin cannot add.
- **Persian glyphs use the system's Arabic-script fallback.** The package ships no font; a composition that wants a Persian-designed face sets it through `ui-theme`'s text font setting.
