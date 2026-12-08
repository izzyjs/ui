import {
  KoreElement,
  define,
  ensureId,
  resolveTrigger,
  focusables,
  openFloating,
  type FloatingHandle,
} from '../runtime.js'

/**
 * <kore-popover placement="bottom-center"> — non-modal disclosure panel anchored to its trigger.
 * Parts: trigger, panel, close (optional).
 */
export class KorePopover extends KoreElement {
  static get observedAttributes() {
    return ['open']
  }

  #handle?: FloatingHandle
  #syncing = false

  get trigger() {
    return resolveTrigger(this.getPart<HTMLElement>('trigger'))
  }
  get panel() {
    return this.getPart<HTMLElement>('panel')
  }
  get isOpen() {
    return Boolean(this.#handle)
  }

  protected setup(signal: AbortSignal) {
    const trigger = this.trigger
    const panel = this.panel
    if (trigger && panel) {
      trigger.setAttribute('aria-controls', ensureId(panel, 'kore-popover'))
      if (!trigger.hasAttribute('aria-expanded')) trigger.setAttribute('aria-expanded', 'false')
    }
    trigger?.addEventListener('click', () => (this.isOpen ? this.hide(false) : this.show()), {
      signal,
    })
    this.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape' && this.isOpen) {
          event.preventDefault()
          event.stopPropagation()
          this.hide(true)
        }
      },
      { signal }
    )
    this.addEventListener(
      'click',
      (event) => {
        if ((event.target as Element).closest('[data-kore-part="close"]')) this.hide(true)
      },
      { signal }
    )
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (this.isOpen && !this.contains(event.target as Node)) this.hide(false)
      },
      { signal, capture: true }
    )
    this.addEventListener(
      'focusout',
      (event) => {
        const next = event.relatedTarget as Node | null
        if (this.isOpen && next && !this.contains(next)) this.hide(false)
      },
      { signal }
    )
    if (this.hasAttribute('open')) queueMicrotask(() => this.show(false))
  }

  protected teardown() {
    this.#handle?.close()
    this.#handle = undefined
  }

  attributeChangedCallback(_name: string, oldValue: string | null, newValue: string | null) {
    if (this.#syncing || oldValue === newValue || !this.isConnected) return
    if (newValue !== null) this.show(false)
    else this.hide(false)
  }

  show(focus = true) {
    const panel = this.panel
    const trigger = this.trigger
    if (!panel || !trigger || this.isOpen) return
    this.#handle = openFloating(panel, trigger, {
      placement: this.getAttribute('placement') ?? 'bottom-center',
      offset: 8,
    })
    trigger.setAttribute('aria-expanded', 'true')
    this.reflect(true)
    if (focus) {
      const first = focusables(panel)[0]
      if (first) first.focus()
    }
    this.emit('kore:open')
  }

  hide(focusTrigger: boolean) {
    if (!this.#handle) return
    this.#handle.close()
    this.#handle = undefined
    this.trigger?.setAttribute('aria-expanded', 'false')
    this.reflect(false)
    if (focusTrigger) this.trigger?.focus()
    this.emit('kore:close')
  }

  protected reflect(open: boolean) {
    this.#syncing = true
    this.toggleAttribute('open', open)
    this.#syncing = false
  }
}

define('kore-popover', KorePopover)
