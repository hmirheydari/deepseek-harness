/**
 * Which element carries a block's direction.
 *
 * A text node's nearest parent is often only a wrapper — an inline `span` for
 * one token, or a `<code>`, `<strong>`, or `<a>` fragment. Marking that wrapper
 * would isolate a word without changing the line, which is the failure this walk
 * exists to prevent. The walk therefore climbs to the first ancestor that may
 * carry a direction and stops at the first element the application already
 * directed, because that element owns the decision.
 * @module
 */

/** The marker attribute this plugin writes beside `dir`. */
export const DIRECTION_ATTRIBUTE = 'data-dsh-bidi'

/** Elements whose content keeps its own left-to-right order. */
const OPAQUE: ReadonlySet<string> = new Set([
  'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE',
  'TEXTAREA', 'INPUT', 'SELECT', 'OPTION',
  'CODE', 'PRE', 'KBD', 'SAMP', 'VAR', 'TT',
  'SVG', 'CANVAS', 'IFRAME', 'VIDEO', 'AUDIO', 'IMG', 'MATH',
])

/** Inline text children that may stay inside a marked element; anything else makes it a container. */
const INLINE: ReadonlySet<string> = new Set([
  'A', 'B', 'STRONG', 'EM', 'I', 'SPAN', 'U', 'S', 'SMALL', 'MARK', 'BR', 'WBR',
  'TIME', 'CITE', 'Q', 'ABBR', 'BDI', 'SUB', 'SUP', 'DEL', 'INS', 'CODE', 'KBD', 'SAMP', 'VAR',
])

/** Table-cell roles that inherit their column's edge instead of choosing one. */
const CELL_ROLES: ReadonlySet<string> = new Set(['cell', 'columnheader', 'rowheader', 'gridcell'])

/**
 * Whether an element is a table cell, which inherits its column's edge instead of
 * choosing its own.
 * @param element - candidate element.
 * @returns true for `td`, `th`, and the table-cell ARIA roles.
 */
export function isTableCell(element: Element): boolean {
  if (element.tagName === 'TD' || element.tagName === 'TH') return true
  const role = element.getAttribute('role')
  return role !== null && CELL_ROLES.has(role)
}

/**
 * Whether an element may carry the direction for the text inside it: it must be
 * an HTML element the application has not given a `dir`, it must not be an
 * opaque or editable region, and it must not contain block-level, replaced, or
 * icon children, because marking those would reorder a layout row.
 *
 * A table is the exception. Its rows and cells are block children by definition,
 * yet the table is exactly the element that should own the decision: it aligns
 * whole columns, and a cell that decided alone would break the column wherever
 * one entry happens to be Latin.
 * @param element - candidate element.
 * @returns whether the element may carry a resolved direction.
 */
export function isMarkable(element: Element): boolean {
  if (element.namespaceURI !== 'http://www.w3.org/1999/xhtml') return false
  // A direction the application set stays authoritative; ours is re-derivable.
  if (element.hasAttribute('dir') && !element.hasAttribute(DIRECTION_ATTRIBUTE)) return false
  if ((element as HTMLElement).isContentEditable) return false
  if (OPAQUE.has(element.tagName)) return false
  if (element.tagName === 'TABLE') return true
  for (const child of element.children) {
    if (!INLINE.has(child.tagName)) return false
  }
  return true
}

/**
 * The element that should carry the direction for a text node.
 *
 * Table cells are skipped for a second reason: a cell's own text is frequently a
 * single Latin token (`SQLite`, `AGPL-3.0`, a version number). Deciding per cell
 * would align that one column entry left while its neighbours align right, so the
 * walk continues past the cell to the table that already decides the column's
 * edge.
 * @param node - a text node or element whose direction is being resolved.
 * @returns the markable ancestor, or null when none may be marked.
 */
export function markableOf(node: Node): Element | null {
  let element: Element | null = node.nodeType === Node.TEXT_NODE ? node.parentElement : node as Element
  while (element !== null) {
    if (element.hasAttribute('dir') && !element.hasAttribute(DIRECTION_ATTRIBUTE)) return null
    // A cell inherits the table's edge; it never decides it alone.
    if (isTableCell(element)) {
      element = element.parentElement
      continue
    }
    if (isMarkable(element)) return element
    if (element.tagName === 'BODY' || element.tagName === 'HTML') return null
    element = element.parentElement
  }
  return null
}
