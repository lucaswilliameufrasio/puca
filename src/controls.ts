const ZOOM_STEPS = [1, 1.5, 2, 3, 4, 6, 8]
const BRIGHTNESS_STEP = 0.25

/** The next zoom of the buttons' steps, from any zoom a pinch may have left. */
export function stepZoom(zoom: number, direction: 1 | -1, max: number): number {
  const steps = ZOOM_STEPS.filter((step) => step < max)
  steps.push(max)
  if (direction === 1) {
    return steps.find((step) => step > zoom + 0.05) ?? max
  }
  return steps.findLast((step) => step < zoom - 0.05) ?? 1
}

export function stepBrightness(brightness: number, direction: 1 | -1): number {
  return Math.min(1, Math.max(-1, brightness + direction * BRIGHTNESS_STEP))
}

export function zoomLabel(zoom: number, decimal: string): string {
  return `${String(Math.round(zoom * 10) / 10).replace('.', decimal)}×`
}

/** From -4 to +4, as the buttons count it. At 0 the app corrects the light by itself. */
export function brightnessLabel(brightness: number): string {
  const steps = Math.round(brightness / BRIGHTNESS_STEP)
  if (steps === 0) {
    return 'Auto'
  }
  return steps > 0 ? `+${steps}` : String(steps).replace('-', '−')
}
