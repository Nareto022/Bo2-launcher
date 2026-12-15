package com.bo2launcher.app

import android.content.Context
import android.content.Intent
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

data class DiscordSessionState(
    val sdkReady: Boolean = false,
    val connected: Boolean = false,
    val username: String? = null,
    val statusText: String = "Inicializando SDK..."
)

object DiscordSdkManager {
    private val _session = MutableStateFlow(DiscordSessionState())
    val session: StateFlow<DiscordSessionState> = _session.asStateFlow()

    private val sdkScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private var callbackLoopJob: Job? = null
    private var nativeLoaded = false
    private var initializedAppId: String? = null
    private var appPrefs: LauncherPrefs? = null

    init {
        try {
            System.loadLibrary("discord_partner_sdk")
            System.loadLibrary("bo2_discord_jni")
            nativeLoaded = true
        } catch (_: UnsatisfiedLinkError) {
            nativeLoaded = false
        }
    }

    fun initialize(context: Context, appId: String, prefs: LauncherPrefs) {
        appPrefs = prefs
        if (!nativeLoaded) {
            _session.value = DiscordSessionState(
                sdkReady = false,
                connected = false,
                statusText = "Falta libdiscord_partner_sdk.so en app/src/main/cpp/discord_social_sdk"
            )
            return
        }

        if (initializedAppId == appId && _session.value.sdkReady) return
        initializedAppId = appId

        val parsedId = appId.trim().toLongOrNull() ?: 0L
        if (parsedId == 0L) {
            _session.value = DiscordSessionState(
                sdkReady = false,
                connected = false,
                statusText = "Application ID inválido"
            )
            return
        }

        nativeInitialize(parsedId)
        startCallbackLoop()

        val savedToken = prefs.getAccessToken()
        val savedUser = prefs.getUsername()
        if (!savedToken.isNullOrBlank()) {
            nativeConnectWithToken(savedToken)
            _session.value = DiscordSessionState(
                sdkReady = true,
                connected = true,
                username = savedUser ?: "Conectado",
                statusText = "Sesión lista para Rich Presence"
            )
        } else {
            _session.value = DiscordSessionState(
                sdkReady = true,
                connected = false,
                username = null,
                statusText = "SDK listo · Inicia sesión con Discord"
            )
        }
    }

    private fun startCallbackLoop() {
        if (callbackLoopJob?.isActive == true) return
        callbackLoopJob = sdkScope.launch {
            while (isActive) {
                if (nativeLoaded) {
                    nativeRunCallbacks()
                }
                delay(30L)
            }
        }
    }

    fun beginOAuthLogin(context: Context, appId: String) {
        if (!nativeLoaded) return
        val parsedId = appId.trim().toLongOrNull() ?: return
        nativeInitialize(parsedId)
        nativeAuthorize(parsedId)
    }

    fun handleOAuthCallback(intent: Intent?, prefs: LauncherPrefs) {
        val data = intent?.data ?: return
        if (data.scheme?.startsWith("discord-") == true &&
            (data.host == "auth" || data.path == "/authorize/callback")
        ) {
            val code = data.getQueryParameter("code") ?: return
            if (nativeLoaded) {
                nativeExchangeAuthCode(code)
            } else {
                prefs.saveDiscordTokens(code, code, prefs.getUsername() ?: "Jugador BO2")
            }
        }
    }

    fun updateBlackOps2Presence(
        details: String,
        state: String,
        largeImageKey: String,
        smallImageKey: String,
        startTimestampEpochSec: Long
    ) {
        if (!nativeLoaded) return
        nativeUpdateRichPresence(
            gameName = "Call of Duty: Black Ops II",
            details = details,
            state = state,
            largeImageKey = largeImageKey,
            largeImageText = "Call of Duty: Black Ops II",
            smallImageKey = smallImageKey,
            smallImageText = "T6 Requiem · Plutonium Android",
            startTimestampEpochSec = startTimestampEpochSec
        )
    }

    fun clearPresence() {
        if (!nativeLoaded) return
        nativeClearRichPresence()
    }

    @Suppress("unused")
    @JvmStatic
    fun onNativeTokenReceived(accessToken: String, refreshToken: String, username: String) {
        appPrefs?.saveDiscordTokens(accessToken, refreshToken, username)
        _session.value = DiscordSessionState(
            sdkReady = true,
            connected = true,
            username = username,
            statusText = "Sesión lista para Rich Presence"
        )
    }

    @Suppress("unused")
    @JvmStatic
    fun onNativeStatusChanged(connected: Boolean, username: String, message: String) {
        _session.value = _session.value.copy(
            sdkReady = true,
            connected = connected,
            username = username.ifBlank { _session.value.username },
            statusText = message
        )
    }

    private external fun nativeInitialize(applicationId: Long)
    private external fun nativeRunCallbacks()
    private external fun nativeAuthorize(applicationId: Long)
    private external fun nativeExchangeAuthCode(code: String)
    private external fun nativeConnectWithToken(accessToken: String)
    private external fun nativeUpdateRichPresence(
        gameName: String,
        details: String,
        state: String,
        largeImageKey: String,
        largeImageText: String,
        smallImageKey: String,
        smallImageText: String,
        startTimestampEpochSec: Long
    )
    private external fun nativeClearRichPresence()
}
