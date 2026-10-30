package com.omnio.app

import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
  // Back is handled below: the app has its own screens, not web history.
  override val handleBackNavigation: Boolean = false

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    // The app draws edge to edge (Android 15+ requires it), so keep the
    // web view clear of the status bar, the gesture bar and the keyboard.
    // The strips behind the system bars take the app's dark background.
    window.decorView.setBackgroundColor(Color.parseColor("#111217"))
    val content = findViewById<View>(android.R.id.content)
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime())
      view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
      WindowInsetsCompat.CONSUMED
    }
  }

  override fun onWebViewCreate(webView: WebView) {
    // In-app updates hand the downloaded APK to the system installer.
    webView.addJavascriptInterface(ApkInstaller(this), "OmnioAndroid")
    // Back closes the app's top sheet, dialog or page first (App.tsx sets
    // window.__omnioBack); with nothing left, the app goes to the background.
    onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
      override fun handleOnBackPressed() {
        webView.evaluateJavascript("(window.__omnioBack && window.__omnioBack()) === true") { handled ->
          if (handled != "true") moveTaskToBack(true)
        }
      }
    })
  }
}
