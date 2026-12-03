/**
 * Which script a text uses, and therefore which base direction its block needs.
 *
 * A right-to-left block is not chosen by counting letters or by reading the
 * first strong character. Counting fails on the text this module exists for — a
 * Persian sentence about code quotes Latin identifiers longer than its Persian
 * words — and the Unicode first-strong rule (UAX #9 P2/P3, and `dir="auto"`)
 * fails whenever the sentence opens with a path, an identifier, or a number.
 *
 * The rule here is: a text is right-to-left when it **uses** a Persian word.
 * @module
 */

/**
 * Every letter of a Persian, Arabic, or Hebrew word. Arabic-Indic digits are
 * excluded: they sit inside the same Unicode blocks but are numbers, weak for
 * bidirectional ordering, and never vote on the language of a sentence.
 */
const RTL_LETTERS = /(?![\u0660-\u0669\u06F0-\u06F9])[\u0590-\u08FF\uFB1D-\uFDFD\uFE70-\uFEFC]/gu

/** Every letter of a Latin-script word, including the accented ranges Persian prose mixes with. */
const LTR_LETTERS = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF]/gu

/** Any letter of either script, used only to tell an apostrophe from a quotation mark. */
const ANY_LETTER = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF\u0590-\u08FF\uFB1D-\uFDFD\uFE70-\uFEFC]/u

/**
 * Characters that mark a token as code rather than natural language: a number,
 * path, identifier, URL, or expression. Such a token is written in whatever
 * script its letters happen to be, but it is not the language the sentence is
 * in, so it must not vote on that sentence's direction.
 *
 * ZWNJ (U+200C) and the hyphen are absent on purpose: they spell ordinary
 * Persian words such as `می‌خواهم` and ordinary English compounds such as
 * `force-push`.
 */
const CODE_TOKEN = /[0-9/\\_=+<>{}[\]()|~^@#$%&*]/u

/** Punctuation trimmed from both ends of a token before it is judged. */
const EDGE_PUNCTUATION = /^[\s.,;:!?…«»"'`()[\]{}<>،؛]+|[\s.,;:!?…«»"'`()[\]{}<>،؛]+$/gu

/**
 * Opening mark to its closer. A quoted run is a *mention* of a word rather than
 * *use* of it, so it does not set the language of the sentence around it.
 *
 * Single quotes cover two unrelated jobs — quoting a word, and the apostrophe in
 * `don't` or `it's`. {@link withoutQuotedRuns} separates them by position: a mark
 * sitting directly between two letters is an apostrophe and stays in the text.
 */
const QUOTE_PAIRS: Readonly<Record<string, string>> = {
  '"': '"',
  '\u201c': '\u201d',
  '\u201d': '\u201d',
  '«': '»',
  '\u00bb': '\u00bb',
  '`': '`',
  "'": "'",
  '\u2018': '\u2019',
  '\u2019': '\u2019',
}

/** Resolved base direction of one block. */
export type ProseDirection = 'rtl' | 'ltr'

/**
 * @param char - one character, possibly absent at an edge of the text.
 * @returns whether the character is a letter of either script.
 */
function isLetter(char: string | undefined): boolean {
  return char !== undefined && ANY_LETTER.test(char)
}

/**
 * Replace every quoted run with a space, leaving the rest of the text untouched.
 * An unmatched opening mark is left as literal text rather than swallowing the
 * remainder of the sentence, and a mark between two letters is an apostrophe.
 * @param text - the block's own text content.
 * @returns the text with quoted runs removed.
 */
export function withoutQuotedRuns(text: string): string {
  let kept = ''
  let index = 0
  while (index < text.length) {
    const opener = text[index] as string
    const closer = QUOTE_PAIRS[opener]
    if (closer === undefined) {
      kept += opener
      index += 1
      continue
    }
    const before = text[index - 1]
    const after = text[index + 1]
    // `don't`, `it's`, `John's`: a mark between letters names no quotation.
    if (isLetter(before) && isLetter(after)) {
      kept += opener
      index += 1
      continue
    }
    let end = index + 1
    while (end < text.length && text[end] !== closer) end += 1
    if (end >= text.length) {
      kept += opener
      index += 1
      continue
    }
    kept += ' '
    index = end + 1
  }
  return kept
}

/**
 * Whether a token is a Persian word rather than a Latin word carrying a stray
 * Persian letter.
 * @param bare - the token with edge punctuation removed.
 * @returns true when the token counts as a Persian word.
 */
export function isPersianWord(bare: string): boolean {
  const persian = bare.match(RTL_LETTERS)
  if (persian === null || persian.length < 2) return false
  const latin = bare.match(LTR_LETTERS)
  return latin === null || persian.length >= latin.length
}

/**
 * Resolve the base direction a block's text needs.
 *
 * A sentence carrying a Persian word and English words is Persian prose quoting
 * English, so it reads right-to-left however many of its words are English.
 * A single Persian letter inside an English sentence is a typo, a symbol, or an
 * identifier, not a change of language, which {@link isPersianWord} excludes by
 * requiring two Persian letters and a Persian majority.
 *
 * Code, paths, identifiers, and numbers are skipped: they spell their letters in
 * some script but are not words of the sentence, so a leading path never decides
 * the language. Quoted runs are removed first for the same reason one level up —
 * a word inside quotation marks is named, not spoken.
 *
 * A text with no Persian word returns `null` rather than `'ltr'`: the document is
 * left-to-right, so “no Persian word” already means left-to-right, and marking it
 * would add churn to every English block.
 * @param text - the block's own text content.
 * @returns `'rtl'` when the text uses a Persian word, or `null` to leave it alone.
 */
export function resolveDirection(text: string): ProseDirection | null {
  for (const token of withoutQuotedRuns(text).split(/\s+/u)) {
    const bare = token.replace(EDGE_PUNCTUATION, '')
    if (bare === '' || CODE_TOKEN.test(bare)) continue
    if (isPersianWord(bare)) return 'rtl'
  }
  return null
}
