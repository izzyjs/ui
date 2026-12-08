import { KoreElement, define } from '../runtime.js'

/**
 * <kore-field-tools> — enhancers for an input: `clear`, `reveal` (password) and `copy` buttons
 * marked with data-kore-part.
 */
export class KoreFieldTools extends KoreElement {
  #timer?: ReturnType<typeof setTimeout>

  get input() {
    return this.querySelector<HTMLInputElement>('input[data-kore-part="control"], input, textarea')
  }

  protected setup(signal: AbortSignal) {
    this.addEventListener('input', () => this.sync(), { signal })
    this.addEventListener('change', () => this.sync(), { signal })
    this.addEventListener(
      'click',
      (event) => {
        const button = (event.target as Element).closest<HTMLElement>('[data-kore-part]')
        const part = button?.getAttribute('data-kore-part')
        if (part === 'clear') this.clear()
        else if (part === 'reveal') this.reveal(button!)
        else if (part === 'copy') this.copy(button!)
      },
      { signal }
    )
    this.sync()
  }

  protected teardown() {
    clearTimeout(this.#timer)
  }

  sync() {
    const clear = this.querySelector<HTMLElement>('[data-kore-part="clear"]')
    const input = this.input
    if (clear && input) clear.hidden = !input.value || input.disabled || input.readOnly
  }

  clear() {
    const input = this.input
    if (!input) return
    input.value = ''
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
    input.focus()
    this.sync()
  }

  reveal(button: HTMLElement) {
    const input = this.input
    if (!input) return
    const show = input.type === 'password'
    input.type = show ? 'text' : 'password'
    button.setAttribute('aria-pressed', String(show))
    button.setAttribute(
      'aria-label',
      show ? this.text('hide', 'Hide password') : this.text('show', 'Show password')
    )
  }

  async copy(button: HTMLElement) {
    const input = this.input
    if (!input) return
    try {
      await navigator.clipboard.writeText(input.value)
    } catch {
      input.select()
      document.execCommand?.('copy')
    }
    button.setAttribute('data-kore-copied', '')
    const status = this.querySelector('[data-kore-part="status"]')
    if (status) status.textContent = this.text('copied', 'Copied')
    clearTimeout(this.#timer)
    this.#timer = setTimeout(() => {
      button.removeAttribute('data-kore-copied')
      if (status) status.textContent = ''
    }, 1500)
  }
}

define('kore-field-tools', KoreFieldTools)
