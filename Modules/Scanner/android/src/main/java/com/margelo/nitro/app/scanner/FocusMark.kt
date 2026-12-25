package com.margelo.nitro.app.scanner

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.view.View
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/** The square over the held area, with a sun that shows the brightness, as in the iPhone's camera. */
internal class FocusMark(context: Context) : View(context) {
  private val density = resources.displayMetrics.density
  private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = Color.parseColor("#FFD60A")
    style = Paint.Style.STROKE
  }
  private val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = line.color }
  private val fade = Runnable { animate().alpha(FADED).setDuration(250).start() }
  private var atX = 0f
  private var atY = 0f

  /** From -1 to 1, the same as the camera's. */
  var brightness = 0f
    set(value) {
      if (field == value) return
      field = value
      if (visibility == VISIBLE) wake()
    }

  init {
    visibility = INVISIBLE
    // The app says in words what this shows.
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
  }

  fun show(x: Float, y: Float, locked: Boolean) {
    atX = x
    atY = y
    line.strokeWidth = (if (locked) 3f else 1.5f) * density
    visibility = VISIBLE
    wake()
  }

  fun hide() {
    removeCallbacks(fade)
    visibility = INVISIBLE
  }

  private fun wake() {
    removeCallbacks(fade)
    animate().cancel()
    alpha = 1f
    postDelayed(fade, 1500)
    invalidate()
  }

  override fun onDetachedFromWindow() {
    removeCallbacks(fade)
    super.onDetachedFromWindow()
  }

  override fun onDraw(canvas: Canvas) {
    val half = 38 * density
    canvas.drawRect(atX - half, atY - half, atX + half, atY + half, line)
    val side = if (atX + half + 36 * density > width) -1 else 1
    val sunX = atX + side * (half + 20 * density)
    val travel = 60 * density
    val sunY = atY - brightness * travel
    val gap = 14 * density
    if (sunY - gap > atY - travel) canvas.drawLine(sunX, atY - travel, sunX, sunY - gap, line)
    if (sunY + gap < atY + travel) canvas.drawLine(sunX, sunY + gap, sunX, atY + travel, line)
    canvas.drawCircle(sunX, sunY, 4.5f * density, fill)
    for (ray in 0 until 8) {
      val x = cos(PI * ray / 4).toFloat() * density
      val y = sin(PI * ray / 4).toFloat() * density
      canvas.drawLine(sunX + x * 7, sunY + y * 7, sunX + x * 10, sunY + y * 10, line)
    }
  }

  private companion object {
    const val FADED = 0.55f
  }
}
