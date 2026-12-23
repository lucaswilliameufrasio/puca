package com.margelo.nitro.app.scanner

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.os.Build
import android.view.HapticFeedbackConstants
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityNodeInfo
import androidx.activity.OnBackPressedCallback
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.Promise
import com.margelo.nitro.core.invoke
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.NativeView

class HybridScanner : HybridScannerSpec() {
  private val permission = CameraPermissionRequest { AndroidHost.activity }
  private val images = ImageScanner { AndroidHost.activity }

  override val language: String
    get() = AndroidHost.activity.resources.configuration.locales[0].toLanguageTag()

  private var back: OnBackPressedCallback? = null

  override var onBack: Callback<() -> Unit>? = null
    set(value) {
      field = value
      back?.remove()
      back = null
      if (value == null) return
      back = object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() = value.invoke()
      }.also { AndroidHost.activity.onBackPressedDispatcher.addCallback(it) }
    }

  override fun getPermission(): CameraPermission = permission.current()

  override fun requestPermission(): Promise<CameraPermission> = permission.request()

  override fun scanImage(): Promise<ImageScan> = images.scan()

  override fun copy(text: String) {
    val clipboard = AndroidHost.activity.getSystemService(ClipboardManager::class.java)
    clipboard.setPrimaryClip(ClipData.newPlainText("Puçá", text))
  }

  override fun share(text: String) {
    val send = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
    AndroidHost.activity.startActivity(Intent.createChooser(send, null))
  }

  override fun confirm() {
    val feedback =
      if (Build.VERSION.SDK_INT >= 30) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.VIRTUAL_KEY
    AndroidHost.activity.window.decorView.performHapticFeedback(feedback)
  }

  @Suppress("DEPRECATION") // Its replacement, live regions, needs a view that changes text.
  override fun announce(text: String) {
    AndroidHost.activity.window.decorView.announceForAccessibility(text)
  }

  override fun describeButton(view: HybridViewSpec, label: String, selected: Boolean) {
    val native = (view as NativeView).nativeState.view
    native.contentDescription = label
    native.isSelected = selected
    native.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
    native.accessibilityDelegate = ButtonDelegate
    // The label already says what the button's own text would repeat.
    if (native is ViewGroup) {
      for (index in 0 until native.childCount) {
        native.getChildAt(index).importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
      }
    }
  }

  /** Screen readers tap the middle of a view that has no click action, which NitroUI's gestures see. */
  private object ButtonDelegate : View.AccessibilityDelegate() {
    override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
      super.onInitializeAccessibilityNodeInfo(host, info)
      info.className = "android.widget.Button"
    }
  }

  companion object : HybridScannerSpec.Companion {
    override fun constructor() = HybridScanner()
  }
}
