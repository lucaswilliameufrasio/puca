// Adapted from nitro-ui-camera (MIT, Jon Stuebe). See NOTICE.
package com.margelo.nitro.app.scanner

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import androidx.activity.result.contract.ActivityResultContracts
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.Promise
import com.margelo.nitro.core.resolved

/**
 * Android doesn't say whether a denied permission can still be asked for. It
 * can't after a second denial, which shows as no rationale being due any more.
 */
internal class CameraPermissionRequest(private val activity: () -> FragmentActivity) {
  private var pending: Promise<CameraPermission>? = null

  fun current(): CameraPermission {
    val activity = activity()
    return when {
      activity.checkSelfPermission(PERMISSION) == PackageManager.PERMISSION_GRANTED -> CameraPermission.GRANTED
      activity.shouldShowRequestPermissionRationale(PERMISSION) -> CameraPermission.DENIED
      preferences(activity).getBoolean(BLOCKED, false) -> CameraPermission.BLOCKED
      else -> CameraPermission.UNDETERMINED
    }
  }

  fun request(): Promise<CameraPermission> {
    pending?.let { return it }
    val activity = activity()
    if (current() == CameraPermission.GRANTED) return Promise.resolved(CameraPermission.GRANTED)
    val rationaleBefore = activity.shouldShowRequestPermissionRationale(PERMISSION)
    val promise = Promise<CameraPermission>()
    pending = promise
    activity.launchForResult("puca.camera", ActivityResultContracts.RequestPermission(), PERMISSION) { granted ->
      pending = null
      val rationaleAfter = activity.shouldShowRequestPermissionRationale(PERMISSION)
      // Neither before nor after: the dialog was dismissed, which is no answer.
      if (granted || rationaleAfter) {
        preferences(activity).edit().remove(BLOCKED).apply()
      } else if (rationaleBefore) {
        preferences(activity).edit().putBoolean(BLOCKED, true).apply()
      }
      promise.resolve(current())
    }
    return promise
  }

  private fun preferences(context: Context) = context.getSharedPreferences("puca.permissions", Context.MODE_PRIVATE)

  private companion object {
    const val PERMISSION = Manifest.permission.CAMERA
    const val BLOCKED = "camera.blocked"
  }
}
