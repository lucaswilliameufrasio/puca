internal import AVFoundation
internal import Vision

/// The formats the scanner looks for, under the names Android uses too.
enum CodeFormat {
  static let camera: [(type: AVMetadataObject.ObjectType, name: String, linear: Bool)] = [
    (.qr, "QRCode", false),
    (.microQR, "MicroQRCode", false),
    (.dataMatrix, "DataMatrix", false),
    (.aztec, "Aztec", false),
    (.pdf417, "PDF417", false),
    (.ean13, "EAN13", true),
    (.ean8, "EAN8", true),
    (.upce, "UPCE", true),
    (.code128, "Code128", true),
    (.code39, "Code39", true),
    (.code39Mod43, "Code39", true),
    (.code93, "Code93", true),
    (.codabar, "Codabar", true),
    (.interleaved2of5, "ITF", true),
    (.itf14, "ITF14", true),
    (.gs1DataBar, "DataBar", true),
    (.gs1DataBarExpanded, "DataBar", true),
    (.gs1DataBarLimited, "DataBar", true),
  ]

  static let image: [(type: VNBarcodeSymbology, name: String, linear: Bool)] = [
    (.qr, "QRCode", false),
    (.microQR, "MicroQRCode", false),
    (.dataMatrix, "DataMatrix", false),
    (.aztec, "Aztec", false),
    (.pdf417, "PDF417", false),
    (.ean13, "EAN13", true),
    (.ean8, "EAN8", true),
    (.upce, "UPCE", true),
    (.code128, "Code128", true),
    (.code39, "Code39", true),
    (.code39Checksum, "Code39", true),
    (.code39FullASCII, "Code39", true),
    (.code93, "Code93", true),
    (.codabar, "Codabar", true),
    (.i2of5, "ITF", true),
    (.itf14, "ITF14", true),
    (.gs1DataBar, "DataBar", true),
    (.gs1DataBarExpanded, "DataBar", true),
    (.gs1DataBarLimited, "DataBar", true),
  ]

  /// Drops empty reads and repeats, keeping the order.
  static func unique(_ codes: [ScannedCode]) -> [ScannedCode] {
    var seen = Set<String>()
    return codes.filter { !$0.text.isEmpty && seen.insert("\($0.format)\n\($0.text)").inserted }
  }
}
