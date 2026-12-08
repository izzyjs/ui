import { IzzyElement, define } from '../runtime.js'

/**
 * <izzy-copy value="..." | target="#selector"> — copies text to the clipboard, sets
 * `data-izzy-copied` for 1.5s (templates swap the icon) and announces "Copied".
 */
export class IzzyCopy extends IzzyElement {
  #timer?: ReturnType<typeof setTimeout>

  protected setup(signal: AbortSignal) {
    this.addEventListener(
      'click',
      (event) => {
        if (!(event.target as Element).closest('button, [role="button"]')) return
        void this.copy()
      },
      { signal }
    )
  }

  protected teardown() {
    clearTimeout(this.#timer)
  }

  get copyText() {
    if (this.hasAttribute('value')) return this.getAttribute('value') ?? ''
    const selector = this.getAttribute('target')
    const target = selector ? document.querySelector<HTMLElement>(selector) : null
    if (!target) return ''
    return 'value' in target
      ? String((target as HTMLInputElement).value)
      : (target.textContent ?? '').trim()
  }

  async copy() {
    const text = this.copyText
    let ok = true
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      ok = fallbackCopy(text)
    }
    if (!ok) return
    this.setAttribute('data-izzy-copied', '')
    const status = this.querySelector('[data-izzy-part="status"]')
    if (status) status.textContent = this.text('copied', 'Copied')
    this.emit('izzy:select', { value: text })
    clearTimeout(this.#timer)
    this.#timer = setTimeout(() => {
      this.removeAttribute('data-izzy-copied')
      if (status) status.textContent = ''
    }, 1500)
  }
}

function fallbackCopy(text: string) {
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.append(area)
  area.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  area.remove()
  return ok
}

define('izzy-copy', IzzyCopy)
