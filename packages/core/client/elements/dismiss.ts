import { IzzyElement, define, emit, prefersReducedMotion } from '../runtime.js'

/**
 * <izzy-dismiss> — clicking a button inside it hides (or removes, with `remove`) the closest
 * `[data-izzy-dismissible]` ancestor with a short fade. Cancel via `izzy:close` preventDefault().
 */
export class IzzyDismiss extends IzzyElement {
  protected setup(signal: AbortSignal) {
    this.addEventListener(
      'click',
      (event) => {
        if (!(event.target as Element).closest('button, [role="button"]')) return
        this.dismiss()
      },
      { signal }
    )
  }

  dismiss() {
    const target = this.closest<HTMLElement>('[data-izzy-dismissible]') ?? this
    if (!emit(target, 'izzy:close', { reason: 'dismiss' })) return
    const done = () => {
      if (this.hasAttribute('remove')) target.remove()
      else {
        target.hidden = true
        target.style.removeProperty('animation')
      }
    }
    if (prefersReducedMotion() || typeof target.animate !== 'function') return done()
    const animation = target.animate(
      [
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: 'scale(0.98)' },
      ],
      { duration: 160, easing: 'ease-out', fill: 'forwards' }
    )
    animation.onfinish = () => {
      done()
      animation.cancel()
    }
  }
}

define('izzy-dismiss', IzzyDismiss)
