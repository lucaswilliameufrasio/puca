internal import AVFoundation
internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

final class HybridScannerView: HybridScannerViewSpec {
  typealias AllowedChildrenType = Never

  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  let view = ScannerPreview(frame: .zero)
  private let camera = ScannerCamera()
  private var inWindow = false
  private var maxZoom = 1.0
  private var backToAim: DispatchWorkItem?

  var scanning: Bool {
    get { camera.scanning }
    set { camera.scanning = newValue }
  }

  var torch = false {
    didSet {
      if torch != oldValue { camera.setTorch(torch) }
    }
  }

  var zoom = 1.0 {
    didSet {
      if zoom != oldValue { camera.setZoom(zoom) }
    }
  }

  var brightness = 0.0 {
    didSet {
      if brightness != oldValue { camera.setBrightness(brightness) }
    }
  }

  var aim: (any HybridViewSpec)? {
    didSet { measureLightOnAim() }
  }

  var onReady: (any Callback<(CameraAbilities), Void>)?
  var onZoom: (any Callback<(Double), Void>)?
  var onCodes: (any Callback<([ScannedCode]), Void>)?
  var onError: (any Callback<(ScannerError), Void>)?

  override init() throws {
    try super.init()
    view.previewLayer.session = camera.session
    camera.onReady = { [weak self] abilities in
      self?.maxZoom = abilities.maxZoom
      self?.readOnlyWhatShows()
      self?.measureLightOnAim()
      self?.onReady?(abilities)
    }
    camera.isAimedAt = { [weak self] code in self?.isAimedAt(code) ?? false }
    view.onLayout = { [weak self] in
      self?.readOnlyWhatShows()
      // The aim may be laid out after the preview.
      DispatchQueue.main.async { self?.measureLightOnAim() }
    }
    view.onTap = { [weak self] point in self?.focus(at: point) }
    view.onPinch = { [weak self] factor in
      guard let self else { return }
      self.zoom = min(max(self.zoom * factor, 1), self.maxZoom)
      self.onZoom?(self.zoom)
    }
    camera.onCodes = { [weak self] codes in self?.onCodes?(codes) }
    camera.onError = { [weak self] error in self?.onError?(error) }
    view.onWindowChange = { [weak self] inWindow in
      guard let self, inWindow != self.inWindow else { return }
      self.inWindow = inWindow
      if inWindow { self.camera.start() } else { self.camera.stop() }
    }
  }

  func focus() throws {
    focus(at: aimRect.map { CGPoint(x: $0.midX, y: $0.midY) } ?? CGPoint(x: view.bounds.midX, y: view.bounds.midY))
  }

  /// Focuses and measures the light there, then goes back to following the aim.
  private func focus(at point: CGPoint) {
    camera.pointOfInterest(view.previewLayer.captureDevicePointConverted(fromLayerPoint: point), refocus: true)
    backToAim?.cancel()
    let back = DispatchWorkItem { [weak self] in self?.measureLightOnAim() }
    backToAim = back
    DispatchQueue.main.asyncAfter(deadline: .now() + 3, execute: back)
  }

  /// Exposes for what is in the aim: a lit screen in a dark room is washed out otherwise.
  private func measureLightOnAim() {
    guard let rect = aimRect else { return }
    let center = CGPoint(x: rect.midX, y: rect.midY)
    camera.pointOfInterest(view.previewLayer.captureDevicePointConverted(fromLayerPoint: center), refocus: false)
  }

  /// Where the aim is over the preview.
  private var aimRect: CGRect? {
    guard let native = aim?.view, native.window != nil, !native.bounds.isEmpty else { return nil }
    return native.convert(native.bounds, to: view)
  }

  private func isAimedAt(_ code: AVMetadataObject) -> Bool {
    guard let aimRect else { return true }
    guard let shown = view.previewLayer.transformedMetadataObject(for: code) else { return false }
    // A code that fills the frame to its edge still counts.
    return aimRect.insetBy(dx: -12, dy: -12).contains(shown.bounds)
  }

  /// The preview fills the view by cutting the frame's sides: a code there isn't read.
  private func readOnlyWhatShows() {
    // Before the session runs, the layer can't convert and gives an empty rect.
    let rect = view.previewLayer.metadataOutputRectConverted(fromLayerRect: view.bounds)
    if rect.width > 0, rect.height > 0 { camera.setRectOfInterest(rect) }
  }
}
