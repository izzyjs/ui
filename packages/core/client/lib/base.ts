/**
 * Shared base classes for Kore custom elements (light DOM, morph-safe).
 */

/** Registers a custom element once (idempotent). */
export function define(name: string, ctor: CustomElementConstructor) {
  if (typeof customElements === 'undefined') return
  if (!customElements.get(name)) customElements.define(name, ctor)
}

export function emit<T>(target: EventTarget, name: string, detail?: T, options: EventInit = {}) {
  return target.dispatchEvent(
    new CustomEvent(name, { bubbles: true, composed: true, cancelable: true, ...options, detail })
  )
}

/** Fires native-like `input` / `change` events (plain Events, so x-model / wire:model read `.value`). */
export function fireValueEvents(
  target: EventTarget,
  kinds: Array<'input' | 'change'> = ['input', 'change']
) {
  for (const kind of kinds) target.dispatchEvent(new Event(kind, { bubbles: true, composed: true }))
}

let uid = 0
export function uniqueId(prefix = 'kore') {
  uid += 1
  return `${prefix}-${Math.random().toString(36).slice(2, 6)}${uid}`
}

export function ensureId(el: Element, prefix: string) {
  if (!el.id) el.id = uniqueId(prefix)
  return el.id
}

export const prefersReducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

const FOCUSABLE =
  'a[href],area[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"]),[contenteditable="true"]'

export function focusables(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) =>
      !el.hasAttribute('hidden') &&
      !el.closest('[hidden],[inert]') &&
      el.getClientRects().length > 0
  )
}

export function boolAttr(el: Element, name: string) {
  const value = el.getAttribute(name)
  return value !== null && value !== 'false'
}

export class KoreElement extends HTMLElement {
  #abort?: AbortController

