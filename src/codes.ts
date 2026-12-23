import type { ScannedCode } from 'app-scanner'

/** Names people know the formats by. Anything else is shown as reported. */
const FORMAT_LABELS: Record<string, string> = {
  QRCode: 'QR Code',
  MicroQRCode: 'Micro QR Code',
  RMQRCode: 'rMQR Code',
  DataMatrix: 'Data Matrix',
  EAN13: 'EAN-13',
  EAN8: 'EAN-8',
  UPCA: 'UPC-A',
  UPCE: 'UPC-E',
  Code128: 'Code 128',
  Code39: 'Code 39',
  Code93: 'Code 93',
  ITF14: 'ITF-14',
}

/** How long a code must be out of view before it can open the sheet again. */
const DISMISSED_FOR_MS = 1500

export function formatLabel(format: string): string {
  return FORMAT_LABELS[format] ?? format
}

export function codeKey(code: ScannedCode): string {
  return `${code.format}\n${code.text}`
}

/** The address to offer to open. Only web links: other schemes can act on tap. */
export function webLink(text: string): string | null {
  const link = text.trim()
  if (!/^https?:\/\/[^\s/?#]+\S*$/i.test(link)) {
    return null
  }
  return link
}

/**
 * Decides which codes of the camera's frames to show.
 *
 * Some linear formats (ITF, Codabar) have no mandatory check digit, so a
 * blurred frame can give a wrong value: they must repeat in two reads in a row.
 * A code the person just closed stays quiet while it is still in view.
 */
export class FrameFilter {
  private previous = new Set<string>()
  private dismissed = new Map<string, number>()

  accept(codes: ScannedCode[], now: number): ScannedCode[] {
    const before = this.previous
    this.previous = new Set(codes.map(codeKey))
    const accepted: ScannedCode[] = []
    for (const code of codes) {
      const key = codeKey(code)
      const dismissedAt = this.dismissed.get(key)
      if (dismissedAt !== undefined) {
        if (now - dismissedAt < DISMISSED_FOR_MS) {
          this.dismissed.set(key, now)
          continue
        }
        this.dismissed.delete(key)
      }
      if (code.linear && !before.has(key)) {
        continue
      }
      accepted.push(code)
    }
    return accepted
  }

  dismiss(codes: ScannedCode[], now: number): void {
    this.previous.clear()
    this.dismissed = new Map(codes.map((code) => [codeKey(code), now]))
  }
}
