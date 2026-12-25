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
  private var zoom = 1.0
  private var brightness = 0.0
  /// The zoom factor at which the main lens takes over; 1 on a single camera.
  private var mainLens = 1.0

  // Owned by the main thread.
  var scanning = true
  var onReady: ((CameraAbilities) -> Void)?
  var isAimedAt: ((AVMetadataObject) -> Bool)?
  var onCodes: (([ScannedCode]) -> Void)?
  var onError: ((ScannerError) -> Void)?
  /// The camera points at something else since `watchScene(true)`.
  var onSceneChange: (() -> Void)?
  private var observers: [any NSObjectProtocol] = []

  override init() {
    super.init()
    observers.append(NotificationCenter.default.addObserver(
      forName: AVCaptureSession.runtimeErrorNotification, object: session, queue: .main
    ) { [weak self] notification in
      let error = notification.userInfo?[AVCaptureSessionErrorKey] as? NSError
      self?.onError?(ScannerError(code: .failed, message: error?.localizedDescription ?? "The camera stopped."))
    })
    observers.append(NotificationCenter.default.addObserver(
      forName: AVCaptureDevice.subjectAreaDidChangeNotification, object: nil, queue: .main
    ) { [weak self] _ in self?.onSceneChange?() })
  }

  deinit {
    observers.forEach(NotificationCenter.default.removeObserver)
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

  /// From 1, the main lens as it is.
  func setZoom(_ zoom: Double) {
    queue.async { [weak self] in
      self?.zoom = zoom
      self?.applyZoom()
    }
  }

  /// From -1 to 1.
  func setBrightness(_ brightness: Double) {
    queue.async { [weak self] in
      self?.brightness = brightness
      self?.applyBrightness()
    }
  }

  func watchScene(_ on: Bool) {
    queue.async { [weak self] in
      self?.change { $0.isSubjectAreaChangeMonitoringEnabled = on }
    }
  }

  /// Measures the light at a point of the device's own coordinates, and focuses there too if asked.
  func pointOfInterest(_ point: CGPoint, refocus: Bool) {
    queue.async { [weak self] in
      self?.change { device in
        if device.isExposurePointOfInterestSupported, device.isExposureModeSupported(.continuousAutoExposure) {
          device.exposurePointOfInterest = point
          device.exposureMode = .continuousAutoExposure
        }
        // Stays continuous: a fixed focus would miss the next code.
        if refocus, device.isFocusPointOfInterestSupported, device.isFocusModeSupported(.continuousAutoFocus) {
          device.focusPointOfInterest = point
          device.focusMode = .continuousAutoFocus
        }
      }
    }
  }

  func metadataOutput(
    _ output: AVCaptureMetadataOutput, didOutput objects: [AVMetadataObject], from connection: AVCaptureConnection
  ) {
    guard scanning else { return }
    let codes = objects.compactMap { object -> ScannedCode? in
      guard let code = object as? AVMetadataMachineReadableCodeObject, let text = code.stringValue,
        let format = CodeFormat.camera.first(where: { $0.type == code.type }), isAimedAt?(code) ?? true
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
    applyZoom()
    applyBrightness()
    guard let device else { return }
    let abilities = CameraAbilities(hasTorch: device.hasTorch, maxZoom: maxZoom(device), canSetBrightness: true)
    DispatchQueue.main.async { [weak self] in self?.onReady?(abilities) }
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
      mainLens = main.doubleValue
      camera.videoZoomFactor = mainLens
    }
  }

  private func change(_ apply: (AVCaptureDevice) -> Void) {
    guard let device, session.isRunning, (try? device.lockForConfiguration()) != nil else { return }
    apply(device)
    device.unlockForConfiguration()
  }

  private func applyTorch() {
    change { if $0.hasTorch { $0.torchMode = torch ? .on : .off } }
  }

  private func maxZoom(_ device: AVCaptureDevice) -> Double {
    max(1, min(8, device.maxAvailableVideoZoomFactor / mainLens))
  }

  private func applyZoom() {
    change { $0.videoZoomFactor = mainLens * min(max(zoom, 1), maxZoom($0)) }
  }

  private func applyBrightness() {
    // The full range, 8 stops each way, is far more than a scan needs.
    change { $0.setExposureTargetBias(Float(min(max(brightness * 3, Double($0.minExposureTargetBias)), Double($0.maxExposureTargetBias)))) }
  }

  private func fail(_ code: ScannerErrorCode, _ message: String) {
    DispatchQueue.main.async { [weak self] in self?.onError?(ScannerError(code: code, message: message)) }
  }
}
