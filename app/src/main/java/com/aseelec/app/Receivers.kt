package com.aseelec.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** يستقبل تنبيه المباراة المجدول ويعرضه. */
class MatchReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val title = intent.getStringExtra("title").orEmpty().ifEmpty { "مباراة قادمة" }
        val body = intent.getStringExtra("body").orEmpty()
        val id = intent.getStringExtra("id").orEmpty()
        val notificationId = if (id.isEmpty()) 1000 else Math.abs(id.hashCode() % 100000)
        Notifications.show(context, notificationId, title, body)
    }
}

/** يعيد جدولة التذكيرات بعد إعادة تشغيل الجهاز. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            MatchReminders.restore(context)
        }
    }
}
