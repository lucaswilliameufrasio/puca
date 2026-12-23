export interface ScannedCode {
  /** Such as `QRCode`, `EAN13`, `ITF` or `Code128`. The same names on both platforms. */
  format: string
  text: string
  /** A 1D barcode, as opposed to a 2D code such as QR. */
  linear: boolean
}

/**
 * - `unavailable`: the device has no back camera (the iOS simulator has none).
 * - `permission`: the app isn't allowed to use the camera.
 * - `failed`: the camera couldn't open, or stopped.
 */
export type ScannerErrorCode = 'unavailable' | 'permission' | 'failed'

export interface ScannerError {
  code: ScannerErrorCode
  message: string
}

/** `blocked` can only be changed in the system Settings. */
export type CameraPermission = 'granted' | 'undetermined' | 'denied' | 'blocked'

export interface ImageScan {
  cancelled: boolean
  codes: ScannedCode[]
}
