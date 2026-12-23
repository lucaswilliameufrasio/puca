package com.margelo.nitro.app.scanner

import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.invoke
import com.margelo.nitro.renderer.AndroidHost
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
    onReady = { hasTorch -> onReady?.invoke(hasTorch) },
    onCodes = { codes -> onCodes?.invoke(codes) },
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

  override var onReady: Callback<(hasTorch: Boolean) -> Unit>? = null
  override var onCodes: Callback<(codes: Array<ScannedCode>) -> Unit>? = null
  override var onError: Callback<(error: ScannerError) -> Unit>? = null

  init {
    nativeState.bind(this)
    container.onWindowChange = { inWindow -> if (inWindow) camera.start() else camera.stop() }
  }

  companion object : HybridScannerViewSpec.Companion {
    override fun constructor(): HybridScannerView {
      val container = ScannerContainer(AndroidHost.context)
      return HybridScannerView(container, ViewState(container))
    }
  }
}
