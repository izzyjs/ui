import { IzzyElement, define, prefersReducedMotion } from '../runtime.js'

/**
 * <izzy-accordion type="single|multiple"> managing child `<details data-izzy-part="item">` elements
 * (`<summary data-izzy-part="summary">` + `[data-izzy-part=content]`). Animates height.
 */
export class IzzyAccordion extends IzzyElement {
  #animations = new WeakMap<HTMLDetailsElement, Animation>()

  get single() {
    return this.getAttribute('type') !== 'multiple'
  }

  items(): HTMLDetailsElement[] {
    return Array.from(this.querySelectorAll<HTMLDetailsElement>('details')).filter(
      (item) => item.closest('izzy-accordion') === this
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
          item.closest('izzy-accordion') !== this
        )
          return
        event.preventDefault()
        if (item.hasAttribute('data-izzy-disabled')) return
        this.toggleItem(item, !item.open)
      },
      { signal }
    )
    this.addEventListener(
      'keydown',
      (event) => {
        const summary = (event.target as Element).closest('summary')
        if (!summary || summary.closest('izzy-accordion') !== this) return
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
        if (item.localName === 'details' && item.closest('izzy-accordion') === this) {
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
    if (!item.hasAttribute('data-izzy-animating')) item.toggleAttribute('data-izzy-open', item.open)
    summary?.setAttribute('aria-expanded', String(item.hasAttribute('data-izzy-open')))
    if (item.hasAttribute('data-izzy-disabled')) summary?.setAttribute('aria-disabled', 'true')
  }

  toggleItem(item: HTMLDetailsElement, open: boolean) {
    if (open && this.single)
      for (const other of this.items())
        if (other !== item && other.open) this.toggleItem(other, false)
    const content = item.querySelector<HTMLElement>('[data-izzy-part="content"]')
    this.#animations.get(item)?.cancel()
    if (!content || prefersReducedMotion() || typeof content.animate !== 'function') {
      item.open = open
      this.syncItem(item)
      this.emit(open ? 'izzy:open' : 'izzy:close')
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
    item.setAttribute('data-izzy-animating', '')
    animation.onfinish = () => {
      item.open = open
      item.removeAttribute('data-izzy-animating')
      this.#animations.delete(item)
      this.syncItem(item)
    }
    item.toggleAttribute('data-izzy-open', open)
    this.syncItem(item)
    this.emit(open ? 'izzy:open' : 'izzy:close')
  }
}

define('izzy-accordion', IzzyAccordion)
