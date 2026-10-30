package com.omnio.app

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.webkit.JavascriptInterface
import androidx.core.content.FileProvider
import java.io.File

// Lets the web view hand a downloaded update to Android's package
// installer (window.OmnioAndroid.installApk). Only files inside the app's
// own cache folder are accepted, which is where updates are downloaded.
class ApkInstaller(private val activity: Activity) {
  /**
   * "started" when the installer opened, "needs-permission" when the user
   * first has to allow Omnio to install apps (Settings opens for that),
   * "rejected" for a path outside the cache folder or a missing file.
   */
  @JavascriptInterface
  fun installApk(path: String): String {
    val file = File(path).canonicalFile
    val cache = activity.cacheDir.canonicalFile
    if (!file.path.startsWith(cache.path + File.separator) || !file.isFile || !file.name.endsWith(".apk")) {
      return "rejected"
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !activity.packageManager.canRequestPackageInstalls()) {
      activity.runOnUiThread {
        activity.startActivity(
          Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${activity.packageName}"))
        )
      }
      return "needs-permission"
    }
    val uri = FileProvider.getUriForFile(activity, "${activity.packageName}.fileprovider", file)
    val intent = Intent(Intent.ACTION_VIEW)
      .setDataAndType(uri, "application/vnd.android.package-archive")
      .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
    activity.runOnUiThread { activity.startActivity(intent) }
    return "started"
  }
}
