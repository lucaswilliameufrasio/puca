package com.margelo.nitro.app.scanner

import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContract
import androidx.fragment.app.FragmentActivity
import java.util.UUID

/** Starts another screen and hands back its one result. */
internal fun <I, O> FragmentActivity.launchForResult(
  name: String,
  contract: ActivityResultContract<I, O>,
  input: I,
  onResult: (O) -> Unit,
) {
  var launcher: ActivityResultLauncher<I>? = null
  launcher = activityResultRegistry.register("$name.${UUID.randomUUID()}", contract) { result ->
    launcher?.unregister()
    onResult(result)
  }
  try {
    launcher.launch(input)
  } catch (error: RuntimeException) {
    launcher.unregister()
    throw error
  }
}
