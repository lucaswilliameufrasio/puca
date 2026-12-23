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
 */
export class FrameFilter {
  private previous = new Set<string>()

  accept(codes: ScannedCode[]): ScannedCode[] {
    const before = this.previous
    this.previous = new Set(codes.map(codeKey))
    return codes.filter((code) => !code.linear || before.has(codeKey(code)))
  }

  /** Forgets the last frame, so an old read doesn't confirm a new one. */
  reset(): void {
    this.previous.clear()
  }
}
