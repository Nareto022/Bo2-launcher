package com.bo2launcher.app

import android.content.Context
import android.content.SharedPreferences

data class LauncherSettings(
    val discordAppId: String = "1581399876288385190",
    val bo2PackageName: String = "com.t6requiem.bo2arm",
    val details: String = "Zombies — Origins",
    val manualState: String = "T6 Requiem · Plutonium (Android)",
    val largeImageKey: String = "bo2_origins",
    val smallImageKey: String = "perk_juggernog",
    val autoLaunchEnabled: Boolean = true,
    val autoLaunchDelayMs: Long = 1500L,
    val clearPresenceOnExit: Boolean = true,
    val pollIntervalMs: Long = 2000L
)

class LauncherPrefs(context: Context) {
    private val prefs: SharedPreferences =
        context.getSharedPreferences("bo2_launcher_prefs", Context.MODE_PRIVATE)

    fun load(): LauncherSettings = LauncherSettings(
        discordAppId = prefs.getString("discord_app_id", "1581399876288385190")
            ?: "1581399876288385190",
        bo2PackageName = prefs.getString("bo2_package", "com.t6requiem.bo2arm")
            ?: "com.t6requiem.bo2arm",
        details = prefs.getString("presence_details", "Zombies — Origins")
            ?: "Zombies — Origins",
        manualState = prefs.getString("manual_state", "T6 Requiem · Plutonium (Android)")
            ?: "T6 Requiem · Plutonium (Android)",
        largeImageKey = prefs.getString("large_image_key", "bo2_origins")
            ?: "bo2_origins",
        smallImageKey = prefs.getString("small_image_key", "perk_juggernog")
            ?: "perk_juggernog",
        autoLaunchEnabled = prefs.getBoolean("auto_launch_enabled", true),
        autoLaunchDelayMs = prefs.getLong("auto_launch_delay_ms", 1500L),
        clearPresenceOnExit = prefs.getBoolean("clear_presence_on_exit", true),
        pollIntervalMs = prefs.getLong("poll_interval_ms", 2000L)
    )

    fun save(settings: LauncherSettings) {
        prefs.edit()
            .putString("discord_app_id", settings.discordAppId.trim())
            .putString("bo2_package", settings.bo2PackageName.trim())
            .putString("presence_details", settings.details.trim())
            .putString("manual_state", settings.manualState.trim())
            .putString("large_image_key", settings.largeImageKey.trim())
            .putString("small_image_key", settings.smallImageKey.trim())
            .putBoolean("auto_launch_enabled", settings.autoLaunchEnabled)
            .putLong("auto_launch_delay_ms", settings.autoLaunchDelayMs)
            .putBoolean("clear_presence_on_exit", settings.clearPresenceOnExit)
            .putLong("poll_interval_ms", settings.pollIntervalMs)
            .apply()
    }

    fun saveDiscordTokens(accessToken: String, refreshToken: String, username: String) {
        prefs.edit()
            .putString("discord_access_token", accessToken)
            .putString("discord_refresh_token", refreshToken)
            .putString("discord_username", username)
            .apply()
    }

    fun getAccessToken(): String? = prefs.getString("discord_access_token", null)
    fun getRefreshToken(): String? = prefs.getString("discord_refresh_token", null)
    fun getUsername(): String? = prefs.getString("discord_username", null)
}
