package com.margelo.nitro.app.scanner

import android.content.ContentResolver
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.Promise
import java.util.concurrent.Executors
import kotlin.math.max

/** Reads a picture the person chooses. Decoding happens off the main thread. */
internal class ImageScanner(private val activity: () -> FragmentActivity) {
  private val main = Handler(Looper.getMainLooper())

  fun scan(): Promise<ImageScan> {
    val promise = Promise<ImageScan>()
    val activity = activity()
    val request = PickVisualMediaRequest(PickVisualMedia.ImageOnly)
    activity.launchForResult("puca.image", PickVisualMedia(), request) { uri ->
      if (uri == null) {
        promise.resolve(ImageScan(true, emptyArray()))
        return@launchForResult
      }
      val resolver = activity.applicationContext.contentResolver
      worker.execute {
        val result = runCatching {
          val bitmap = decode(resolver, uri)
          try {
            CodeReader().read(bitmap)
          } finally {
            bitmap.recycle()
          }
        }.onFailure { Log.w("PucaScanner", "A picture couldn't be read", it) }
        main.post { result.fold({ promise.resolve(ImageScan(false, it)) }, promise::reject) }
      }
    }
    return promise
  }

  private fun decode(resolver: ContentResolver, uri: Uri): Bitmap {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    resolver.openInputStream(uri).use { BitmapFactory.decodeStream(it, null, bounds) }
    val options = BitmapFactory.Options().apply {
      inPreferredConfig = Bitmap.Config.ARGB_8888
      inSampleSize = 1
      while (max(bounds.outWidth, bounds.outHeight) / inSampleSize > MAX_SIDE) inSampleSize *= 2
    }
    val bitmap = resolver.openInputStream(uri).use { BitmapFactory.decodeStream(it, null, options) }
    checkNotNull(bitmap) { "The picture couldn't be opened." }
    if (bitmap.config == Bitmap.Config.ARGB_8888) return bitmap
    // HDR and 16-bit pictures ignore the preferred config, and the reader only takes this one.
    val converted = bitmap.copy(Bitmap.Config.ARGB_8888, false)
    bitmap.recycle()
    return checkNotNull(converted) { "The picture couldn't be converted." }
  }

  private companion object {
    const val MAX_SIDE = 3000
    val worker = Executors.newSingleThreadExecutor()
  }
}
