internal import UIKit

/// The square over the held area, with a sun that shows the brightness, as in the system's camera.
final class FocusMark: UIView {
  private var point = CGPoint.zero
  private var lineWidth: CGFloat = 1.5
  private var fade: DispatchWorkItem?

  /// From -1 to 1, the same as the camera's.
  var brightness = 0.0 {
    didSet {
      if brightness != oldValue, !isHidden { wake() }
    }
  }

  override init(frame: CGRect) {
    super.init(frame: frame)
    backgroundColor = .clear
    isOpaque = false
    isHidden = true
    isUserInteractionEnabled = false
    contentMode = .redraw
  }

  required init?(coder: NSCoder) {
    fatalError("init(coder:) is not supported")
  }

  func show(at point: CGPoint, locked: Bool) {
    self.point = point
    lineWidth = locked ? 3 : 1.5
    isHidden = false
    wake()
  }

  func hide() {
    fade?.cancel()
    isHidden = true
  }

  private func wake() {
    fade?.cancel()
    layer.removeAllAnimations()
    alpha = 1
    setNeedsDisplay()
    let later = DispatchWorkItem { [weak self] in
      UIView.animate(withDuration: 0.25) { self?.alpha = 0.55 }
    }
    fade = later
    DispatchQueue.main.asyncAfter(deadline: .now() + 1.5, execute: later)
  }

  override func draw(_ rect: CGRect) {
    UIColor(red: 1, green: 0.84, blue: 0.04, alpha: 1).set()
    let half: CGFloat = 38
    let travel: CGFloat = 60
    let square = UIBezierPath(rect: CGRect(x: point.x - half, y: point.y - half, width: half * 2, height: half * 2))
    square.lineWidth = lineWidth
    square.stroke()

    let side: CGFloat = point.x + half + 36 > bounds.width ? -1 : 1
    let sun = CGPoint(x: point.x + side * (half + 20), y: point.y - CGFloat(brightness) * travel)
    let lines = UIBezierPath()
    lines.lineWidth = lineWidth
    if sun.y - 14 > point.y - travel {
      lines.move(to: CGPoint(x: sun.x, y: point.y - travel))
      lines.addLine(to: CGPoint(x: sun.x, y: sun.y - 14))
    }
    if sun.y + 14 < point.y + travel {
      lines.move(to: CGPoint(x: sun.x, y: sun.y + 14))
      lines.addLine(to: CGPoint(x: sun.x, y: point.y + travel))
    }
    for ray in 0..<8 {
      let angle = CGFloat.pi * CGFloat(ray) / 4
      lines.move(to: CGPoint(x: sun.x + cos(angle) * 7, y: sun.y + sin(angle) * 7))
      lines.addLine(to: CGPoint(x: sun.x + cos(angle) * 10, y: sun.y + sin(angle) * 10))
    }
    lines.stroke()
    UIBezierPath(arcCenter: sun, radius: 4.5, startAngle: 0, endAngle: .pi * 2, clockwise: true).fill()
  }
}
