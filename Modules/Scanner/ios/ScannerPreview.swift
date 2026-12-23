// The window tracking and rotation come from nitro-ui-camera (MIT, Jon Stuebe). See NOTICE.
internal import AVFoundation
internal import UIKit

/// The camera's preview, which says when it enters or leaves a window.
final class ScannerPreview: UIView {
  override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self }

  var previewLayer: AVCaptureVideoPreviewLayer { layer as! AVCaptureVideoPreviewLayer }
  var onWindowChange: ((Bool) -> Void)?
  var onLayout: (() -> Void)?
  var onTap: ((CGPoint) -> Void)?
  /// How much a pinch grew since the last call.
  var onPinch: ((Double) -> Void)?

  override init(frame: CGRect) {
    super.init(frame: frame)
    previewLayer.videoGravity = .resizeAspectFill
    backgroundColor = .black
    clipsToBounds = true
    addGestureRecognizer(UITapGestureRecognizer(target: self, action: #selector(tapped)))
    addGestureRecognizer(UIPinchGestureRecognizer(target: self, action: #selector(pinched)))
  }

  @objc private func tapped(_ gesture: UITapGestureRecognizer) {
    onTap?(gesture.location(in: self))
  }

  @objc private func pinched(_ gesture: UIPinchGestureRecognizer) {
    guard gesture.state == .changed else { return }
    onPinch?(gesture.scale)
    gesture.scale = 1
  }

  required init?(coder: NSCoder) {
    fatalError("init(coder:) is not supported")
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    onWindowChange?(window != nil)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    defer { onLayout?() }
    guard let connection = previewLayer.connection else { return }
    let orientation = window?.windowScene?.interfaceOrientation ?? .portrait
    if #available(iOS 17.0, *) {
      let angle: CGFloat
      switch orientation {
      case .landscapeRight: angle = 0
      case .landscapeLeft: angle = 180
      case .portraitUpsideDown: angle = 270
      default: angle = 90
      }
      if connection.isVideoRotationAngleSupported(angle) { connection.videoRotationAngle = angle }
    } else if connection.isVideoOrientationSupported {
      connection.videoOrientation = AVCaptureVideoOrientation(rawValue: orientation.rawValue) ?? .portrait
    }
  }
}
