import { KoreElement, define, prefersReducedMotion } from '../runtime.js'

/**
 * <kore-accordion type="single|multiple"> managing child `<details data-kore-part="item">` elements
 * (`<summary data-kore-part="summary">` + `[data-kore-part=content]`). Animates height.
 */
export class KoreAccordion extends KoreElement {
  #animations = new WeakMap<HTMLDetailsElement, Animation>()

  get single() {
    return this.getAttribute('type') !== 'multiple'
  }

  items(): HTMLDetailsElement[] {
    return Array.from(this.querySelectorAll<HTMLDetailsElement>('details')).filter(
      (item) => item.closest('kore-accordion') === this
    )
  }

  protected setup(signal: AbortSignal) {
    this.sync()
    this.addEventListener(
      'click',
      (event) => {
        const summary = (event.target as Element).closest('summary')
        const item = summary?.parentElement as HTMLDetailsElement | null
        if (
          !summary ||
          !item ||
          item.localName !== 'details' ||
          item.closest('kore-accordion') !== this
        )
          return
        event.preventDefault()
        if (item.hasAttribute('data-kore-disabled')) return
        this.toggleItem(item, !item.open)
      },
      { signal }
    )
    this.addEventListener(
      'keydown',
      (event) => {
        const summary = (event.target as Element).closest('summary')
        if (!summary || summary.closest('kore-accordion') !== this) return
        const summaries = this.items()
          .map((item) => item.querySelector('summary'))
          .filter(Boolean) as HTMLElement[]
        const index = summaries.indexOf(summary as HTMLElement)
        let next: HTMLElement | undefined
        if (event.key === 'ArrowDown') next = summaries[(index + 1) % summaries.length]
        else if (event.key === 'ArrowUp')
          next = summaries[(index - 1 + summaries.length) % summaries.length]
        else if (event.key === 'Home') next = summaries[0]
        else if (event.key === 'End') next = summaries[summaries.length - 1]
        if (next) {
          event.preventDefault()
          next.focus()
        }
      },
      { signal }
    )
    // A <details> may also be toggled programmatically or by find-in-page.
    this.addEventListener(
      'toggle',
      (event) => {
        const item = event.target as HTMLDetailsElement
        if (item.localName === 'details' && item.closest('kore-accordion') === this) {
          if (item.open && this.single)
            for (const other of this.items())
              if (other !== item && other.open) this.toggleItem(other, false)
          this.syncItem(item)
        }
      },
      { signal, capture: true }
    )
  }

  protected sync() {
    for (const item of this.items()) this.syncItem(item)
  }

  protected syncItem(item: HTMLDetailsElement) {
    const summary = item.querySelector('summary')
    if (!item.hasAttribute('data-kore-animating')) item.toggleAttribute('data-kore-open', item.open)
    summary?.setAttribute('aria-expanded', String(item.hasAttribute('data-kore-open')))
    if (item.hasAttribute('data-kore-disabled')) summary?.setAttribute('aria-disabled', 'true')
  }

  toggleItem(item: HTMLDetailsElement, open: boolean) {
    if (open && this.single)
      for (const other of this.items())
        if (other !== item && other.open) this.toggleItem(other, false)
    const content = item.querySelector<HTMLElement>('[data-kore-part="content"]')
    this.#animations.get(item)?.cancel()
    if (!content || prefersReducedMotion() || typeof content.animate !== 'function') {
      item.open = open
      this.syncItem(item)
      this.emit(open ? 'kore:open' : 'kore:close')
      return
    }
    const start = item.open ? content.offsetHeight : 0
    item.open = true
    const end = open ? content.scrollHeight : 0
    const animation = content.animate(
      [
        { height: `${start}px`, opacity: open ? 0.4 : 1 },
        { height: `${end}px`, opacity: open ? 1 : 0.4 },
      ],
      { duration: 200, easing: 'cubic-bezier(0.2, 0, 0, 1)' }
    )
    this.#animations.set(item, animation)
    item.setAttribute('data-kore-animating', '')
    animation.onfinish = () => {
      item.open = open
      item.removeAttribute('data-kore-animating')
      this.#animations.delete(item)
      this.syncItem(item)
    }
    item.toggleAttribute('data-kore-open', open)
    this.syncItem(item)
    this.emit(open ? 'kore:open' : 'kore:close')
  }
}

define('kore-accordion', KoreAccordion)
