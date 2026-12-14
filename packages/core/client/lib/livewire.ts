/**
 * Livewire integration: keeps browser-side state through a morph.
 *
 * Livewire updates a component by morphing its DOM into the HTML the server sends back. That HTML doesn't know
 * what happened in the browser since the last render, so without this:
 *
 * - an overlay opened in the browser (dialog, drawer, popover, menu…) lost its `open` attribute and closed, e.g.
 *   when a `wire:model.live` field inside a dialog changed;
 * - parts an element draws itself (the hour / minute segments of a date or time field) went back to the
 *   server's placeholders. Their value still reaches the element through its `value` attribute;
 * - an open floating panel lost what the browser gave it (top layer, position) and went back to `hidden`, and
 *   triggers lost the ids and `aria-*` links set up in the browser.
 *
 * To close an overlay from the server, dispatch `izzy:dialog-close` (or let the user close it), don't stop
 * rendering its `open` prop.
 */
interface MorphUpdating {
  el: Node
  toEl: Node
  skip: () => void
}

interface LivewireLike {
  hook(name: 'morph.updating', callback: (payload: MorphUpdating) => void): void
}

const KEY = Symbol.for('izzy.livewire')

/** Attributes the browser side adds to an element; the server never renders them. */
const LINKS = ['id', 'aria-controls', 'aria-haspopup', 'aria-describedby', 'aria-labelledby']
/** What `openFloating()` gives a panel while it is open. */
const FLOATING = ['data-izzy-floating', 'data-izzy-side', 'popover', 'style']

export function keepClientState({ el, toEl, skip }: MorphUpdating): void {
  if (!(el instanceof Element) || !(toEl instanceof Element)) return
  if (el.hasAttribute('data-izzy-segment')) return skip()
  if (el.closest('[data-izzy]')) {
    for (const name of LINKS) keepAttribute(el, toEl, name)
    // A trigger keeps saying its overlay is open while the overlay stays open
    const expanded = el.getAttribute('aria-expanded')
    if (
      expanded !== null &&
      (!toEl.hasAttribute('aria-expanded') || (expanded === 'true' && el.closest('[open]')))
    )
      toEl.setAttribute('aria-expanded', expanded)
  }
  if (el.hasAttribute('data-izzy-floating')) {
    for (const name of FLOATING) {
      const value = el.getAttribute(name)
      if (value !== null) toEl.setAttribute(name, value)
    }
    toEl.removeAttribute('hidden')
  }
  if (
    el.hasAttribute('open') &&
    !toEl.hasAttribute('open') &&
    (el.localName.startsWith('izzy-') || el.hasAttribute('data-izzy-part'))
  ) {
    toEl.setAttribute('open', el.getAttribute('open') ?? '')
  }
}

function keepAttribute(el: Element, toEl: Element, name: string): void {
  const value = el.getAttribute(name)
  if (value !== null && !toEl.hasAttribute(name)) toEl.setAttribute(name, value)
}

/** Registers the morph hook once, now if Livewire is already loaded, otherwise when it initialises. */
export function installLivewire(): void {
  const w = window as any
  if (w[KEY]) return
  w[KEY] = true
  const register = () =>
    (w.Livewire as LivewireLike | undefined)?.hook('morph.updating', keepClientState)
  if (w.Livewire?.hook) register()
  else document.addEventListener('livewire:init', register, { once: true })
}
