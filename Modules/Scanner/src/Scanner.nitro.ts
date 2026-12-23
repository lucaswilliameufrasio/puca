import { Android, iOS, type HybridObject } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'
import type { CameraPermission, ImageScan, ScannedCode, ScannerError } from './types'

export * from '#nitro/ScannerView'
export * from '#nitro/Scanner'

/**
 * A live camera preview that reads QR codes and barcodes. The camera runs
 * while the view is in a window. It never asks for permission: use
 * `Scanner.requestPermission()` first, or the view reports `permission`.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridScannerView' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridScannerView' } })
export declare class ScannerView extends View {
  public constructor()
  /** Reads frames while true. The preview keeps running either way. */
  scanning: boolean
  /** The camera's light. Ignored by cameras without one. */
  torch: boolean
  /** Called when the camera starts, saying whether it has a light. */
  onReady: ((hasTorch: boolean) => void) | undefined
  /** The codes in one frame. Not called for frames without any. */
  onCodes: ((codes: ScannedCode[]) => void) | undefined
  onError: ((error: ScannerError) => void) | undefined
}

/** What a scanner app needs from the system besides the camera view. */
@iOS({ language: 'swift', implementation: { className: 'HybridScanner' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridScanner' } })
export declare class Scanner extends HybridObject {
  public constructor()
  /** The person's first language, as a BCP 47 tag. */
  readonly language: string
  /** Takes over Android's back gesture while set. iOS has none, so it ignores it. */
  onBack: (() => void) | undefined
  getPermission(): CameraPermission
  requestPermission(): Promise<CameraPermission>
  /** Shows the system photo picker, which needs no permission, and reads the picture. */
  scanImage(): Promise<ImageScan>
  copy(text: string): void
  share(text: string): void
  /** A short vibration that confirms a read. */
  confirm(): void
  /** Has the screen reader say `text`. */
  announce(text: string): void
  /** Presents `view` to screen readers as one button called `label`. */
  describeButton(view: View, label: string, selected: boolean): void
}
