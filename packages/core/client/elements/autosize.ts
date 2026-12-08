import { IzzyElement, define } from '../runtime.js'

/**
 * <izzy-autosize max-rows="8"> — grows the wrapped <textarea> with its content and keeps an
 * optional `[data-izzy-part=count]` character counter up to date. `data-izzy-grow="false"` keeps
 * only the counter.
 */
export class IzzyAutosize extends IzzyElement {
  #observer?: ResizeObserver
  #width = 0

  get textarea() {
    return this.querySelector('textarea')
  }

  protected setup(signal: AbortSignal) {
    this.addEventListener('input', () => this.update(), { signal })
    this.#observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0
      if (width !== this.#width) {
        this.#width = width
        this.update()
      }
    })
    const textarea = this.textarea
    if (textarea) this.#observer.observe(textarea)
    this.update()
  }

  protected teardown() {
    this.#observer?.disconnect()
  }

  update() {
    const textarea = this.textarea
    if (!textarea) return
    const count = this.querySelector('[data-izzy-part="count"]')
    if (count) count.textContent = String(textarea.value.length)
    if (this.getAttribute('data-izzy-grow') === 'false') return

    const style = getComputedStyle(textarea)
    const lineHeight =
      Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize) * 1.5 || 24
    const chrome =
      Number.parseFloat(style.paddingTop) +
      Number.parseFloat(style.paddingBottom) +
      Number.parseFloat(style.borderTopWidth) +
      Number.parseFloat(style.borderBottomWidth)
    const minRows = Number(textarea.getAttribute('rows')) || 2
    const maxRows = Number(this.getAttribute('max-rows')) || 0

    textarea.style.height = 'auto'
    const content =
      textarea.scrollHeight +
      Number.parseFloat(style.borderTopWidth) +
      Number.parseFloat(style.borderBottomWidth)
    const min = minRows * lineHeight + chrome
    const max = maxRows ? maxRows * lineHeight + chrome : Infinity
    const height = Math.min(Math.max(content, min), max)
    textarea.style.height = `${Math.ceil(height)}px`
    textarea.style.overflowY = content > max ? 'auto' : 'hidden'
  }
}

define('izzy-autosize', IzzyAutosize)
