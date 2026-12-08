import { KoreElement, define, emit, prefersReducedMotion } from '../runtime.js'

/**
 * <kore-dismiss> — clicking a button inside it hides (or removes, with `remove`) the closest
 * `[data-kore-dismissible]` ancestor with a short fade. Cancel via `kore:close` preventDefault().
 */
export class KoreDismiss extends KoreElement {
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
    const target = this.closest<HTMLElement>('[data-kore-dismissible]') ?? this
    if (!emit(target, 'kore:close', { reason: 'dismiss' })) return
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

define('kore-dismiss', KoreDismiss)
