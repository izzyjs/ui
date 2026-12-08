/**
 * Shows a panel in the top layer (popover="manual" when supported, `position: fixed`
 * otherwise) and keeps it attached to its anchor while scrolling / resizing.
 */
import { computePosition, type Rect } from './position.js'

const supportsPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype

export interface FloatingHandle {
  update(): void
  close(): void
}

export interface FloatingOptions {
  placement?: string | null
  offset?: number
  /** Match the anchor width (min-width) — used by selects / comboboxes. */
  matchWidth?: boolean
  /** Virtual anchor (e.g. pointer position for context menus). */
  point?: { x: number; y: number }
}

export function openFloating(
  panel: HTMLElement,
  anchor: Element,
  options: FloatingOptions = {}
): FloatingHandle {
  panel.setAttribute('data-izzy-floating', '')
  panel.removeAttribute('hidden')
  if (supportsPopover) {
    if (!panel.hasAttribute('popover')) panel.setAttribute('popover', 'manual')
    try {
      if (!panel.matches(':popover-open')) panel.showPopover()
    } catch {
      /* already open or detached */
    }
  } else {
    panel.style.zIndex = '60'
  }

  let frame = 0
  const update = () => {
    if (!panel.isConnected) return
    const rect: Rect = options.point
      ? { x: options.point.x, y: options.point.y, width: 0, height: 0 }
      : anchor.getBoundingClientRect()
    if (options.matchWidth) panel.style.minWidth = `${Math.round(rect.width)}px`
    const size = { width: panel.offsetWidth, height: panel.offsetHeight }
    const viewport = { width: document.documentElement.clientWidth, height: window.innerHeight }
    const rtl = getComputedStyle(anchor).direction === 'rtl'
    const result = computePosition(rect, size, viewport, {
      placement: options.placement ?? 'bottom-start',
      offset: options.offset ?? (options.point ? 2 : 6),
      rtl,
    })
    panel.style.left = `${result.x}px`
    panel.style.top = `${result.y}px`
    panel.setAttribute('data-izzy-side', result.side)
    panel.style.transformOrigin =
      { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[result.side] + ' center'
  }
  const schedule = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(update)
  }
  update()
  window.addEventListener('scroll', schedule, true)
  window.addEventListener('resize', schedule)
  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null
  observer?.observe(panel)

  return {
    update,
    close() {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule, true)
      window.removeEventListener('resize', schedule)
      observer?.disconnect()
      if (supportsPopover && panel.hasAttribute('popover')) {
        try {
          if (panel.matches(':popover-open')) panel.hidePopover()
        } catch {
          /* ignore */
        }
      }
      panel.setAttribute('hidden', '')
    },
  }
}
