package com.margelo.nitro.app.scanner

import android.graphics.Bitmap
import androidx.camera.core.ImageProxy
import zxingcpp.BarcodeReader
import zxingcpp.BarcodeReader.Format

/** zxing-cpp, set up for the codes people meet. Not thread safe: one per thread. */
internal class CodeReader {
  private val reader = BarcodeReader(
    BarcodeReader.Options().apply {
      // Rare formats are left out: they "appear" in ordinary pictures.
      formats = setOf(
        Format.QR_CODE, Format.DATA_MATRIX, Format.AZTEC, Format.PDF_417,
        Format.EAN_UPC, Format.CODE_128, Format.CODE_39, Format.CODE_93,
        Format.CODABAR, Format.ITF, Format.DATA_BAR,
      )
      tryHarder = true
      tryRotate = true
      tryInvert = true
      tryDownscale = true
      // The part of a frame inside the aim is small, and a sharp code can still
      // fail at one size and read at another. The defaults only retry big images.
      downscaleThreshold = 200
      downscaleFactor = 2
      textMode = BarcodeReader.TextMode.PLAIN
    }
  )

  fun read(image: ImageProxy): Array<ScannedCode> = convert(reader.read(image))

  fun read(bitmap: Bitmap): Array<ScannedCode> = convert(reader.read(bitmap))

  private fun convert(results: List<BarcodeReader.Result>): Array<ScannedCode> =
    results
      .mapNotNull { result ->
        val text = result.text
        if (text.isNullOrEmpty()) null else ScannedCode(name(result.format), text, isLinear(result.format))
      }
      .distinct()
      .toTypedArray()

  private fun isLinear(format: Format): Boolean = !MATRIX.any { format.name.contains(it) }

  /** `EAN_13` to `EAN13`, `CODE_128` to `Code128`: the names iOS uses too. */
  private fun name(format: Format): String = when {
    format.name.startsWith("QR_CODE") -> "QRCode"
    format.name == "MICRO_QR_CODE" -> "MicroQRCode"
    format.name == "RMQR_CODE" -> "RMQRCode"
    format.name.startsWith("AZTEC") -> "Aztec"
    format.name.contains("PDF_417") -> "PDF417"
    format.name.startsWith("DATA_MATRIX") -> "DataMatrix"
    format.name.startsWith("DATA_BAR") -> "DataBar"
    format.name.startsWith("CODE_39") -> "Code39"
    format.name == "CODE_93" -> "Code93"
    format.name == "CODE_128" -> "Code128"
    format.name == "CODABAR" -> "Codabar"
    else -> format.name.replace("_", "")
  }

  private companion object {
    val MATRIX = listOf("QR", "AZTEC", "PDF_417", "DATA_MATRIX", "MAXI")
  }
}
