export interface ScannedCode {
  /** Such as `QRCode`, `EAN13`, `ITF` or `Code128`. The same names on both platforms. */
  format: string
  text: string
  /** A 1D barcode, as opposed to a 2D code such as QR. */
  linear: boolean
}

/** What the camera in use can do. */
export interface CameraAbilities {
  hasTorch: boolean
  /** The closest zoom, where 1 is the main lens as it is. 1 when it can't zoom. */
  maxZoom: number
  canSetBrightness: boolean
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

/**
 * Whether the person chose an area for the focus and the light.
 * - `none`: the camera follows the aim.
 * - `held`: until the camera points at something else.
 * - `locked`: until another tap.
 */
export type FocusHold = 'none' | 'held' | 'locked'

export interface ImageScan {
  cancelled: boolean
  codes: ScannedCode[]
}
