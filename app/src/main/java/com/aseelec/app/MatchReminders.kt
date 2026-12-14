package com.aseelec.app

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray

/**
 * تذكيرات المباريات: جدولة محلية على الجهاز عبر AlarmManager.
 * لا تحتاج أي خدمة خارجية، وتعمل دون اتصال.
 */
object MatchReminders {

    const val CHANNEL_ID = "aseel_matches"
    private const val PREFS = "aseel_prefs"
    private const val KEY_SCHEDULE = "schedule_json"

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = context.getSystemService(NotificationManager::class.java) ?: return
            val channel = NotificationChannel(
                CHANNEL_ID,
                "تذكير المباريات",
                NotificationManager.IMPORTANCE_DEFAULT
            )
            channel.description = "تنبيه قبل مواعيد مباريات النادي"
            manager.createNotificationChannel(channel)
        }
    }

    /** يستبدل كل التذكيرات المجدولة بقائمة جديدة قادمة من تطبيق الويب. */
    fun sync(context: Context, json: String) {
        try {
            cancelAll(context)
            val array = JSONArray(json)
            val kept = JSONArray()
            val now = System.currentTimeMillis()
            for (i in 0 until array.length()) {
                val item = array.getJSONObject(i)
                val id = item.optString("id")
                val time = item.optLong("time")
                if (id.isEmpty() || time <= now + 1000L) continue
                kept.put(item)
            }
            val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            prefs.edit().putString(KEY_SCHEDULE, kept.toString()).apply()
            scheduleAll(context, kept)
        } catch (e: Exception) {
            // بيانات غير صالحة: لا نجدول شيئاً
        }
    }

    /** يعيد الجدولة من القائمة المحفوظة (بعد إعادة تشغيل الجهاز). */
    fun restore(context: Context) {
        try {
            val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val raw = prefs.getString(KEY_SCHEDULE, null) ?: return
            scheduleAll(context, JSONArray(raw))
        } catch (e: Exception) {
        }
    }

    private fun scheduleAll(context: Context, array: JSONArray) {
        val manager = context.getSystemService(AlarmManager::class.java) ?: return
        val now = System.currentTimeMillis()
        for (i in 0 until array.length()) {
            val item = array.getJSONObject(i)
            val id = item.optString("id")
            val time = item.optLong("time")
            if (id.isEmpty() || time <= now) continue
            val intent = Intent(context, MatchReminderReceiver::class.java).apply {
                action = "aseel.match.$id"
                putExtra("id", id)
                putExtra("title", item.optString("title"))
                putExtra("body", item.optString("body"))
            }
            val pending = PendingIntent.getBroadcast(
                context,
                requestCode(id),
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, time, pending)
        }
    }

    fun cancelAll(context: Context) {
        try {
            val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val raw = prefs.getString(KEY_SCHEDULE, null)
            if (raw != null) {
                val array = JSONArray(raw)
                val manager = context.getSystemService(AlarmManager::class.java)
                for (i in 0 until array.length()) {
                    val id = array.getJSONObject(i).optString("id")
                    if (id.isEmpty()) continue
                    val intent = Intent(context, MatchReminderReceiver::class.java).apply {
                        action = "aseel.match.$id"
                    }
                    val pending = PendingIntent.getBroadcast(
                        context,
                        requestCode(id),
                        intent,
                        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                    )
                    manager?.cancel(pending)
                    pending.cancel()
                }
            }
        } catch (e: Exception) {
        }
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        prefs.edit().putString(KEY_SCHEDULE, "[]").apply()
    }

    private fun requestCode(id: String): Int = id.hashCode()
}
