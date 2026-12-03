/** The direction rule: which text needs a right-to-left base direction, and which does not. */
import { describe, expect, it } from 'vitest'
import { isPersianWord, resolveDirection, withoutQuotedRuns } from '../src/client/direction.ts'

describe('resolveDirection', () => {
  it('reads a Persian sentence as right-to-left', () => {
    expect(resolveDirection('این فایل را باز کن.')).toBe('rtl')
  })

  it('leaves an English sentence alone', () => {
    expect(resolveDirection('Open the file and run the tests.')).toBeNull()
  })

  it('reads mixed prose as Persian however many English words it quotes', () => {
    // The Latin letters outnumber the Persian ones; length is not language.
    expect(resolveDirection('merge یا rebase انجام نشد')).toBe('rtl')
  })

  it('keeps a sentence whose first token is a path right-to-left', () => {
    expect(resolveDirection('origin/task/T-162-console-rebuild شاخهٔ اصلی دست‌نخورده ماند')).toBe('rtl')
  })

  it('keeps a sentence that opens with an identifier right-to-left', () => {
    expect(resolveDirection('RATE_LIMIT شما به سقف رسیده‌اید')).toBe('rtl')
  })

  it('leaves a stray Persian letter in an English sentence left-to-right', () => {
    expect(resolveDirection('The quick brown fox jumps over the lazy dog ب')).toBeNull()
  })

  it('does not count an identifier as the sentence language', () => {
    expect(resolveDirection('minimum_discount_not_met and d649891')).toBeNull()
  })

  it('does not let a quoted Persian word decide an English sentence', () => {
    expect(resolveDirection('this word "به" is a farsi word meaning "to"')).toBeNull()
  })

  it('lets unquoted Persian words decide a sentence that also quotes English', () => {
    expect(resolveDirection('این کلمه "to" در انگلیسی معنی "به" می دهد')).toBe('rtl')
  })

  it('ignores Persian digits, which are numbers rather than words', () => {
    expect(resolveDirection('build ۱۲۳ failed')).toBeNull()
  })

  it('returns null for empty text', () => {
    expect(resolveDirection('')).toBeNull()
  })
})

describe('withoutQuotedRuns', () => {
  it('removes a double-quoted run', () => {
    expect(withoutQuotedRuns('say "hello world" now')).toBe('say   now')
  })

  it('removes a guillemet-quoted run', () => {
    expect(withoutQuotedRuns('«سلام»')).toBe(' ')
  })

  it('keeps an apostrophe between two letters', () => {
    expect(withoutQuotedRuns("don't stop")).toBe("don't stop")
  })

  it('keeps the opening mark of an unmatched quotation', () => {
    expect(withoutQuotedRuns('an "unclosed quote')).toBe('an "unclosed quote')
  })
})

describe('isPersianWord', () => {
  it('accepts an ordinary Persian word', () => {
    expect(isPersianWord('می‌خواهم')).toBe(true)
  })

  it('rejects a single Persian letter', () => {
    expect(isPersianWord('ب')).toBe(false)
  })

  it('rejects a Persian minority inside a Latin token', () => {
    expect(isPersianWord('abcabcب')).toBe(false)
  })
})
