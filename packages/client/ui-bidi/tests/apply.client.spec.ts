// @vitest-environment jsdom
/**
 * The DOM contract: which element carries the mark, when the mark is released,
 * and that disposal leaves the document as it was found.
 */
import { Context } from '@deepseek-ai/cordis'
import { afterEach, describe, expect, it } from 'vitest'
import { apply } from '../src/client/index.ts'

const MARK = 'data-dsh-bidi'

/** Mount the plugin on a fresh document body and return its disposer. */
async function mount(html: string): Promise<() => Promise<void>> {
  document.body.innerHTML = html
  const ctx = new Context()
  await ctx.plugin({ apply, inject: [] }).await()
  return async () => { await ctx.fiber.dispose() }
}

/** Let the mutation observer run. */
async function settle(): Promise<void> {
  await new Promise((resolve) => { setTimeout(resolve, 0) })
}

afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.removeAttribute(MARK)
})

describe('ui-bidi direction marks', () => {
  it('marks a paragraph that uses a Persian word', async () => {
    const dispose = await mount('<p>این فایل را باز کن.</p>')
    await settle()
    const paragraph = document.querySelector('p')
    expect(paragraph?.getAttribute('dir')).toBe('rtl')
    expect(paragraph?.hasAttribute(MARK)).toBe(true)
    await dispose()
  })

  it('leaves an English paragraph unmarked', async () => {
    const dispose = await mount('<p>Open the file.</p>')
    await settle()
    expect(document.querySelector('p')?.hasAttribute('dir')).toBe(false)
    await dispose()
  })

  it('marks the block that owns the line, not the inline wrapper', async () => {
    const dispose = await mount('<p>متن <code>npm run build</code> را اجرا کن</p>')
    await settle()
    const paragraph = document.querySelector('p')
    expect(paragraph?.getAttribute('dir')).toBe('rtl')
    expect(document.querySelector('code')?.hasAttribute('dir')).toBe(false)
    await dispose()
  })

  it('lets a table decide its columns instead of each cell', async () => {
    const dispose = await mount('<table><tbody><tr><td>SQLite</td><td>پایگاه داده</td></tr></tbody></table>')
    await settle()
    expect(document.querySelector('table')?.getAttribute('dir')).toBe('rtl')
    expect(document.querySelector('td')?.hasAttribute('dir')).toBe(false)
    await dispose()
  })

  it('leaves an element the application already directed alone', async () => {
    const dispose = await mount('<p dir="ltr">این متن را باز کن</p>')
    await settle()
    expect(document.querySelector('p')?.getAttribute('dir')).toBe('ltr')
    await dispose()
  })

  it('re-decides as streamed text arrives', async () => {
    const dispose = await mount('<p>npm</p>')
    await settle()
    expect(document.querySelector('p')?.hasAttribute('dir')).toBe(false)
    const paragraph = document.querySelector('p') as HTMLParagraphElement
    paragraph.textContent = 'npm را اجرا کن'
    await settle()
    expect(paragraph.getAttribute('dir')).toBe('rtl')
    await dispose()
  })

  it('releases the mark when the Persian text is gone', async () => {
    const dispose = await mount('<p>این فایل را باز کن</p>')
    await settle()
    const paragraph = document.querySelector('p') as HTMLParagraphElement
    expect(paragraph.getAttribute('dir')).toBe('rtl')
    paragraph.textContent = 'open the file'
    await settle()
    expect(paragraph.hasAttribute('dir')).toBe(false)
    expect(paragraph.hasAttribute(MARK)).toBe(false)
    await dispose()
  })

  it('removes every mark and the stylesheet on disposal', async () => {
    const dispose = await mount('<p>این فایل را باز کن</p><p>متن دوم</p>')
    await settle()
    expect(document.querySelectorAll(`[${MARK}]`).length).toBeGreaterThan(0)
    await dispose()
    expect(document.querySelectorAll('[dir]').length).toBe(0)
    expect(document.querySelectorAll('style[data-plugin]').length).toBe(0)
    expect(document.documentElement.hasAttribute(MARK)).toBe(false)
  })
})
