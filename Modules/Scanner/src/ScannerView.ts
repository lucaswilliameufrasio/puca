import { registerView, viewPropsSetters, type SharedViewProps } from 'nitro-ui-renderer'
import { ScannerView as NativeScannerView } from './Scanner.nitro'
import type { ScannedCode, ScannerError } from './types'

export interface ScannerViewProps extends Omit<SharedViewProps, 'children'> {
  /** Reads frames while true. Default true. */
  scanning?: boolean
  torch?: boolean
  onReady?: (hasTorch: boolean) => void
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
