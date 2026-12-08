/**
 * Keyboard shortcut matching (`mod+k` = ⌘K on Apple platforms, Ctrl+K elsewhere).
 */
/** Parses `mod+k`, `ctrl+shift+p`… and tests a keyboard event against it. */
export function matchesShortcut(
  shortcut: string,
  event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>,
  mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
) {
  const parts = shortcut
    .toLowerCase()
    .split('+')
    .map((part) => part.trim())
  const key = parts.pop()
  if (!key || event.key.toLowerCase() !== key) return false
  const want = {
    ctrl: parts.includes('ctrl') || (!mac && parts.includes('mod')),
    meta: parts.includes('meta') || parts.includes('cmd') || (mac && parts.includes('mod')),
    shift: parts.includes('shift'),
    alt: parts.includes('alt') || parts.includes('option'),
  }
  return (
    event.ctrlKey === want.ctrl &&
    event.metaKey === want.meta &&
    event.shiftKey === want.shift &&
    event.altKey === want.alt
  )
}
