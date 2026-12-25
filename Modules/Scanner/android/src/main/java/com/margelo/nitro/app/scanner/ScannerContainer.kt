// The window tracking and preview clipping come from nitro-ui-camera (MIT, Jon Stuebe). See NOTICE.
package com.margelo.nitro.app.scanner

import android.content.Context
import android.graphics.Canvas
import android.view.GestureDetector
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import androidx.camera.view.PreviewView
import com.margelo.nitro.renderer.NitroViewGroup

/** A CameraX `PreviewView` filling the view, its gestures, and word of when it enters or leaves a window. */
internal class ScannerContainer(context: Context) : NitroViewGroup(context) {
  val previewView = PreviewView(context).apply {
    scaleType = PreviewView.ScaleType.FILL_CENTER
    // A TextureView, so the preview clips and stacks like any other view.
    implementationMode = PreviewView.ImplementationMode.COMPATIBLE
  }

  val mark = FocusMark(context)

  var onWindowChange: ((Boolean) -> Unit)? = null

  /** How much a pinch grew since the last call. */
  var onPinch: ((Float) -> Unit)? = null
  var onTap: ((x: Float, y: Float) -> Unit)? = null
  var onLongPress: ((x: Float, y: Float) -> Unit)? = null

  /** How far a finger moved up since the last call, as a fraction of the height. */
  var onDrag: ((Float) -> Unit)? = null

  /** A second finger is a pinch, until all of them leave. */
  private var oneFinger = true

  private val pinch = ScaleGestureDetector(context, object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
    override fun onScale(detector: ScaleGestureDetector): Boolean {
      onPinch?.invoke(detector.scaleFactor)
      return true
    }
  })
  private val single = GestureDetector(context, object : GestureDetector.SimpleOnGestureListener() {
    override fun onDown(event: MotionEvent) = true
    override fun onSingleTapUp(event: MotionEvent): Boolean {
      onTap?.invoke(event.x, event.y)
      return true
    }

    override fun onLongPress(event: MotionEvent) {
      performHapticFeedback(HapticFeedbackConstants.LONG_PRESS)
      onLongPress?.invoke(event.x, event.y)
    }

    override fun onScroll(first: MotionEvent?, event: MotionEvent, distanceX: Float, distanceY: Float): Boolean {
      if (height > 0) onDrag?.invoke(distanceY / height)
      return true
    }
  })

  init {
    addView(previewView)
    addView(mark)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    onWindowChange?.invoke(true)
  }

  override fun onDetachedFromWindow() {
    onWindowChange?.invoke(false)
    super.onDetachedFromWindow()
  }

  // The preview has no touch handling of its own to keep.
  override fun onInterceptTouchEvent(event: MotionEvent) = true

  @android.annotation.SuppressLint("ClickableViewAccessibility") // The same actions have buttons in the app.
  override fun onTouchEvent(event: MotionEvent): Boolean {
    pinch.onTouchEvent(event)
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> oneFinger = true
      MotionEvent.ACTION_POINTER_DOWN -> {
        oneFinger = false
        val cancel = MotionEvent.obtain(event).apply { action = MotionEvent.ACTION_CANCEL }
        single.onTouchEvent(cancel)
        cancel.recycle()
      }
    }
    if (oneFinger) single.onTouchEvent(event)
    return true
  }

  // These aren't NitroUI views, so they have no layout node: they fill this view.
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val width = MeasureSpec.getSize(widthMeasureSpec)
    val height = MeasureSpec.getSize(heightMeasureSpec)
    setMeasuredDimension(width, height)
    val exactWidth = MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY)
    val exactHeight = MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY)
    previewView.measure(exactWidth, exactHeight)
    mark.measure(exactWidth, exactHeight)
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
    mark.layout(0, 0, r - l, b - t)
  }
}
