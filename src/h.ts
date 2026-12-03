export type ChildNodeInput = Node | string | number | boolean | null | undefined
export type ChildInput = ChildNodeInput | ChildNodeInput[]
export type ElementAttrs = Record<string, string | number | boolean | null | undefined>

// Tiny DOM helper. Always uses textContent so third-party data is never parsed as HTML.
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: ElementAttrs,
  ...children: ChildInput[]
): HTMLElementTagNameMap[K]
export function h(
  tag: string,
  attrs?: ElementAttrs,
  ...children: ChildInput[]
): HTMLElement
export function h(
  tag: string,
  attrs: ElementAttrs = {},
  ...children: ChildInput[]
): HTMLElement {
  const el = document.createElement(tag)
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue
    if (key === 'href') {
      if (isSafeUrl(value)) el.setAttribute('href', value)
    } else {
      el.setAttribute(key, String(value))
    }
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue
    el.append(child instanceof Node ? child : document.createTextNode(String(child)))
  }
  return el
}

// Check if a URL is safe (http or https)
export function isSafeUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  try {
    const url = new URL(value, window.location.href)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

// Format a value as H:MM AM/PM
export function formatTime(value: string | number | Date | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}
