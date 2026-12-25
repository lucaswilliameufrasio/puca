import { registerView, viewPropsSetters, type SharedViewProps, type ViewRef } from 'nitro-ui-renderer'
import { ScannerView as NativeScannerView } from './Scanner.nitro'
import type { CameraAbilities, FocusHold, ScannedCode, ScannerError } from './types'

export interface ScannerViewProps extends Omit<SharedViewProps, 'children'> {
  /** Reads frames while true. Default true. */
  scanning?: boolean
  torch?: boolean
  /** From 1 to the camera's `maxZoom`. Default 1. */
  zoom?: number
  /** From -1 to 1. Default 0. */
  brightness?: number
  /** The view codes must be inside of. */
  aim?: ViewRef | null
  onReady?: (abilities: CameraAbilities) => void
  onZoom?: (zoom: number) => void
  onBrightness?: (brightness: number) => void
  onHold?: (hold: FocusHold) => void
  onCodes?: (codes: ScannedCode[]) => void
  onError?: (error: ScannerError) => void
}

declare module 'nitro-ui-renderer' {
  interface ViewDefinitionMap {
    PucaScannerView: { view: NativeScannerView; props: ScannerViewProps }
  }
}

/** A camera preview that reads codes. Give it a size, such as `flex: 1`. */
export const ScannerView = registerView('PucaScannerView', () => new NativeScannerView(), {
  ...viewPropsSetters,
  scanning: (view, scanning) => {
    view.scanning = scanning ?? true
  },
  torch: (view, torch) => {
    view.torch = torch ?? false
  },
  zoom: (view, zoom) => {
    view.zoom = zoom ?? 1
  },
  brightness: (view, brightness) => {
    view.brightness = brightness ?? 0
  },
  aim: (view, aim) => {
    view.aim = aim ?? undefined
  },
  onZoom: (view, onZoom) => {
    view.onZoom = onZoom
  },
  onBrightness: (view, onBrightness) => {
    view.onBrightness = onBrightness
  },
  onHold: (view, onHold) => {
    view.onHold = onHold
  },
  onReady: (view, onReady) => {
    view.onReady = onReady
  },
  onCodes: (view, onCodes) => {
    view.onCodes = onCodes
  },
  onError: (view, onError) => {
    view.onError = onError
  },
})
