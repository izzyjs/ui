/**
 * Livewire integration: keeps browser-side state through a morph.
 *
 * Livewire updates a component by morphing its DOM into the HTML the server sends back. That HTML doesn't know
 * what happened in the browser since the last render, so without this:
 *
 * - an overlay opened in the browser (dialog, drawer, popover, menu…) lost its `open` attribute and closed, e.g.
 *   when a `wire:model.live` field inside a dialog changed;
 * - parts an element draws itself (the hour / minute segments of a date or time field) went back to the
 *   server's placeholders. Their value still reaches the element through its `value` attribute.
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

export function keepClientState({ el, toEl, skip }: MorphUpdating): void {
  if (!(el instanceof Element) || !(toEl instanceof Element)) return
  if (el.hasAttribute('data-izzy-segment')) return skip()
  if (
    el.hasAttribute('open') &&
    !toEl.hasAttribute('open') &&
    (el.localName.startsWith('izzy-') || el.hasAttribute('data-izzy-part'))
  ) {
    toEl.setAttribute('open', el.getAttribute('open') ?? '')
  }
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