  /** Abort signal for listeners registered during the current connection. */
  get signal(): AbortSignal {
    if (!this.#abort) this.#abort = new AbortController()
    return this.#abort.signal
  }

  connectedCallback() {
    this.#abort?.abort()
    this.#abort = new AbortController()
    this.setup(this.#abort.signal)
  }

  disconnectedCallback() {
    this.#abort?.abort()
    this.#abort = undefined
    this.teardown()
  }

  /** Called on every connection. Register listeners with `{ signal }`. */
  protected setup(_signal: AbortSignal) {}
  /** Called on every disconnection (listeners are already removed). */
  protected teardown() {}

  /** Parts owned by this element (ignores parts of nested elements of the same tag). */
  getParts<T extends HTMLElement = HTMLElement>(name: string, root: ParentNode = this): T[] {
    const tag = this.localName
    return Array.from(root.querySelectorAll<T>(`[data-kore-part="${name}"]`)).filter(
      (el) => el.closest(tag) === this
    )
  }

  getPart<T extends HTMLElement = HTMLElement>(name: string): T | null {
    return this.getParts<T>(name)[0] ?? null
  }

  /** Text override for user-facing strings (i18n), e.g. `label-clear="Effacer"`. */
  text(name: string, fallback: string) {
    return this.getAttribute(`label-${name}`) ?? fallback
  }

  emit<T>(name: string, detail?: T) {
    return emit(this, name, detail)
  }

  /**
   * Stops `input` / `change` events of inner controls from reaching listeners
   * bound on the host (x-model / wire:model would otherwise read the inner value).
   */
  isolateInnerEvents(signal: AbortSignal) {
    const stop = (event: Event) => {
      if (event.target !== this) event.stopPropagation()
    }
    this.addEventListener('input', stop, { signal })
    this.addEventListener('change', stop, { signal })
  }
}

/**
 * Base for value-holding, form-associated elements.
 * Subclasses implement `serialize()` / `deserialize()` and `render()`.
 */
export abstract class KoreFormElement<V> extends KoreElement {
  static formAssociated = true
  static get observedAttributes() {
    return ['value', 'disabled', 'required']
  }

  protected internals?: ElementInternals
  protected current!: V
  #default?: string | null
  #reflecting = false
  #initialised = false

  constructor() {
    super()
    if (typeof this.attachInternals === 'function') {
      try {
        this.internals = this.attachInternals()
      } catch {
        this.internals = undefined
      }
    }
  }

  /** Converts the attribute string to the internal value. */
  protected abstract parse(raw: string | null): V
  /** Converts the internal value to the attribute string. */
  protected abstract stringify(value: V): string
  /** Updates the DOM to reflect the current value. */
  protected abstract render(): void
  /** Whether the value counts as empty (for `required`). */
  protected isEmpty(value: V): boolean {
    return Array.isArray(value)
      ? value.length === 0
      : value === '' || value === null || value === undefined
  }
  /** Entries submitted with the form. */
  protected formEntries(value: V): string[] {
    if (Array.isArray(value)) return value.map(String)
    return this.isEmpty(value) ? [] : [String(value)]
  }

  connectedCallback() {
    if (!this.#initialised) {
      this.#initialised = true
      this.#default = this.getAttribute('value')
      this.current = this.parse(this.getAttribute('value'))
    }
    super.connectedCallback()
    this.render()
    this.syncForm()
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (!this.#initialised || oldValue === newValue) return
    if (name === 'value' && !this.#reflecting) {
      this.current = this.parse(newValue)
      this.render()
      this.syncForm()
    }
    if (name === 'disabled' || name === 'required') {
      this.render()
      this.syncForm()
    }
  }

  get name() {
    return this.getAttribute('name') ?? ''
  }
  get form() {
    return this.internals?.form ?? null
  }
  get disabled() {
    return boolAttr(this, 'disabled') || this.hasAttribute('data-kore-form-disabled')
  }
  set disabled(value: boolean) {
    this.toggleAttribute('disabled', Boolean(value))
  }
  get required() {
    return boolAttr(this, 'required')
  }

  get value(): any {
    return this.current
  }
  set value(value: any) {
    this.setValue(this.coerce(value), false)
  }

  /** Normalises values assigned through the `.value` property. */
  protected coerce(value: any): V {
    if (typeof value === 'string' || value === null || value === undefined)
      return this.parse(value ?? '')
    return value as V
  }

  /**
   * Updates the value, reflects it to the `value` attribute and updates the form value.
   * When `user` is true, `input` + `change` events are dispatched.
   */
  protected setValue(
    value: V,
    user: boolean,
    events: Array<'input' | 'change'> = ['input', 'change']
  ) {
    const before = this.stringify(this.current)
    this.current = value
    const after = this.stringify(value)
    this.#reflecting = true
    if (after === '') this.removeAttribute('value')
    else this.setAttribute('value', after)
    this.#reflecting = false
    this.render()
    this.syncForm()
    if (user && before !== after) fireValueEvents(this, events)
  }

  protected syncForm() {
    if (!this.internals) return
    const entries = this.disabled ? [] : this.formEntries(this.current)
    const name = this.name
    if (!entries.length) {
      this.internals.setFormValue(null)
    } else if (entries.length === 1 || !name) {
      this.internals.setFormValue(entries[0])
    } else {
      const data = new FormData()
      for (const entry of entries) data.append(name, entry)
      this.internals.setFormValue(data)
    }
    if (this.required && !this.disabled && this.isEmpty(this.current)) {
      this.internals.setValidity(
        { valueMissing: true },
        this.text('required', 'Please fill out this field.'),
        this.validationAnchor() ?? undefined
      )
    } else {
      this.internals.setValidity({})
    }
  }

  protected validationAnchor(): HTMLElement | null {
    return null
  }

  checkValidity() {
    return this.internals?.checkValidity() ?? true
  }
  reportValidity() {
    return this.internals?.reportValidity() ?? true
  }

  formResetCallback() {
    this.setValue(this.parse(this.#default ?? null), false)
  }

  formDisabledCallback(disabled: boolean) {
    this.toggleAttribute('data-kore-form-disabled', disabled)
    this.render()
  }

  formStateRestoreCallback(state: unknown) {
    if (typeof state === 'string') this.setValue(this.parse(state), false)
  }
}

const INTERACTIVE = 'button,a[href],input,select,textarea,summary,[tabindex]'

/**
 * Resolves the actual interactive trigger of a `[data-kore-part=trigger]` wrapper
 * (templates wrap user-provided slot content, e.g. a `button` component).
 */
export function resolveTrigger(part: HTMLElement | null): HTMLElement | null {
  if (!part) return null
  if (part.matches(INTERACTIVE)) return part
  return part.querySelector<HTMLElement>(INTERACTIVE) ?? part
}
