// @vitest-environment jsdom
/**
 * The alignment consequence of the installed stylesheet.
 *
 * A mark alone does not align text: the marked block must reach its own `start`
 * edge. These cases read the computed style so a future selector change that
 * loses the cascade again fails here instead of in the browser.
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

describe('ui-bidi alignment', () => {
  it('aligns a one-word Persian heading to its own right edge', async () => {
    // The surrounding application is left-to-right; a heading that inherited
    // that edge would draw a single right-to-left word on the left.
    const dispose = await mount('<div style="text-align: left"><h2>رایگان</h2></div>')
    await settle()
    const heading = document.querySelector('h2') as HTMLHeadingElement
    expect(heading.getAttribute('dir')).toBe('rtl')
    expect(getComputedStyle(heading).textAlign).toBe('start')
    await dispose()
  })

  it('aligns a Persian paragraph to its own right edge', async () => {
    const dispose = await mount('<div style="text-align: left"><p>این فایل را باز کن.</p></div>')
    await settle()
    const paragraph = document.querySelector('p') as HTMLParagraphElement
    expect(getComputedStyle(paragraph).textAlign).toBe('start')
    await dispose()
  })

  it('leaves an unmarked block on the edge its container chose', async () => {
    const dispose = await mount('<div style="text-align: left"><p>Open the file.</p></div>')
    await settle()
    const paragraph = document.querySelector('p') as HTMLParagraphElement
    expect(paragraph.hasAttribute(MARK)).toBe(false)
    expect(getComputedStyle(paragraph).textAlign).toBe('left')
    await dispose()
  })

  it('keeps every cell of one table on the same edge', async () => {
    // A Persian cell and a Latin cell share a column; deciding each cell alone
    // would align them to opposite edges and the column would read ragged.
    const dispose = await mount(
      '<div style="text-align: left"><table><tbody><tr>'
      + '<td>پایگاه</td><td>SQLite</td><td>AGPL-3.0</td>'
      + '</tr></tbody></table></div>',
    )
    await settle()
    const cells = [...document.querySelectorAll('td')]
    expect(cells).toHaveLength(3)
    const edges = new Set(cells.map(cell => getComputedStyle(cell).textAlign))
    expect(edges.size).toBe(1)
    await dispose()
  })
})
