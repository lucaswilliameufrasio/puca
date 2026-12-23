internal import AVFoundation
internal import Foundation

/// The capture session behind one view. Session changes run on `queue`, as
/// `startRunning` blocks; events arrive on the main thread.
final class ScannerCamera: NSObject, AVCaptureMetadataOutputObjectsDelegate {
  let session = AVCaptureSession()
  private let queue = DispatchQueue(label: "puca.scanner.session", qos: .userInitiated)
  private let output = AVCaptureMetadataOutput()

  // Owned by `queue`.
  private var device: AVCaptureDevice?
  private var torch = false

  // Owned by the main thread.
  var scanning = true
  var onReady: ((Bool) -> Void)?
  var onCodes: (([ScannedCode]) -> Void)?
  var onError: ((ScannerError) -> Void)?
  private var observer: (any NSObjectProtocol)?

  override init() {
    super.init()
    observer = NotificationCenter.default.addObserver(
      forName: AVCaptureSession.runtimeErrorNotification, object: session, queue: .main
    ) { [weak self] notification in
      let error = notification.userInfo?[AVCaptureSessionErrorKey] as? NSError
      self?.onError?(ScannerError(code: .failed, message: error?.localizedDescription ?? "The camera stopped."))
    }
  }

  deinit {
    if let observer { NotificationCenter.default.removeObserver(observer) }
    let session = session
    queue.async { session.stopRunning() }
  }

  func start() {
    queue.async { [weak self] in self?.configureAndRun() }
  }

  func stop() {
    queue.async { [weak self] in
      guard let self, self.session.isRunning else { return }
      self.session.stopRunning()
    }
  }

  /// The part of the frame to read, in the output's own coordinates.
  func setRectOfInterest(_ rect: CGRect) {
    queue.async { [weak self] in self?.output.rectOfInterest = rect }
  }

  func setTorch(_ on: Bool) {
    queue.async { [weak self] in
      self?.torch = on
      self?.applyTorch()
    }
  }

  func metadataOutput(
    _ output: AVCaptureMetadataOutput, didOutput objects: [AVMetadataObject], from connection: AVCaptureConnection
  ) {
    guard scanning else { return }
    let codes = objects.compactMap { object -> ScannedCode? in
      guard let code = object as? AVMetadataMachineReadableCodeObject, let text = code.stringValue,
        let format = CodeFormat.camera.first(where: { $0.type == code.type })
      else { return nil }
      return ScannedCode(format: format.name, text: text, linear: format.linear)
    }
    let unique = CodeFormat.unique(codes)
    if !unique.isEmpty { onCodes?(unique) }
  }

  // MARK: Queue only

  private func configureAndRun() {
    guard AVCaptureDevice.authorizationStatus(for: .video) == .authorized else {
      return fail(.permission, "The app isn't allowed to use the camera.")
    }
    if device == nil {
      guard let camera = Self.backCamera() else { return fail(.unavailable, "This device has no back camera.") }
      do {
        try add(camera)
      } catch {
        return fail(.failed, "The camera couldn't open: \(error.localizedDescription)")
      }
    }
    if !session.isRunning { session.startRunning() }
    // When it couldn't start, the runtime error notification says why.
    guard session.isRunning else { return }
    applyTorch()
    let hasTorch = device?.hasTorch ?? false
    DispatchQueue.main.async { [weak self] in self?.onReady?(hasTorch) }
  }

  /// A virtual camera switches lenses by itself, so small codes focus up close.
  private static func backCamera() -> AVCaptureDevice? {
    AVCaptureDevice.DiscoverySession(
      deviceTypes: [.builtInTripleCamera, .builtInDualWideCamera, .builtInWideAngleCamera],
      mediaType: .video, position: .back
    ).devices.first
  }

  private func add(_ camera: AVCaptureDevice) throws {
    let input = try AVCaptureDeviceInput(device: camera)
    session.beginConfiguration()
    defer { session.commitConfiguration() }
    guard session.canAddInput(input), session.canAddOutput(output) else {
      throw CocoaError(.featureUnsupported)
    }
    if session.canSetSessionPreset(.hd1920x1080) { session.sessionPreset = .hd1920x1080 }
    session.addInput(input)
    session.addOutput(output)
    output.setMetadataObjectsDelegate(self, queue: .main)
    // Asking for a type the device can't read raises an exception.
    output.metadataObjectTypes = CodeFormat.camera.map(\.type).filter(output.availableMetadataObjectTypes.contains)
    device = camera

    try camera.lockForConfiguration()
    defer { camera.unlockForConfiguration() }
    if camera.isFocusModeSupported(.continuousAutoFocus) { camera.focusMode = .continuousAutoFocus }
    // A virtual camera starts on its ultra-wide lens; show what the main one does.
    if let main = camera.virtualDeviceSwitchOverVideoZoomFactors.first, camera.deviceType != .builtInWideAngleCamera {
      camera.videoZoomFactor = CGFloat(truncating: main)
    }
  }

  private func applyTorch() {
    guard let device, device.hasTorch, session.isRunning, (try? device.lockForConfiguration()) != nil else { return }
    device.torchMode = torch ? .on : .off
    device.unlockForConfiguration()
  }

  private func fail(_ code: ScannerErrorCode, _ message: String) {
    DispatchQueue.main.async { [weak self] in self?.onError?(ScannerError(code: code, message: message)) }
  }
}
