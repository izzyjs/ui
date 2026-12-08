/**
 * Injects a stylesheet once per document (keyed), inside `@layer base` so Tailwind utilities on the
 * element still win. Used by elements that need a few rules Tailwind classes cannot express
 * (pseudo-elements of native inputs, `:has()` states…) without asking apps to import extra CSS.
 */
export function adoptStyles(key: string, css: string, root?: Document): HTMLStyleElement | null {
  root ??= typeof document === 'undefined' ? undefined : document
  if (!root || !root.head) return null
  const existing = root.head.querySelector<HTMLStyleElement>(
    `style[data-kore-styles="${key.replace(/["\\]/g, '')}"]`
  )
  if (existing) return existing
  const style = root.createElement('style')
  style.setAttribute('data-kore-styles', key)
  style.textContent = `@layer base {\n${css}\n}`
  root.head.append(style)
  return style
}
