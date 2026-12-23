// The window tracking and preview clipping come from nitro-ui-camera (MIT, Jon Stuebe). See NOTICE.
package com.margelo.nitro.app.scanner

import android.content.Context
import android.graphics.Canvas
import androidx.camera.view.PreviewView
import com.margelo.nitro.renderer.NitroViewGroup

/** A CameraX `PreviewView` filling the view, and word of when it enters or leaves a window. */
internal class ScannerContainer(context: Context) : NitroViewGroup(context) {
  val previewView = PreviewView(context).apply {
    scaleType = PreviewView.ScaleType.FILL_CENTER
    // A TextureView, so the preview clips and stacks like any other view.
    implementationMode = PreviewView.ImplementationMode.COMPATIBLE
  }

  var onWindowChange: ((Boolean) -> Unit)? = null

  init {
    addView(previewView)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    onWindowChange?.invoke(true)
  }

  override fun onDetachedFromWindow() {
    onWindowChange?.invoke(false)
    super.onDetachedFromWindow()
  }

  // The preview isn't a NitroUI view, so it has no layout node: it fills this view.
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val width = MeasureSpec.getSize(widthMeasureSpec)
    val height = MeasureSpec.getSize(heightMeasureSpec)
    setMeasuredDimension(width, height)
    previewView.measure(
      MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
      MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY),
    )
  }

  // PreviewView fills by scaling its TextureView past its own edges.
  override fun dispatchDraw(canvas: Canvas) {
    val save = canvas.save()
    canvas.clipRect(0, 0, width, height)
    super.dispatchDraw(canvas)
    canvas.restoreToCount(save)
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    previewView.layout(0, 0, r - l, b - t)
  }
}
