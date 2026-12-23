internal import AVFoundation
internal import Foundation
internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

final class HybridScanner: HybridScannerSpec {
  private var permissionRequest: (any Promise<CameraPermission>)?
  private var imageScanner: ImageScanner?

  var language: String { Locale.preferredLanguages.first ?? "en" }
  var onBack: (any Callback<(), Void>)?

  private static var permission: CameraPermission {
    switch AVCaptureDevice.authorizationStatus(for: .video) {
    case .authorized: return .granted
    case .notDetermined: return .undetermined
    // iOS asks once. After that only Settings changes the answer.
    default: return .blocked
    }
  }

  func getPermission() throws -> CameraPermission { Self.permission }

  func requestPermission() throws -> any Promise<CameraPermission> {
    if Self.permission != .undetermined {
      return Promise___Scanner__CameraPermission.resolved(with: Self.permission)
    }
    if let permissionRequest { return permissionRequest }
    let promise = Promise___Scanner__CameraPermission.pending()
    permissionRequest = promise
    AVCaptureDevice.requestAccess(for: .video) { _ in
      DispatchQueue.main.async { [weak self] in
        self?.permissionRequest = nil
        promise.resolve(result: Self.permission)
      }
    }
    return promise
  }

  func scanImage() throws -> any Promise<ImageScan> {
    guard let presenter = Self.topViewController else {
      throw RuntimeError("There is no window to show the photo picker in.")
    }
    let promise = Promise___Scanner__ImageScan.pending()
    let scanner = ImageScanner { [weak self] result in
      self?.imageScanner = nil
      switch result {
      case .success(let scan): promise.resolve(result: scan)
      case .failure(let error): promise.reject(error: error)
      }
    }
    imageScanner = scanner
    scanner.present(from: presenter)
    return promise
  }

  func copy(text: String) throws {
    UIPasteboard.general.string = text
  }

  func share(text: String) throws {
    guard let presenter = Self.topViewController else { return }
    let sheet = UIActivityViewController(activityItems: [text], applicationActivities: nil)
    // iPad shows it as a popover, which needs somewhere to point at.
    sheet.popoverPresentationController?.sourceView = presenter.view
    sheet.popoverPresentationController?.sourceRect = CGRect(
      x: presenter.view.bounds.midX, y: presenter.view.bounds.maxY, width: 0, height: 0)
    presenter.present(sheet, animated: true)
  }

  func confirm() throws {
    UINotificationFeedbackGenerator().notificationOccurred(.success)
  }

  func announce(text: String) throws {
    UIAccessibility.post(notification: .announcement, argument: text)
  }

  func describeButton(view: any HybridViewSpec, label: String, selected: Bool) throws {
    let native = view.view
    native.isAccessibilityElement = true
    native.accessibilityLabel = label
    native.accessibilityTraits = selected ? [.button, .selected] : .button
  }

  private static var topViewController: UIViewController? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    let scene = scenes.first { $0.activationState == .foregroundActive } ?? scenes.first
    var top = scene?.windows.first(where: \.isKeyWindow)?.rootViewController
    while let presented = top?.presentedViewController { top = presented }
    return top
  }
}
