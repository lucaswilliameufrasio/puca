internal import Foundation
internal import NitroModules
internal import OSLog
internal import PhotosUI
internal import UIKit
internal import UniformTypeIdentifiers
internal import Vision

/// Shows the system photo picker, which needs no permission, and reads the
/// picture with Vision off the main thread. Finishes once, on the main thread.
final class ImageScanner: NSObject, PHPickerViewControllerDelegate {
  private let completion: (Result<ImageScan, any Error>) -> Void

  init(completion: @escaping (Result<ImageScan, any Error>) -> Void) {
    self.completion = completion
  }

  func present(from presenter: UIViewController) {
    var configuration = PHPickerConfiguration()
    configuration.filter = .images
    let picker = PHPickerViewController(configuration: configuration)
    picker.delegate = self
    // Full screen, so it can't be swiped away without telling the delegate.
    picker.modalPresentationStyle = .fullScreen
    presenter.present(picker, animated: true)
  }

  func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
    picker.dismiss(animated: true)
    guard let provider = results.first?.itemProvider else {
      return completion(.success(ImageScan(cancelled: true, codes: [])))
    }
    provider.loadDataRepresentation(forTypeIdentifier: UTType.image.identifier) { data, error in
      let result = Result {
        guard let data else { throw error ?? RuntimeError("The picture couldn't be opened.") }
        return ImageScan(cancelled: false, codes: try Self.read(data))
      }
      if case .failure(let error) = result {
        Logger(subsystem: "PucaScanner", category: "image").warning("A picture couldn't be read: \(error, privacy: .public)")
      }
      DispatchQueue.main.async { self.completion(result) }
    }
  }

  private static func read(_ data: Data) throws -> [ScannedCode] {
    let request = VNDetectBarcodesRequest()
    #if targetEnvironment(simulator)
      // Newer revisions need hardware the simulator doesn't have.
      request.revision = VNDetectBarcodesRequestRevision1
    #endif
    let supported = try request.supportedSymbologies()
    request.symbologies = CodeFormat.image.map(\.type).filter(supported.contains)
    // The handler reads the picture's own rotation from its data.
    try VNImageRequestHandler(data: data).perform([request])
    let codes = (request.results ?? []).compactMap { observation -> ScannedCode? in
      guard let text = observation.payloadStringValue,
        let format = CodeFormat.image.first(where: { $0.type == observation.symbology })
      else { return nil }
      return ScannedCode(format: format.name, text: text, linear: format.linear)
    }
    return CodeFormat.unique(codes)
  }
}
