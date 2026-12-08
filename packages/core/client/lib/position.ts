/**
 * Tiny positioning engine for floating panels: placement + flip + shift.
 * Pure functions (no DOM access) so they can be unit-tested.
 */
export type Side = 'top' | 'bottom' | 'left' | 'right'
export type Align = 'start' | 'center' | 'end'
export type Placement = Side | `${Side}-${Align}`

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}
export interface Size {
  width: number
  height: number
}
export interface PositionOptions {
  placement?: Placement | string
  offset?: number
  padding?: number
  /** Right-to-left layouts mirror `start` / `end`. */
  rtl?: boolean
  flip?: boolean
}
export interface PositionResult {
  x: number
  y: number
  side: Side
  align: Align
  placement: `${Side}-${Align}`
}

const SIDES: Side[] = ['top', 'bottom', 'left', 'right']
const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }

export function parsePlacement(value?: string | null): { side: Side; align: Align } {
  const [rawSide, rawAlign] = String(value || 'bottom-start').split('-')
  const side = (SIDES as string[]).includes(rawSide) ? (rawSide as Side) : 'bottom'
  const align: Align =
    rawAlign === 'center' || rawAlign === 'end' || rawAlign === 'start'
      ? rawAlign
      : rawAlign === undefined && value && (SIDES as string[]).includes(value)
        ? 'center'
        : 'start'
  return { side, align }
}

function place(
  anchor: Rect,
  floating: Size,
  side: Side,
  align: Align,
  offset: number,
  rtl: boolean
) {
  let x = 0
  let y = 0
  const vertical = side === 'top' || side === 'bottom'
  if (vertical) {
    y = side === 'bottom' ? anchor.y + anchor.height + offset : anchor.y - floating.height - offset
    const effective = rtl && align !== 'center' ? (align === 'start' ? 'end' : 'start') : align
    if (effective === 'start') x = anchor.x
    else if (effective === 'end') x = anchor.x + anchor.width - floating.width
    else x = anchor.x + anchor.width / 2 - floating.width / 2
  } else {
    x = side === 'right' ? anchor.x + anchor.width + offset : anchor.x - floating.width - offset
    if (align === 'start') y = anchor.y
    else if (align === 'end') y = anchor.y + anchor.height - floating.height
    else y = anchor.y + anchor.height / 2 - floating.height / 2
  }
  return { x, y }
}

function fits(
  pos: { x: number; y: number },
  floating: Size,
  viewport: Size,
  side: Side,
  padding: number
) {
  if (side === 'bottom') return pos.y + floating.height <= viewport.height - padding
  if (side === 'top') return pos.y >= padding
  if (side === 'right') return pos.x + floating.width <= viewport.width - padding
  return pos.x >= padding
}

function clamp(value: number, min: number, max: number) {
  if (max < min) return min
  return Math.min(Math.max(value, min), max)
}

/**
 * Computes the top-left coordinates of a floating element next to an anchor,
 * flipping to the opposite side when it does not fit and shifting it inside the viewport.
 */
export function computePosition(
  anchor: Rect,
  floating: Size,
  viewport: Size,
  options: PositionOptions = {}
): PositionResult {
  const { side: preferred, align } = parsePlacement(options.placement)
  const offset = options.offset ?? 6
  const padding = options.padding ?? 8
  const rtl = options.rtl ?? false

  let side = preferred
  let pos = place(anchor, floating, side, align, offset, rtl)
  if (options.flip !== false && !fits(pos, floating, viewport, side, padding)) {
    const flipped = OPPOSITE[side]
    const alt = place(anchor, floating, flipped, align, offset, rtl)
    if (fits(alt, floating, viewport, flipped, padding)) {
      side = flipped
      pos = alt
    } else {
      // Neither side fits: pick the side with more room
      const room =
        side === 'top' || side === 'bottom'
          ? { top: anchor.y, bottom: viewport.height - (anchor.y + anchor.height) }
          : { left: anchor.x, right: viewport.width - (anchor.x + anchor.width) }
      const best = (Object.entries(room) as Array<[Side, number]>).sort((a, b) => b[1] - a[1])[0][0]
      if (best !== side) {
        side = best
        pos = place(anchor, floating, side, align, offset, rtl)
      }
    }
  }

  // Shift along the cross axis (and main axis as a last resort) to stay inside the viewport
  const x = clamp(pos.x, padding, viewport.width - floating.width - padding)
  const y = clamp(pos.y, padding, viewport.height - floating.height - padding)
  return { x: Math.round(x), y: Math.round(y), side, align, placement: `${side}-${align}` }
}
