package com.margelo.nitro.app.scanner

import android.Manifest
import android.content.pm.PackageManager
import android.os.SystemClock
import android.util.Log
import android.util.Size
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.CameraState
import androidx.camera.core.FocusMeteringAction
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.core.UseCaseGroup
import androidx.camera.core.resolutionselector.AspectRatioStrategy
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.Observer
import com.margelo.nitro.renderer.AndroidHost
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import kotlin.math.roundToInt

/**
 * The camera behind one view, bound to the Activity's lifecycle while the
 * view is in a window: CameraX closes it while the app is in the background.
 * Lives on the main Looper; only reading a frame leaves it.
 */
internal class ScannerCamera(
  private val previewView: PreviewView,
  private val onReady: (CameraAbilities) -> Unit,
  private val onCodes: (Array<ScannedCode>) -> Unit,
  private val onError: (ScannerError) -> Unit,
) {
  private val mainExecutor = ContextCompat.getMainExecutor(previewView.context)
  private val preview = Preview.Builder().build()
  private var provider: ProcessCameraProvider? = null
  private var camera: Camera? = null
  private var analysis: ImageAnalysis? = null
  private var worker: ExecutorService? = null
  private var active = false

  /** Read by the analysis thread. */
  @Volatile
  var scanning = true

  var torch = false
    set(value) {
      if (field == value) return
      field = value
      applyTorch()
    }

  /** From 1, the main lens as it is. */
  var zoom = 1f
    set(value) {
      if (field == value) return
      field = value
      applyZoom()
    }

  /** From -1 to 1, over all the camera's exposure compensation. */
  @Volatile
  var brightness = 0.0
    set(value) {
      if (field == value) return
      field = value
      applyBrightness()
    }

  /** What `GlareGuard` asked for; `brightness` adds to it. */
  private var glareStops = 0f

  val aim = AimTracker(previewView) { measureLightOnAim() }
  private val backToAim = Runnable { measureLightOnAim() }

  private val stateObserver = Observer<CameraState> { state ->
    val error = state.error ?: return@Observer
    // The camera reopens by itself after a recoverable error.
    if (error.type == CameraState.ErrorType.CRITICAL) {
      onError(ScannerError(ScannerErrorCode.FAILED, "The camera stopped (CameraX error ${error.code})."))
    }
  }

  fun start() {
    if (active) return
    active = true
    aim.start()
    val context = previewView.context
    if (ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
      onError(ScannerError(ScannerErrorCode.PERMISSION, "The app isn't allowed to use the camera."))
      return
    }
    val future = ProcessCameraProvider.getInstance(context)
    future.addListener({
      if (!active) return@addListener
      try {
        provider = future.get()
        // The view port needs the view's size, which is there after layout.
        previewView.post { bindSafely() }
      } catch (error: Exception) {
        failedToOpen(error)
      }
    }, mainExecutor)
  }

  fun stop() {
    if (!active) return
    active = false
    aim.stop()
    previewView.removeCallbacks(backToAim)
    camera?.cameraInfo?.cameraState?.removeObserver(stateObserver)
    camera = null
    analysis?.let {
      it.clearAnalyzer()
      provider?.unbind(preview, it)
    }
    analysis = null
    worker?.shutdown()
    worker = null
  }

  private fun bindSafely() {
    // Leaving and entering a window quickly posts this twice; binding twice fails.
    if (!active || analysis != null) return
    try {
      bind()
    } catch (error: Exception) {
      failedToOpen(error)
    }
  }

  private fun failedToOpen(error: Exception) {
    Log.w("PucaScanner", "The camera couldn't open", error)
    onError(ScannerError(ScannerErrorCode.FAILED, "The camera couldn't open: ${error.message}"))
  }

  private fun bind() {
    val provider = provider ?: return
    if (!provider.hasCamera(CameraSelector.DEFAULT_BACK_CAMERA)) {
      onError(ScannerError(ScannerErrorCode.UNAVAILABLE, "This device has no back camera."))
      return
    }
    val worker = Executors.newSingleThreadExecutor().also { this.worker = it }
    // A boleto's barcode has about 400 bars and spaces, and a tall screen shows less
    // than half of the frame's short side. 16:9 loses nothing the screen shows.
    val resolution = ResolutionSelector.Builder()
      .setAspectRatioStrategy(AspectRatioStrategy.RATIO_16_9_FALLBACK_AUTO_STRATEGY)
      .setResolutionStrategy(
        ResolutionStrategy(Size(2560, 1440), ResolutionStrategy.FALLBACK_RULE_CLOSEST_LOWER_THEN_HIGHER)
      )
      .build()
    val analysis = ImageAnalysis.Builder()
      .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
      .setResolutionSelector(resolution)
      .build()
      .also { this.analysis = it }
    val reader = CodeReader()
    val glare = GlareGuard()
    glareStops = 0f
    analysis.setAnalyzer(worker) { image -> analyze(reader, glare, image) }
    preview.surfaceProvider = previewView.surfaceProvider

    // Crops the frames to what the person sees, so a code off screen isn't read.
    val useCases = UseCaseGroup.Builder().addUseCase(preview).addUseCase(analysis)
    previewView.viewPort?.let(useCases::setViewPort)
    val bound = provider.bindToLifecycle(AndroidHost.activity, CameraSelector.DEFAULT_BACK_CAMERA, useCases.build())
    camera = bound
    bound.cameraInfo.cameraState.observeForever(stateObserver)
    applyTorch()
    applyZoom()
    applyBrightness()
    measureLightOnAim()
    onReady(
      CameraAbilities(
        bound.cameraInfo.hasFlashUnit(),
        clampZoom(MAX_ZOOM).toDouble(),
        bound.cameraInfo.exposureState.isExposureCompensationSupported,
      )
    )
  }

  fun clampZoom(zoom: Float): Float {
    val most = camera?.cameraInfo?.zoomState?.value?.maxZoomRatio ?: 1f
    return zoom.coerceIn(1f, minOf(most, MAX_ZOOM).coerceAtLeast(1f))
  }

  fun focusOnAim() {
    val area = aim.area ?: return focusAt(previewView.width / 2f, previewView.height / 2f)
    focusAt(area.centerX() * previewView.width, area.centerY() * previewView.height)
  }

  /** Focuses once and measures the light there, then goes back to following the aim. */
  fun focusAt(x: Float, y: Float) {
    val point = previewView.meteringPointFactory.createPoint(x, y)
    measure(
      FocusMeteringAction.Builder(point, FocusMeteringAction.FLAG_AF or FocusMeteringAction.FLAG_AE)
        .setAutoCancelDuration(FOCUS_MS, TimeUnit.MILLISECONDS)
        .build()
    )
    previewView.removeCallbacks(backToAim)
    previewView.postDelayed(backToAim, FOCUS_MS + 100)
  }

  /**
   * Exposes for what is in the aim: a lit screen in a dark room is washed out
   * otherwise. Leaves the focus alone, so it stays continuous.
   */
  private fun measureLightOnAim() {
    val area = aim.area ?: return
    if (previewView.width == 0) return
    val point = previewView.meteringPointFactory
      .createPoint(area.centerX() * previewView.width, area.centerY() * previewView.height, AIM_SIZE)
    measure(FocusMeteringAction.Builder(point, FocusMeteringAction.FLAG_AE).disableAutoCancel().build())
  }

  private fun measure(action: FocusMeteringAction) {
    val camera = camera ?: return
    // Some cameras only measure the whole picture.
    if (camera.cameraInfo.isFocusMeteringSupported(action)) camera.cameraControl.startFocusAndMetering(action)
  }

  private fun applyZoom() {
    camera?.cameraControl?.setZoomRatio(clampZoom(zoom))
  }

  private fun applyBrightness() {
    val camera = camera ?: return
    val state = camera.cameraInfo.exposureState
    if (!state.isExposureCompensationSupported) return
    val range = state.exposureCompensationRange
    val asked = if (brightness < 0) -brightness * range.lower else brightness * range.upper
    val index = asked + glareStops / state.exposureCompensationStep.toDouble()
    camera.cameraControl.setExposureCompensationIndex(index.roundToInt().coerceIn(range.lower, range.upper))
  }

  private fun analyze(reader: CodeReader, glare: GlareGuard, image: ImageProxy) {
    val codes = image.use {
      aim.area?.let(it::cropTo)
      // Once the person sets the brightness, it stays where they put it.
      if (brightness == 0.0 && glare.check(it, SystemClock.elapsedRealtime())) {
        val stops = glare.stops
        mainExecutor.execute {
          glareStops = stops
          applyBrightness()
        }
      }
      if (!scanning) return
      try {
        reader.read(it)
      } catch (error: RuntimeException) {
        // One unreadable frame; the next one gets its own chance.
        Log.w("PucaScanner", "A camera frame couldn't be read", error)
        return
      }
    }
    if (codes.isEmpty()) return
    mainExecutor.execute { if (active && scanning) onCodes(codes) }
  }

  private fun applyTorch() {
    val camera = camera ?: return
    if (camera.cameraInfo.hasFlashUnit()) camera.cameraControl.enableTorch(torch)
  }

  private companion object {
    const val MAX_ZOOM = 8f
    const val FOCUS_MS = 3000L
    /** Side of the light-measuring area, as a fraction of the picture. */
    const val AIM_SIZE = 0.3f
  }
}
