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

  var scanning: Bool {
    get { camera.scanning }
    set { camera.scanning = newValue }
  }

  var torch = false {
    didSet {
      if torch != oldValue { camera.setTorch(torch) }
    }
  }

  var onReady: (any Callback<(Bool), Void>)?
  var onCodes: (any Callback<([ScannedCode]), Void>)?
  var onError: (any Callback<(ScannerError), Void>)?

  override init() throws {
    try super.init()
    view.previewLayer.session = camera.session
    camera.onReady = { [weak self] hasTorch in
      self?.readOnlyWhatShows()
      self?.onReady?(hasTorch)
    }
    view.onLayout = { [weak self] in self?.readOnlyWhatShows() }
    camera.onCodes = { [weak self] codes in self?.onCodes?(codes) }
    camera.onError = { [weak self] error in self?.onError?(error) }
    view.onWindowChange = { [weak self] inWindow in
      guard let self, inWindow != self.inWindow else { return }
      self.inWindow = inWindow
      if inWindow { self.camera.start() } else { self.camera.stop() }
    }
  }

  /// The preview fills the view by cutting the frame's sides: a code there isn't read.
  private func readOnlyWhatShows() {
    // Before the session runs, the layer can't convert and gives an empty rect.
    let rect = view.previewLayer.metadataOutputRectConverted(fromLayerRect: view.bounds)
    if rect.width > 0, rect.height > 0 { camera.setRectOfInterest(rect) }
  }
}
