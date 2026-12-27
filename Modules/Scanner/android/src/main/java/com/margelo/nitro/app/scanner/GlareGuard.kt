package com.margelo.nitro.app.scanner

import android.util.Log
import androidx.camera.core.ImageProxy

/**
 * Finds how much darker the picture must be for the aim not to be washed out.
 * Some cameras expose for the whole scene whatever area they are told to measure,
 * and a lit screen then turns white. Used by the analysis thread only.
 */
internal class GlareGuard {
  /** In exposure stops, from 0 down to `DARKEST`. */
  var stops = 0f
    private set
  private var nextCheck = 0L

  /** Checks the frame's crop. True when `stops` changed. */
  fun check(image: ImageProxy, now: Long): Boolean {
    if (now < nextCheck) return false
    nextCheck = now + INTERVAL_MS
    val counts = histogram(image)
    val next = next(stops, counts)
    // Off unless asked for: adb shell setprop log.tag.PucaScanner DEBUG
    if (Log.isLoggable("PucaScanner", Log.DEBUG)) {
      val levels = listOf(5, 25, 50, 75, 95, 99).joinToString { "p$it=${percentile(counts, it)}" }
      Log.d("PucaScanner", "light $levels stops=$stops next=$next")
    }
    if (next == stops) return false
    stops = next
    return true
  }

  private fun histogram(image: ImageProxy): IntArray {
    val counts = IntArray(256)
    val plane = image.planes[0]
    val crop = image.cropRect
    for (y in crop.top until crop.bottom step SAMPLE) {
      for (x in crop.left until crop.right step SAMPLE) {
        counts[plane.buffer.get(y * plane.rowStride + x * plane.pixelStride).toInt() and 0xff]++
      }
    }
    return counts
  }

  private fun percentile(counts: IntArray, percent: Int): Int {
    var left = counts.sum() * percent / 100
    return counts.indices.firstOrNull { left -= counts[it]; left < 0 } ?: 255
  }

  private fun next(stops: Float, counts: IntArray): Float {
    val total = counts.sum()
    if (total == 0) return stops
    val white = (WHITE..255).sumOf { counts[it] }
    val light = (LIGHT..255).sumOf { counts[it] }
    return when {
      white > total * GLARE -> (stops - STEP_DOWN).coerceAtLeast(DARKEST)
      // Well below white, so going back up doesn't bring the glare back.
      light < total * GLARE -> (stops + STEP_UP).coerceAtMost(0f)
      else -> stops
    }
  }

  private companion object {
    /** The camera takes a few frames to follow a change. */
    const val INTERVAL_MS = 250L
    const val SAMPLE = 12
    /** Many cameras send video levels, where pure white is 235 and not 255. */
    const val WHITE = 230
    const val LIGHT = 180
    const val GLARE = 0.03
    const val STEP_DOWN = 0.5f
    const val STEP_UP = 0.25f
    const val DARKEST = -3f
  }
}
