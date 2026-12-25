package com.margelo.nitro.app.scanner

import androidx.camera.core.ImageProxy
import kotlin.math.abs

/**
 * Tells when the camera points at something else than when it was made. iOS has
 * this in the system. Used by the analysis thread only.
 */
internal class SceneWatch {
  private var first: FloatArray? = null
  private var different = 0

  /** Checks the frame's crop. */
  fun changed(image: ImageProxy): Boolean {
    val now = summary(image)
    val before = first
    if (before == null) {
      first = now
      return false
    }
    var difference = 0f
    for (cell in now.indices) difference += abs(now[cell] - before[cell])
    different = if (difference / now.size > DIFFERENT) different + 1 else 0
    return different >= FRAMES
  }

  /** The light in each cell of a grid, over the picture's mean: brighter all over isn't another scene. */
  private fun summary(image: ImageProxy): FloatArray {
    val plane = image.planes[0]
    val crop = image.cropRect
    val cellWidth = crop.width() / GRID
    val cellHeight = crop.height() / GRID
    val cells = FloatArray(GRID * GRID) { cell ->
      val left = crop.left + cell % GRID * cellWidth
      val top = crop.top + cell / GRID * cellHeight
      var sum = 0
      var count = 0
      for (y in top until top + cellHeight step SAMPLE) {
        for (x in left until left + cellWidth step SAMPLE) {
          sum += plane.buffer.get(y * plane.rowStride + x * plane.pixelStride).toInt() and 0xff
          count++
        }
      }
      if (count == 0) 0f else sum.toFloat() / count
    }
    val mean = cells.average().toFloat().coerceAtLeast(1f)
    for (cell in cells.indices) cells[cell] /= mean
    return cells
  }

  private companion object {
    const val GRID = 8
    const val SAMPLE = 16
    const val DIFFERENT = 0.4f
    /** About half a second, so a shaking hand isn't another scene. */
    const val FRAMES = 12
  }
}
