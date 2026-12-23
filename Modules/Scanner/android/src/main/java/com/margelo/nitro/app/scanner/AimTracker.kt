package com.margelo.nitro.app.scanner

import android.graphics.Rect
import android.graphics.RectF
import android.view.View
import android.view.ViewTreeObserver
import androidx.camera.core.ImageProxy
import kotlin.math.roundToInt

/** Follows where `aim` is over the preview, as fractions of the preview's size. */
internal class AimTracker(private val preview: View, private val onChange: () -> Unit) {
  var aim: View? = null
    set(value) {
      field = value
      update()
    }

  /** Null reads the whole preview. Read by the analysis thread, never changed in place. */
  @Volatile
  var area: RectF? = null
    private set

  private val beforeDraw = ViewTreeObserver.OnPreDrawListener {
    update()
    true
  }

  fun start() = preview.viewTreeObserver.addOnPreDrawListener(beforeDraw)

  fun stop() = preview.viewTreeObserver.removeOnPreDrawListener(beforeDraw)

  private fun update() {
    val next = measure()
    if (next == area) return
    area = next
    onChange()
  }

  private fun measure(): RectF? {
    val aim = aim ?: return null
    if (!aim.isAttachedToWindow || aim.width == 0 || preview.width == 0 || preview.height == 0) return null
    val at = IntArray(2).also(aim::getLocationInWindow)
    val origin = IntArray(2).also(preview::getLocationInWindow)
    // A code that fills the frame to its edge still counts.
    val slack = SLACK_DP * preview.resources.displayMetrics.density
    val left = at[0] - origin[0] - slack
    val top = at[1] - origin[1] - slack
    return RectF(
      (left / preview.width).coerceIn(0f, 1f),
      (top / preview.height).coerceIn(0f, 1f),
      ((left + aim.width + 2 * slack) / preview.width).coerceIn(0f, 1f),
      ((top + aim.height + 2 * slack) / preview.height).coerceIn(0f, 1f),
    )
  }

  private companion object {
    const val SLACK_DP = 12
  }
}

/** Narrows the frame, already cropped to what the preview shows, to `area` of that. */
internal fun ImageProxy.cropTo(area: RectF) {
  val shown = cropRect
  // `area` is upright; the frame's pixels are turned by the sensor's rotation.
  val turned = when (imageInfo.rotationDegrees) {
    90 -> RectF(area.top, 1 - area.right, area.bottom, 1 - area.left)
    180 -> RectF(1 - area.right, 1 - area.bottom, 1 - area.left, 1 - area.top)
    270 -> RectF(1 - area.bottom, area.left, 1 - area.top, area.right)
    else -> area
  }
  val crop = Rect(
    shown.left + (turned.left * shown.width()).roundToInt(),
    shown.top + (turned.top * shown.height()).roundToInt(),
    shown.left + (turned.right * shown.width()).roundToInt(),
    shown.top + (turned.bottom * shown.height()).roundToInt(),
  )
  if (!crop.isEmpty) setCropRect(crop)
}
