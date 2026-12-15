package com.bo2launcher.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

class PresenceForegroundService : Service() {

    companion object {
        const val CHANNEL_ID = "bo2_rich_presence_channel"
        const val NOTIFICATION_ID = 2025
        const val ACTION_START_PRESENCE = "action_start_presence"
        const val ACTION_STOP_PRESENCE = "action_stop_presence"
        const val EXTRA_SKIP_AUTO_LAUNCH = "extra_skip_auto_launch"

        private val _gameRunning = MutableStateFlow(false)
        val gameRunning: StateFlow<Boolean> = _gameRunning.asStateFlow()
    }

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private var monitorJob: Job? = null
    private var sessionStartEpochSec: Long = 0L
    private var serviceStartedAtMs: Long = 0L

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP_PRESENCE) {
            stopPresenceAndSelf(clearRpc = true)
            return START_NOT_STICKY
        }

        val prefs = LauncherPrefs(applicationContext)
        val settings = prefs.load()
        DiscordSdkManager.initialize(applicationContext, settings.discordAppId, prefs)

        sessionStartEpochSec = System.currentTimeMillis() / 1000L
        serviceStartedAtMs = System.currentTimeMillis()
        _gameRunning.value = true

        startForeground(NOTIFICATION_ID, buildNotification(settings))

        DiscordSdkManager.updateBlackOps2Presence(
            details = settings.details,
            state = settings.manualState,
            largeImageKey = settings.largeImageKey,
            smallImageKey = settings.smallImageKey,
            startTimestampEpochSec = sessionStartEpochSec
        )

        startMonitoringForegroundPackage(settings)
        return START_STICKY
    }

    private fun startMonitoringForegroundPackage(settings: LauncherSettings) {
        monitorJob?.cancel()
        monitorJob = scope.launch {
            // Ventana inicial de 15s para que T6 Requiem (DXVK/Plutonium) termine de abrir su Activity
            val coldBootGraceMs = 15_000L
            var consecutiveOutOfFocus = 0

            while (isActive) {
                delay(settings.pollIntervalMs.coerceAtLeast(1000L))
                val elapsedSinceStart = System.currentTimeMillis() - serviceStartedAtMs
                if (elapsedSinceStart < coldBootGraceMs) continue

                val foregroundPkg = detectTopPackageName(applicationContext)
                val isBo2Active = foregroundPkg == settings.bo2PackageName

                if (isBo2Active) {
                    consecutiveOutOfFocus = 0
                    if (!_gameRunning.value) {
                        _gameRunning.value = true
                        DiscordSdkManager.updateBlackOps2Presence(
                            details = settings.details,
                            state = settings.manualState,
                            largeImageKey = settings.largeImageKey,
                            smallImageKey = settings.smallImageKey,
                            startTimestampEpochSec = sessionStartEpochSec
                        )
                    }
                } else if (foregroundPkg != null && foregroundPkg != packageName) {
                    consecutiveOutOfFocus++
                    if (consecutiveOutOfFocus >= 3 && settings.clearPresenceOnExit) {
                        stopPresenceAndSelf(clearRpc = true)
                        break
                    }
                }
            }
        }
    }

    private fun detectTopPackageName(context: Context): String? {
        val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager ?: return null
        val endTime = System.currentTimeMillis()
        val startTime = endTime - 15_000L
        val events = usm.queryEvents(startTime, endTime)
        val event = UsageEvents.Event()
        var lastPkg: String? = null

        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            if (event.eventType == UsageEvents.Event.ACTIVITY_RESUMED) {
                lastPkg = event.packageName
            }
        }
        return lastPkg
    }

    private fun buildNotification(settings: LauncherSettings): Notification {
        val configIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra(EXTRA_SKIP_AUTO_LAUNCH, true)
        }
        val configPendingIntent = PendingIntent.getActivity(
            this,
            1,
            configIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val stopIntent = Intent(this, PresenceForegroundService::class.java).apply {
            action = ACTION_STOP_PRESENCE
        }
        val stopPendingIntent = PendingIntent.getService(
            this,
            2,
            stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle("BO2 Requiem Launcher · Rich Presence activo")
            .setContentText("${settings.details} — ${settings.manualState}")
            .setOngoing(true)
            .setContentIntent(configPendingIntent)
            .addAction(0, "Detener RPC", stopPendingIntent)
            .addAction(0, "Configurar", configPendingIntent)
            .build()
    }

    private fun stopPresenceAndSelf(clearRpc: Boolean) {
        monitorJob?.cancel()
        _gameRunning.value = false
        if (clearRpc) {
            DiscordSdkManager.clearPresence()
        }
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Discord Rich Presence",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Mantiene sincronizado tu estado de Black Ops 2 en Discord"
            }
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }
}
