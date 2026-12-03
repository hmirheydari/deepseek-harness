/**
 * Authored-prose base direction for right-to-left scripts.
 *
 * A Persian, Arabic, or Hebrew sentence inside this left-to-right application has
 * no base direction of its own, so the bidirectional algorithm resolves its
 * trailing punctuation against the paragraph end and the full stop is drawn at
 * the edge where the sentence visually starts. This plugin gives each prose block
 * a direction resolved from the words it uses, and leaves the interface direction
 * — its layout, panels, and every offset — untouched.
 *
 * The decision is delegated to {@link resolveDirection}; this module owns the DOM
 * contract: which element carries a mark, when the mark is released, and how the
 * stylesheet follows the plugin lifetime.
 * @module
 */

import type { Context } from '@deepseek-ai/cordis'
import { resolveDirection } from './direction.ts'
import { directionStyles } from './direction-styles.ts'
import { DIRECTION_ATTRIBUTE, markableOf } from './markable.ts'

/** Root attribute that scopes the stylesheet to this plugin's own marks. */
const ROOT_ATTRIBUTE = 'data-dsh-bidi'

/**
 * Install the direction sweep for the plugin lifetime.
 * @param ctx - owning plugin context; disposal removes every mark and the stylesheet.
 */
export function installDirectionMarks(ctx: Context): void {
  if (typeof document === 'undefined') return
  ctx.effect(() => {
    const root = document.documentElement
    /** Elements this plugin marked; disposal removes exactly these. */
    const marked = new Set<Element>()
    /** Text of the last decision per marked element. */
    const decided = new WeakMap<Element, string>()

    /**
     * Resolve and apply one element's direction.
     * @param element - a markable element whose own text content decides.
     */
    const decide = (element: Element): void => {
      const text = element.textContent ?? ''
      // Streaming appends to one text node, so the direction chosen from the first
      // words can be wrong once the rest of the sentence arrives; an unchanged
      // string is the only safe reason to skip the recount.
      if (decided.get(element) === text) return
      decided.set(element, text)
      const direction = resolveDirection(text)
      if (direction === null) {
        if (marked.delete(element)) {
          element.removeAttribute('dir')
          element.removeAttribute(DIRECTION_ATTRIBUTE)
        }
        return
      }
      marked.add(element)
      if (element.getAttribute('dir') !== direction) element.setAttribute('dir', direction)
      element.setAttribute(DIRECTION_ATTRIBUTE, '')
    }

    /**
     * Resolve a text node's direction on the element that owns the line.
     * @param node - a text node whose markable ancestor decides.
     */
    const markFromText = (node: Node): void => {
      const target = markableOf(node)
      if (target !== null) decide(target)
    }

    /**
     * Resolve the direction for one inserted or pre-existing subtree.
     * @param node - the node whose subtree is swept.
     */
    const sweep = (node: Node | null): void => {
      if (node === null) return
      if (node.nodeType === Node.TEXT_NODE) {
        markFromText(node)
        return
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return
      // A subtree's text belongs to its nearest markable ancestor, so one decision
      // covers the whole run instead of isolating fragments.
      const target = markableOf(node)
      if (target !== null) decide(target)
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)
      for (let child = walker.nextNode(); child !== null; child = walker.nextNode()) {
        if (child.nodeType === Node.TEXT_NODE) markFromText(child)
      }
    }

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === 'characterData') {
          markFromText(record.target)
          continue
        }
        for (const added of record.addedNodes) sweep(added)
      }
    })

    const sheet = document.createElement('style')
    sheet.setAttribute('data-plugin', '@deepseek-ai/dsh-client-ui-bidi')
    sheet.textContent = directionStyles(`html[${ROOT_ATTRIBUTE}]`)
    root.setAttribute(ROOT_ATTRIBUTE, '')
    document.head.append(sheet)

    // A very early activation can precede the body, so the sweep waits for the
    // parsed document instead of throwing.
    const start = (): void => {
      if (document.body === null) return
      sweep(document.body)
      observer.observe(document.body, { childList: true, subtree: true, characterData: true })
    }
    if (document.body !== null) start()
    else document.addEventListener('DOMContentLoaded', start, { once: true })

    return () => {
      document.removeEventListener('DOMContentLoaded', start)
      observer.disconnect()
      for (const element of marked) {
        element.removeAttribute('dir')
        element.removeAttribute(DIRECTION_ATTRIBUTE)
      }
      marked.clear()
      sheet.remove()
      root.removeAttribute(ROOT_ATTRIBUTE)
    }
  }, 'ui-bidi: per-block direction and stylesheet')
}

/**
 * Browser plugin body.
 * @param ctx - client plugin context.
 */
export function apply(ctx: Context): void {
  installDirectionMarks(ctx)
}
