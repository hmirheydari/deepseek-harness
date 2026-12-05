/**
 * The stylesheet this plugin installs.
 *
 * Four rules, each answering one failure:
 *
 * 1. A marked block aligns on its own edge. It is *not* `unicode-bidi:
 *    plaintext`: that value re-derives each paragraph's base direction from its
 *    first strong character — including a leading path or identifier — which is
 *    the mirroring this plugin exists to remove. Blocks inherit the direction
 *    resolved in {@link resolveDirection} instead.
 * 2. A marked block isolates its own text, so a Latin run inside Persian prose
 *    cannot move the punctuation around it.
 * 3. Code, math, and terminals keep their own left-to-right order.
 * 4. Writing surfaces resolve from what is being typed, which is the one place
 *    the first-strong rule is right: a draft has no earlier decision to keep.
 *
 * Alignment is deliberately not set per cell. A `text-align: start` on a cell
 * resolves from that cell's own direction, so one Latin cell — `AGPL` or a
 * version number — would align left while its Persian neighbours align right, and
 * the column would read ragged. Cells inherit the edge their table chose.
 *
 * That inherit rule excludes the elements this plugin marks itself. `:is()` takes
 * the specificity of its most specific argument, so it outweighs the marked rule
 * below; without the exclusion a marked heading would inherit the surrounding
 * left edge and never reach its own `start`. A marked element already chose its
 * edge, so it must not be told to inherit one. Table cells are never marked — the
 * walk skips them — so excluding marked elements leaves columns as intended.
 * @module
 */

/** The marker attribute the rules key on; written by this plugin on each decided block. */
const MARK = 'data-dsh-bidi'

/**
 * Compose the stylesheet text.
 * @param selector - the marker selector, `html[data-dsh-bidi]`.
 * @returns CSS scoped to this plugin's own marks.
 */
export function directionStyles(selector: string): string {
  return `
${selector} :is(p, li, dt, dd, blockquote, figcaption, caption, summary,
    td, th, h1, h2, h3, h4, h5, h6,
    [role='paragraph'], [role='heading'], [role='listitem'],
    [role='cell'], [role='columnheader'], [role='rowheader']):not([${MARK}]) {
  text-align: inherit;
}

${selector} :where([${MARK}][dir='rtl']) {
  direction: rtl;
  text-align: start;
}

${selector} :where([${MARK}][dir='ltr']) {
  text-align: start;
}

${selector} [${MARK}] {
  unicode-bidi: isolate;
}

${selector} :is(code, kbd, samp, var, tt, pre,
    .katex, .xterm, .xterm-screen, .xterm-rows, .monaco-editor) {
  direction: ltr;
  unicode-bidi: isolate;
}

${selector} :is(textarea, [role='textbox'],
    [contenteditable]:not([contenteditable='false']),
    input:not([type='checkbox']):not([type='radio']):not([type='range']):not([type='color']):not([type='file'])) {
  unicode-bidi: plaintext;
  text-align: start;
}

${selector} :is([role='textbox'], [contenteditable]) :is(pre, code) {
  direction: ltr;
  unicode-bidi: isolate;
}
`
}
