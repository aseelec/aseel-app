package com.aseelec.app

import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.webkit.JavascriptInterface
import android.widget.Toast
import java.io.File

/**
 * الجسر بين تطبيق الويب والشاشة الأصلية.
 * يُستدعى من JavaScript عبر window.AndroidApp
 */
class WebAppBridge(private val activity: Activity) {

    @JavascriptInterface
    fun appVersion(): String = BuildConfig.VERSION_NAME

    /** يجدول تذكيرات المباريات محلياً (AlarmManager). */
    @JavascriptInterface
    fun syncMatchReminders(json: String) {
        MatchReminders.sync(activity, json)
    }

    /**
     * يحفظ ملف نصي (نسخة احتياطية JSON) في مجلد التنزيلات ويعيد المسار،
     * أو نصاً فارغاً عند الفشل.
     */
    @JavascriptInterface
    fun saveExport(name: String, content: String): String {
        return try {
            val safe = name.replace(Regex("[^A-Za-z0-9._-]"), "_")
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, safe)
                    put(MediaStore.Downloads.MIME_TYPE, "application/json")
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/ASEEL EC")
                }
                val uri = activity.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                if (uri == null) return ""
                activity.contentResolver.openOutputStream(uri)?.use { it.write(content.toByteArray()) }
                "التنزيلات/ASEEL EC/$safe"
            } else {
                val dir = File(activity.getExternalFilesDir(null), "exports")
                if (!dir.exists()) dir.mkdirs()
                val file = File(dir, safe)
                file.writeText(content)
                file.absolutePath
            }
        } catch (e: Exception) {
            ""
        }
    }

    @JavascriptInterface
    fun toast(message: String) {
        activity.runOnUiThread {
            Toast.makeText(activity, message, Toast.LENGTH_SHORT).show()
        }
    }

    @JavascriptInterface
    fun openUrl(url: String) {
        activity.runOnUiThread {
            try {
                activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
            } catch (e: Exception) {
                // رابط غير قابل للفتح
            }
        }
    }
}
