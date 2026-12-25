package com.margelo.nitro.app.scanner

import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.invoke
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState

class HybridScannerView
private constructor(
  container: ScannerContainer,
  override val nativeState: ViewState,
) : HybridScannerViewSpec(), NativeView, ViewOperations by nativeState {
  private val camera = ScannerCamera(
    container.previewView,
    container.mark,
    onReady = { abilities -> onReady?.invoke(abilities) },
    onCodes = { codes -> onCodes?.invoke(codes) },
    onHold = { hold -> onHold?.invoke(hold) },
    onBrightness = { brightness -> onBrightness?.invoke(brightness) },
    onError = { error -> onError?.invoke(error) },
  )

  override var scanning: Boolean
    get() = camera.scanning
    set(value) {
      camera.scanning = value
    }

  override var torch: Boolean
    get() = camera.torch
    set(value) {
      camera.torch = value
    }

  override var zoom: Double
    get() = camera.zoom.toDouble()
    set(value) {
      camera.zoom = value.toFloat()
    }

  override var brightness: Double
    get() = camera.brightness
    set(value) {
      camera.brightness = value
    }

  override var aim: HybridViewSpec? = null
    set(value) {
      field = value
      camera.aim.aim = (value as? NativeView)?.nativeState?.view
    }

  override var onReady: Callback<(abilities: CameraAbilities) -> Unit>? = null
  override var onZoom: Callback<(zoom: Double) -> Unit>? = null
  override var onBrightness: Callback<(brightness: Double) -> Unit>? = null
  override var onHold: Callback<(hold: FocusHold) -> Unit>? = null
  override var onCodes: Callback<(codes: Array<ScannedCode>) -> Unit>? = null
  override var onError: Callback<(error: ScannerError) -> Unit>? = null

  init {
    nativeState.bind(this)
    container.onWindowChange = { inWindow -> if (inWindow) camera.start() else camera.stop() }
    container.onTap = { x, y -> camera.holdAt(x, y, lock = false) }
    container.onLongPress = { x, y -> camera.holdAt(x, y, lock = true) }
    // Half the height goes from the middle to one end.
    container.onDrag = { up -> camera.dragBrightness(up * 2) }
    container.onPinch = { factor ->
      val zoom = camera.clampZoom(camera.zoom * factor)
      camera.zoom = zoom
      onZoom?.invoke(zoom.toDouble())
    }
  }

  override fun focus() = camera.focusOnAim()

  companion object : HybridScannerViewSpec.Companion {
    override fun constructor(): HybridScannerView {
      val container = ScannerContainer(AndroidHost.context)
      return HybridScannerView(container, ViewState(container))
    }
  }
}
