import {
  KoreElement,
  define,
  ensureId,
  resolveTrigger,
  openFloating,
  type FloatingHandle,
} from '../runtime.js'

/**
 * <kore-tooltip placement="top"> — shows `[data-kore-part=bubble]` (role=tooltip) on hover (150 ms)
 * or focus of the trigger; Escape hides it. The trigger is described by the bubble.
 */
export class KoreTooltip extends KoreElement {
  #handle?: FloatingHandle
  #timer?: ReturnType<typeof setTimeout>

  get bubble() {
    return this.getPart<HTMLElement>('bubble')
  }
  get trigger(): HTMLElement | null {
    return (
      resolveTrigger(this.getPart<HTMLElement>('trigger')) ??
      (Array.from(this.children).find((child) => child !== this.bubble) as
        HTMLElement | undefined) ??
      null
    )
  }

  protected setup(signal: AbortSignal) {
    const bubble = this.bubble
    const trigger = this.trigger
    if (!bubble || !trigger) return
    bubble.setAttribute('role', 'tooltip')
    const id = ensureId(bubble, 'kore-tooltip')
    const describedBy = (trigger.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter(Boolean)
    if (!describedBy.includes(id))
      trigger.setAttribute('aria-describedby', [...describedBy, id].join(' '))

    trigger.addEventListener(
      'pointerenter',
      (event) => {
        if (event.pointerType === 'touch') return
        clearTimeout(this.#timer)
        this.#timer = setTimeout(() => this.show(), Number(this.getAttribute('delay') ?? 150))
      },
      { signal }
    )
    trigger.addEventListener('pointerleave', () => this.hide(), { signal })
    this.addEventListener(
      'focusin',
      () => {
        clearTimeout(this.#timer)
        this.show()
      },
      { signal }
    )
    this.addEventListener('focusout', () => this.hide(), { signal })
    trigger.addEventListener('pointerdown', () => this.hide(), { signal })
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape' && this.#handle) {
          this.hide()
        }
      },
      { signal }
    )
  }

  protected teardown() {
    this.hide()
  }

  show() {
    const bubble = this.bubble
    const trigger = this.trigger
    if (!bubble || !trigger || this.#handle) return
    this.#handle = openFloating(bubble, trigger, {
      placement: this.getAttribute('placement') ?? 'top',
      offset: 8,
    })
    this.setAttribute('data-kore-open', '')
  }

  hide() {
    clearTimeout(this.#timer)
    if (!this.#handle) return
    this.#handle.close()
    this.#handle = undefined
    this.removeAttribute('data-kore-open')
  }
}

define('kore-tooltip', KoreTooltip)
