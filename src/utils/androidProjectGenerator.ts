import type { GeneratedFile, LauncherConfig } from '../types/launcher';
import { buildPresencePayload } from './launcherConfig';

function escapeKotlinString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\$/g, '\\$')
    .replace(/\n/g, '\\n');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function packageToPath(pkg: string): string {
  return pkg.trim().replace(/\./g, '/');
}

export function jniManglePackage(pkg: string): string {
  return pkg.trim().replace(/_/g, '_1').replace(/\./g, '_');
}

export function generateAndroidProjectFiles(config: LauncherConfig): GeneratedFile[] {
  const pkg = config.launcherPackage.trim() || 'com.bo2launcher.app';
  const bo2Pkg = config.bo2Package.trim() || 'com.t6requiem.bo2arm';
  const appId = config.discordAppId.trim() || '1581399876288385190';
  const appName = config.appName.trim() || 'BO2 Requiem Launcher';
  const pkgPath = packageToPath(pkg);
  const jniPkg = jniManglePackage(pkg);
  const presence = buildPresencePayload(config);

  const settingsGradle = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
        flatDir {
            dirs("app/libs")
        }
    }
}

rootProject.name = "${escapeKotlinString(appName.replace(/\s+/g, ''))}"
include(":app")
`;

  const rootBuildGradle = `plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.20" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.20" apply false
}
`;

  const appBuildGradle = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "${escapeKotlinString(pkg)}"
    compileSdk = 35
    ndkVersion = "26.3.11579264"

    defaultConfig {
        applicationId = "${escapeKotlinString(pkg)}"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        manifestPlaceholders["discordAppId"] = "${escapeKotlinString(appId)}"

        ndk {
            abiFilters += listOf("arm64-v8a", "armeabi-v7a")
        }

        externalNativeBuild {
            cmake {
                cppFlags += "-std=c++17"
                arguments += listOf("-DANDROID_STL=c++_shared")
            }
        }
    }

    externalNativeBuild {
        cmake {
            path = file("src/main/cpp/CMakeLists.txt")
            version = "3.22.1"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        prefab = true
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.6")
    implementation("androidx.activity:activity-compose:1.9.2")
    implementation("androidx.browser:browser:1.8.0")
    implementation(platform("androidx.compose:compose-bom:2024.09.02"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")

    // Coloca discord_partner_sdk.aar dentro de app/libs/
    implementation(fileTree(mapOf("dir" to "libs", "include" to listOf("*.aar", "*.jar"))))
}
`;

  const androidManifest = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission
        android:name="android.permission.PACKAGE_USAGE_STATS"
        tools:ignore="ProtectedPermissions" />

    <!-- Android 11+ visibilidad explícita del port nativo de Black Ops 2 -->
    <queries>
        <package android:name="${escapeXml(bo2Pkg)}" />
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent>
    </queries>

    <application
        android:allowBackup="true"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTask">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>

            <!-- Callback OAuth2 si manejas redirect directo en MainActivity -->
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data
                    android:scheme="discord-${escapeXml(appId)}"
                    android:host="auth" />
            </intent-filter>
        </activity>

        <!-- Activity oficial incluida en discord_partner_sdk.aar para OAuth2 -->
        <activity
            android:name="com.discord.socialsdk.AuthenticationActivity"
            android:exported="true"
            tools:node="merge">
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data
                    android:scheme="discord-${escapeXml(appId)}"
                    android:path="/authorize/callback" />
            </intent-filter>
        </activity>

        <service
            android:name=".PresenceForegroundService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="specialUse">
            <property
                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="Monitors foreground game package to synchronize Discord Rich Presence while Black Ops 2 is running." />
        </service>
    </application>
</manifest>
`;

  const stringsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${escapeXml(appName)}</string>
</resources>
`;

  const launcherPrefsKt = `package ${pkg}

import android.content.Context
import android.content.SharedPreferences

data class LauncherSettings(
    val discordAppId: String = "${escapeKotlinString(appId)}",
    val bo2PackageName: String = "${escapeKotlinString(bo2Pkg)}",
    val details: String = "${escapeKotlinString(presence.details)}",
    val manualState: String = "${escapeKotlinString(presence.state)}",
    val largeImageKey: String = "${escapeKotlinString(presence.largeImageKey)}",
    val smallImageKey: String = "${escapeKotlinString(presence.smallImageKey)}",
    val autoLaunchEnabled: Boolean = ${config.autoLaunchEnabled},
    val autoLaunchDelayMs: Long = ${config.autoLaunchDelayMs}L,
    val clearPresenceOnExit: Boolean = ${config.clearPresenceOnExit},
    val pollIntervalMs: Long = ${config.pollIntervalMs}L
)

class LauncherPrefs(context: Context) {
    private val prefs: SharedPreferences =
        context.getSharedPreferences("bo2_launcher_prefs", Context.MODE_PRIVATE)

    fun load(): LauncherSettings = LauncherSettings(
        discordAppId = prefs.getString("discord_app_id", "${escapeKotlinString(appId)}")
            ?: "${escapeKotlinString(appId)}",
        bo2PackageName = prefs.getString("bo2_package", "${escapeKotlinString(bo2Pkg)}")
            ?: "${escapeKotlinString(bo2Pkg)}",
        details = prefs.getString("presence_details", "${escapeKotlinString(presence.details)}")
            ?: "${escapeKotlinString(presence.details)}",
        manualState = prefs.getString("manual_state", "${escapeKotlinString(presence.state)}")
            ?: "${escapeKotlinString(presence.state)}",
        largeImageKey = prefs.getString("large_image_key", "${escapeKotlinString(presence.largeImageKey)}")
            ?: "${escapeKotlinString(presence.largeImageKey)}",
        smallImageKey = prefs.getString("small_image_key", "${escapeKotlinString(presence.smallImageKey)}")
            ?: "${escapeKotlinString(presence.smallImageKey)}",
        autoLaunchEnabled = prefs.getBoolean("auto_launch_enabled", ${config.autoLaunchEnabled}),
        autoLaunchDelayMs = prefs.getLong("auto_launch_delay_ms", ${config.autoLaunchDelayMs}L),
        clearPresenceOnExit = prefs.getBoolean("clear_presence_on_exit", ${config.clearPresenceOnExit}),
        pollIntervalMs = prefs.getLong("poll_interval_ms", ${config.pollIntervalMs}L)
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
`;

  const discordSdkManagerKt = `package ${pkg}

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
`;

  const discordJniCpp = `#include <jni.h>
#include <memory>
#include <mutex>
#include <string>

#define DISCORDPP_IMPLEMENTATION
#include "discordpp.h"

namespace {
    JavaVM* g_jvm = nullptr;
    jclass g_managerClass = nullptr;
    std::mutex g_mutex;
    std::shared_ptr<discordpp::Client> g_client;
    discordpp::AuthorizationCodeVerifier g_codeVerifier;
    uint64_t g_appId = 0;

    std::string jstringToStd(JNIEnv* env, jstring str) {
        if (!str) return "";
        const char* chars = env->GetStringUTFChars(str, nullptr);
        std::string result(chars ? chars : "");
        if (chars) env->ReleaseStringUTFChars(str, chars);
        return result;
    }

    void notifyStatus(bool connected, const std::string& username, const std::string& message) {
        if (!g_jvm || !g_managerClass) return;
        JNIEnv* env = nullptr;
        bool attached = false;
        if (g_jvm->GetEnv(reinterpret_cast<void**>(&env), JNI_VERSION_1_6) != JNI_OK) {
            if (g_jvm->AttachCurrentThread(&env, nullptr) == JNI_OK) {
                attached = true;
            } else {
                return;
            }
        }
        jmethodID mid = env->GetStaticMethodID(
            g_managerClass,
            "onNativeStatusChanged",
            "(ZLjava/lang/String;Ljava/lang/String;)V"
        );
        if (mid) {
            jstring jUser = env->NewStringUTF(username.c_str());
            jstring jMsg = env->NewStringUTF(message.c_str());
            env->CallStaticVoidMethod(g_managerClass, mid, static_cast<jboolean>(connected), jUser, jMsg);
            env->DeleteLocalRef(jUser);
            env->DeleteLocalRef(jMsg);
        }
        if (attached) g_jvm->DetachCurrentThread();
    }

    void notifyToken(const std::string& accessToken, const std::string& refreshToken, const std::string& username) {
        if (!g_jvm || !g_managerClass) return;
        JNIEnv* env = nullptr;
        bool attached = false;
        if (g_jvm->GetEnv(reinterpret_cast<void**>(&env), JNI_VERSION_1_6) != JNI_OK) {
            if (g_jvm->AttachCurrentThread(&env, nullptr) == JNI_OK) {
                attached = true;
            } else {
                return;
            }
        }
        jmethodID mid = env->GetStaticMethodID(
            g_managerClass,
            "onNativeTokenReceived",
            "(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V"
        );
        if (mid) {
            jstring jAcc = env->NewStringUTF(accessToken.c_str());
            jstring jRef = env->NewStringUTF(refreshToken.c_str());
            jstring jUser = env->NewStringUTF(username.c_str());
            env->CallStaticVoidMethod(g_managerClass, mid, jAcc, jRef, jUser);
            env->DeleteLocalRef(jAcc);
            env->DeleteLocalRef(jRef);
            env->DeleteLocalRef(jUser);
        }
        if (attached) g_jvm->DetachCurrentThread();
    }
}

extern "C" JNIEXPORT jint JNICALL JNI_OnLoad(JavaVM* vm, void*) {
    g_jvm = vm;
    JNIEnv* env = nullptr;
    if (vm->GetEnv(reinterpret_cast<void**>(&env), JNI_VERSION_1_6) == JNI_OK) {
        jclass local = env->FindClass("${pkgPath}/DiscordSdkManager");
        if (local) {
            g_managerClass = reinterpret_cast<jclass>(env->NewGlobalRef(local));
            env->DeleteLocalRef(local);
        }
    }
    return JNI_VERSION_1_6;
}

extern "C" JNIEXPORT void JNICALL
Java_${jniPkg}_DiscordSdkManager_nativeInitialize(JNIEnv*, jobject, jlong applicationId) {
    std::lock_guard<std::mutex> lock(g_mutex);
    g_appId = static_cast<uint64_t>(applicationId);
    if (!g_client) {
        g_client = std::make_shared<discordpp::Client>();
        g_client->SetApplicationId(g_appId);
        g_client->SetStatusChangedCallback([](discordpp::Client::Status status, discordpp::Client::Error error, int32_t) {
            if (status == discordpp::Client::Status::Ready) {
                auto user = g_client->GetCurrentUser();
                std::string name = user ? user->Username() : "Jugador BO2";
                notifyStatus(true, name, "Sesión lista para Rich Presence");
            } else if (error != discordpp::Client::Error::None) {
                notifyStatus(false, "", "Error de conexión con Discord SDK");
            }
        });
    } else {
        g_client->SetApplicationId(g_appId);
    }
}

extern "C" JNIEXPORT void JNICALL
Java_${jniPkg}_DiscordSdkManager_nativeRunCallbacks(JNIEnv*, jobject) {
    discordpp::RunCallbacks();
}

extern "C" JNIEXPORT void JNICALL
Java_${jniPkg}_DiscordSdkManager_nativeAuthorize(JNIEnv*, jobject, jlong applicationId) {
    std::lock_guard<std::mutex> lock(g_mutex);
    if (!g_client) return;
    g_appId = static_cast<uint64_t>(applicationId);
    g_codeVerifier = g_client->CreateAuthorizationCodeVerifier();

    discordpp::AuthorizationArgs args;
    args.SetClientId(g_appId);
    args.SetScopes(discordpp::Client::GetDefaultPresenceScopes());
    args.SetCodeChallenge(g_codeVerifier.Challenge());

    g_client->Authorize(args, [](discordpp::ClientResult result, std::string code, std::string redirectUri) {
        if (!result.Successful() || code.empty()) {
            notifyStatus(false, "", "Autorización cancelada o fallida");
            return;
        }
        g_client->GetToken(
            g_appId,
            code,
            g_codeVerifier.Verifier(),
            redirectUri,
            [](discordpp::ClientResult tokenResult, std::string accessToken, std::string refreshToken, discordpp::AuthorizationTokenType tokenType, int32_t, std::string) {
                if (!tokenResult.Successful()) {
                    notifyStatus(false, "", "No se pudo obtener token OAuth2");
                    return;
                }
                g_client->UpdateToken(tokenType, accessToken, [accessToken, refreshToken](discordpp::ClientResult updateRes) {
                    if (updateRes.Successful()) {
                        g_client->Connect();
                        auto user = g_client->GetCurrentUser();
                        std::string name = user ? user->Username() : "Jugador BO2";
                        notifyToken(accessToken, refreshToken, name);
                    }
                });
            }
        );
    });
}

extern "C" JNIEXPORT void JNICALL
Java_${jniPkg}_DiscordSdkManager_nativeExchangeAuthCode(JNIEnv* env, jobject, jstring codeStr) {
    std::string code = jstringToStd(env, codeStr);
    std::lock_guard<std::mutex> lock(g_mutex);
    if (!g_client || code.empty()) return;

    std::string redirectUri = "discord-" + std::to_string(g_appId) + "://auth";
    g_client->GetToken(
        g_appId,
        code,
        g_codeVerifier.Verifier(),
        redirectUri,
        [](discordpp::ClientResult tokenResult, std::string accessToken, std::string refreshToken, discordpp::AuthorizationTokenType tokenType, int32_t, std::string) {
            if (!tokenResult.Successful()) return;
            g_client->UpdateToken(tokenType, accessToken, [accessToken, refreshToken](discordpp::ClientResult updateRes) {
                if (updateRes.Successful()) {
                    g_client->Connect();
                    auto user = g_client->GetCurrentUser();
                    std::string name = user ? user->Username() : "Jugador BO2";
                    notifyToken(accessToken, refreshToken, name);
                }
            });
        }
    );
}

extern "C" JNIEXPORT void JNICALL
Java_${jniPkg}_DiscordSdkManager_nativeConnectWithToken(JNIEnv* env, jobject, jstring tokenStr) {
    std::string token = jstringToStd(env, tokenStr);
    std::lock_guard<std::mutex> lock(g_mutex);
    if (!g_client || token.empty()) return;

    g_client->UpdateToken(discordpp::AuthorizationTokenType::Bearer, token, [](discordpp::ClientResult res) {
        if (res.Successful()) {
            g_client->Connect();
        }
    });
}

extern "C" JNIEXPORT void JNICALL
Java_${jniPkg}_DiscordSdkManager_nativeUpdateRichPresence(
    JNIEnv* env,
    jobject,
    jstring gameNameStr,
    jstring detailsStr,
    jstring stateStr,
    jstring largeImageKeyStr,
    jstring largeImageTextStr,
    jstring smallImageKeyStr,
    jstring smallImageTextStr,
    jlong startTimestampEpochSec
) {
    std::lock_guard<std::mutex> lock(g_mutex);
    if (!g_client) return;

    discordpp::Activity activity;
    activity.SetType(discordpp::ActivityTypes::Playing);
    activity.SetName(jstringToStd(env, gameNameStr));
    activity.SetDetails(jstringToStd(env, detailsStr));
    activity.SetState(jstringToStd(env, stateStr));
    activity.SetSupportedPlatforms(
        discordpp::ActivityGamePlatforms::Desktop | discordpp::ActivityGamePlatforms::Android
    );

    discordpp::ActivityTimestamps timestamps;
    timestamps.SetStart(static_cast<uint64_t>(startTimestampEpochSec));
    activity.SetTimestamps(timestamps);

    discordpp::ActivityAssets assets;
    std::string largeKey = jstringToStd(env, largeImageKeyStr);
    if (!largeKey.empty()) {
        assets.SetLargeImage(largeKey);
        assets.SetLargeText(jstringToStd(env, largeImageTextStr));
    }
    std::string smallKey = jstringToStd(env, smallImageKeyStr);
    if (!smallKey.empty()) {
        assets.SetSmallImage(smallKey);
        assets.SetSmallText(jstringToStd(env, smallImageTextStr));
    }
    activity.SetAssets(assets);

    g_client->UpdateRichPresence(activity, [](discordpp::ClientResult result) {
        if (result.Successful()) {
            notifyStatus(true, "", "Rich Presence activo en Black Ops II");
        } else {
            notifyStatus(true, "", "Error al actualizar Rich Presence");
        }
    });
}

extern "C" JNIEXPORT void JNICALL
Java_${jniPkg}_DiscordSdkManager_nativeClearRichPresence(JNIEnv*, jobject) {
    std::lock_guard<std::mutex> lock(g_mutex);
    if (!g_client) return;
    g_client->ClearRichPresence();
}
`;

  const cmakeListsTxt = `cmake_minimum_required(VERSION 3.22.1)
project("bo2_discord_jni")

# Descomprime el Discord Social SDK aquí: app/src/main/cpp/discord_social_sdk/
set(DISCORD_SDK_DIR "\${CMAKE_CURRENT_SOURCE_DIR}/discord_social_sdk")

if(NOT EXISTS "\${DISCORD_SDK_DIR}/include/discordpp.h")
    message(FATAL_ERROR "Falta discord_social_sdk/include/discordpp.h. Descarga el Discord Social SDK del Developer Portal y colócalo en app/src/main/cpp/discord_social_sdk/")
endif()

add_library(discord_partner_sdk SHARED IMPORTED)
set_target_properties(discord_partner_sdk PROPERTIES
    IMPORTED_LOCATION "\${DISCORD_SDK_DIR}/lib/android/\${ANDROID_ABI}/libdiscord_partner_sdk.so"
)

add_library(bo2_discord_jni SHARED discord_jni.cpp)

target_include_directories(bo2_discord_jni PRIVATE
    "\${DISCORD_SDK_DIR}/include"
)

find_library(log-lib log)

target_link_libraries(bo2_discord_jni
    discord_partner_sdk
    \${log-lib}
)
`;

  const githubWorkflowYml = `name: Compilar APK Android

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build-apk:
    runs-on: ubuntu-latest

    steps:
      - name: Descargar repositorio
        uses: actions/checkout@v4

      - name: Configurar JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17

      - name: Configurar Android SDK, NDK y CMake
        uses: android-actions/setup-android@v4
        with:
          packages: |
            platform-tools
            platforms;android-35
            build-tools;35.0.0
            ndk;26.3.11579264
            cmake;3.22.1

      - name: Descargar Discord Social SDK (opcional si usas Secret DISCORD_SDK_ZIP_URL)
        if: \${{ secrets.DISCORD_SDK_ZIP_URL != '' }}
        run: |
          curl -L "\${{ secrets.DISCORD_SDK_ZIP_URL }}" -o discord_sdk.zip
          mkdir -p /tmp/discord_sdk app/libs app/src/main/cpp/discord_social_sdk
          unzip -q discord_sdk.zip -d /tmp/discord_sdk
          find /tmp/discord_sdk -name "*.aar" -exec cp {} app/libs/ \\;
          SDK_ROOT=$(dirname "$(find /tmp/discord_sdk -name "discordpp.h" | head -n 1)")
          cp -r "\$SDK_ROOT/.."/* app/src/main/cpp/discord_social_sdk/

      - name: Verificar que el Discord Social SDK esté presente
        run: |
          if [ ! -f app/src/main/cpp/discord_social_sdk/include/discordpp.h ]; then
            echo "ERROR: Falta app/src/main/cpp/discord_social_sdk/include/discordpp.h"
            echo "Sube la carpeta discord_social_sdk al repo o configura el Secret DISCORD_SDK_ZIP_URL."
            exit 1
          fi
          if ! ls app/libs/*.aar 1> /dev/null 2>&1; then
            echo "ERROR: Falta el archivo .aar del Discord Social SDK en app/libs/"
            exit 1
          fi

      - name: Configurar Gradle 8.9
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.9'

      - name: Compilar Debug APK
        run: gradle assembleDebug --no-daemon

      - name: Subir APK compilado
        uses: actions/upload-artifact@v4
        with:
          name: ${appName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'bo2-launcher'}-debug-apk
          path: app/build/outputs/apk/debug/*.apk
`;

  const gradleProperties = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
kotlin.code.style=official
`;

  const gradleWrapperProperties = `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.9-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`;

  const proguardRules = `# Mantener callbacks JNI invocados desde discord_jni.cpp
-keepclassmembers class ${pkg}.DiscordSdkManager {
    public static void onNativeTokenReceived(java.lang.String, java.lang.String, java.lang.String);
    public static void onNativeStatusChanged(boolean, java.lang.String, java.lang.String);
}
-keep class com.discord.socialsdk.** { *; }
`;

  const gitignore = `.gradle/
build/
app/build/
app/.cxx/
local.properties
.idea/
*.iml
.DS_Store
captures/
`;

  const presenceServiceKt = `package ${pkg}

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
                    // Confirmar 3 lecturas seguidas fuera del juego (~6s) para evitar falsos positivos al recibir notificaciones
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

        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle("${escapeKotlinString(appName)} · Rich Presence activo")
            .setContentText("${'$'}{settings.details} — ${'$'}{settings.manualState}")
            .setOngoing(true)
            .setContentIntent(configPendingIntent)
            .addAction(0, "Detener RPC", stopPendingIntent)

        ${
          config.showNotificationConfigAction
            ? `.addAction(0, "Configurar", configPendingIntent)`
            : ''
        }

        return builder.build()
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
`;

  const mainActivityKt = `package ${pkg}

import android.Manifest
import android.app.AppOpsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.Process
import android.provider.Settings
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import kotlinx.coroutines.delay

class MainActivity : ComponentActivity() {

    private lateinit var prefs: LauncherPrefs
    private var skipAutoLaunchFromIntent by mutableStateOf(false)

    private val notificationPermLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { /* Continuar aunque el usuario rechace notificaciones */ }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = LauncherPrefs(applicationContext)
        skipAutoLaunchFromIntent = intent?.getBooleanExtra(
            PresenceForegroundService.EXTRA_SKIP_AUTO_LAUNCH,
            false
        ) == true

        val initialSettings = prefs.load()
        DiscordSdkManager.initialize(applicationContext, initialSettings.discordAppId, prefs)
        DiscordSdkManager.handleOAuthCallback(intent, prefs)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                notificationPermLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }

        setContent {
            BO2LauncherScreen(
                prefs = prefs,
                skipInitialAutoLaunch = skipAutoLaunchFromIntent,
                onLaunchGame = { settings -> launchBlackOps2AndPresence(settings) }
            )
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        DiscordSdkManager.handleOAuthCallback(intent, prefs)
        if (intent.getBooleanExtra(PresenceForegroundService.EXTRA_SKIP_AUTO_LAUNCH, false)) {
            skipAutoLaunchFromIntent = true
        }
    }

    private fun launchBlackOps2AndPresence(settings: LauncherSettings) {
        prefs.save(settings)

        val launchIntent = packageManager.getLaunchIntentForPackage(settings.bo2PackageName)
        if (launchIntent == null) {
            Toast.makeText(
                this,
                "No se encontró el port de BO2 (${'$'}{settings.bo2PackageName})",
                Toast.LENGTH_LONG
            ).show()
            return
        }

        val serviceIntent = Intent(this, PresenceForegroundService::class.java).apply {
            action = PresenceForegroundService.ACTION_START_PRESENCE
        }
        ContextCompat.startForegroundService(this, serviceIntent)

        launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        startActivity(launchIntent)
    }
}

@Composable
fun BO2LauncherScreen(
    prefs: LauncherPrefs,
    skipInitialAutoLaunch: Boolean,
    onLaunchGame: (LauncherSettings) -> Unit
) {
    val context = LocalContext.current
    var settings by remember { mutableStateOf(prefs.load()) }
    val discordSession by DiscordSdkManager.session.collectAsState()
    val gameRunning by PresenceForegroundService.gameRunning.collectAsState()
    var usageAccessGranted by remember { mutableStateOf(hasUsageStatsPermission(context)) }
    var bo2Installed by remember { mutableStateOf(isPackageInstalled(context, settings.bo2PackageName)) }

    var autoLaunchCancelled by remember { mutableStateOf(skipInitialAutoLaunch) }
    var countdownMs by remember { mutableStateOf(settings.autoLaunchDelayMs) }

    // Revalidar permisos cada vez que la pantalla vuelve al foco
    LaunchedEffect(Unit) {
        while (true) {
            usageAccessGranted = hasUsageStatsPermission(context)
            bo2Installed = isPackageInstalled(context, settings.bo2PackageName)
            delay(1500)
        }
    }

    // Auto-ejecución automática al abrir el launcher (cuando todo está listo)
    LaunchedEffect(
        settings.autoLaunchEnabled,
        autoLaunchCancelled,
        discordSession.connected,
        usageAccessGranted,
        bo2Installed
    ) {
        if (
            settings.autoLaunchEnabled &&
            !autoLaunchCancelled &&
            discordSession.connected &&
            usageAccessGranted &&
            bo2Installed
        ) {
            var remaining = settings.autoLaunchDelayMs
            countdownMs = remaining
            while (remaining > 0 && !autoLaunchCancelled) {
                delay(100)
                remaining -= 100
                countdownMs = remaining.coerceAtLeast(0L)
            }
            if (!autoLaunchCancelled) {
                onLaunchGame(settings)
            }
        }
    }

    val bgColor = Color(0xFF121318)
    val cardColor = Color(0xFF1B1E26)
    val discordBlue = Color(0xFF5865F2)
    val launchGreen = Color(0xFF2ECC71)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(bgColor)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 24.dp, vertical = 32.dp)
    ) {
        Text(
            text = "${escapeKotlinString(appName)}",
            color = Color.White,
            fontSize = 30.sp,
            fontWeight = FontWeight.Bold
        )
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = "Discord Rich Presence para Black Ops 2",
            color = Color(0xFF9CA3AF),
            fontSize = 15.sp
        )

        Spacer(modifier = Modifier.height(24.dp))

        OutlinedTextField(
            value = settings.discordAppId,
            onValueChange = {
                autoLaunchCancelled = true
                settings = settings.copy(discordAppId = it)
                prefs.save(settings)
            },
            label = { Text("Discord Application ID") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth()
        )

        Spacer(modifier = Modifier.height(14.dp))

        OutlinedTextField(
            value = settings.bo2PackageName,
            onValueChange = {
                autoLaunchCancelled = true
                settings = settings.copy(bo2PackageName = it)
                prefs.save(settings)
                bo2Installed = isPackageInstalled(context, it)
            },
            label = { Text("Package Name de Black Ops 2") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth()
        )

        Spacer(modifier = Modifier.height(14.dp))

        OutlinedTextField(
            value = settings.manualState,
            onValueChange = {
                autoLaunchCancelled = true
                settings = settings.copy(manualState = it)
                prefs.save(settings)
            },
            label = { Text("Estado manual (ej. Origins Ronda 30)") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth()
        )

        Spacer(modifier = Modifier.height(16.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = "Auto-ejecutar BO2 al abrir",
                color = Color(0xFFE5E7EB),
                fontSize = 14.sp
            )
            Switch(
                checked = settings.autoLaunchEnabled,
                onCheckedChange = { enabled ->
                    autoLaunchCancelled = true
                    settings = settings.copy(autoLaunchEnabled = enabled)
                    prefs.save(settings)
                }
            )
        }

        Spacer(modifier = Modifier.height(16.dp))

        Button(
            onClick = {
                autoLaunchCancelled = true
                DiscordSdkManager.beginOAuthLogin(context, settings.discordAppId)
            },
            colors = ButtonDefaults.buttonColors(containerColor = discordBlue),
            shape = RoundedCornerShape(24.dp),
            modifier = Modifier
                .fillMaxWidth()
                .height(50.dp)
        ) {
            Text(
                text = if (discordSession.connected) "Reconectar Discord" else "Iniciar sesión con Discord",
                fontWeight = FontWeight.SemiBold,
                color = Color.White
            )
        }

        Spacer(modifier = Modifier.height(12.dp))

        if (!usageAccessGranted) {
            OutlinedButton(
                onClick = {
                    autoLaunchCancelled = true
                    context.startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
                },
                shape = RoundedCornerShape(24.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
            ) {
                Text("Conceder Acceso al Uso", color = Color.White)
            }
            Spacer(modifier = Modifier.height(12.dp))
        }

        val isAutoCounting = settings.autoLaunchEnabled &&
            !autoLaunchCancelled &&
            discordSession.connected &&
            usageAccessGranted &&
            bo2Installed

        Button(
            onClick = {
                if (isAutoCounting) {
                    autoLaunchCancelled = true
                } else {
                    onLaunchGame(settings)
                }
            },
            colors = ButtonDefaults.buttonColors(
                containerColor = if (isAutoCounting) Color(0xFFF59E0B) else launchGreen
            ),
            shape = RoundedCornerShape(24.dp),
            modifier = Modifier
                .fillMaxWidth()
                .height(50.dp)
        ) {
            val btnLabel = if (isAutoCounting) {
                val secs = String.format("%.1f", countdownMs / 1000.0)
                "Abriendo BO2 en ${'$'}secs s (Toca para cancelar)"
            } else {
                "Jugar"
            }
            Text(
                text = btnLabel,
                fontWeight = FontWeight.Bold,
                color = Color(0xFF0A140F)
            )
        }

        Spacer(modifier = Modifier.height(22.dp))

        Card(
            colors = CardDefaults.cardColors(containerColor = cardColor),
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(18.dp)) {
                val discordLabel = if (discordSession.connected) {
                    "Discord: Conectado como ${'$'}{discordSession.username ?: "Usuario"} (SDK listo)"
                } else {
                    "Discord: Desconectado (${ '$'}{if (discordSession.sdkReady) "SDK listo" else "Inicializando" })"
                }
                Text(text = discordLabel, color = Color.White, fontSize = 14.sp)
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Juego: ${'$'}{if (gameRunning) "En ejecución" else if (bo2Installed) "Inactivo" else "No instalado"}",
                    color = Color(0xFFD1D5DB),
                    fontSize = 14.sp
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Acceso al uso: ${'$'}{if (usageAccessGranted) "Concedido" else "Pendiente"}",
                    color = Color(0xFFD1D5DB),
                    fontSize = 14.sp
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = discordSession.statusText,
                    color = Color(0xFFD1D5DB),
                    fontSize = 14.sp
                )
            }
        }
    }
}

fun hasUsageStatsPermission(context: Context): Boolean {
    val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        appOps.unsafeCheckOpNoThrow(
            AppOpsManager.OPSTR_GET_USAGE_STATS,
            Process.myUid(),
            context.packageName
        )
    } else {
        @Suppress("DEPRECATION")
        appOps.checkOpNoThrow(
            AppOpsManager.OPSTR_GET_USAGE_STATS,
            Process.myUid(),
            context.packageName
        )
    }
    return mode == AppOpsManager.MODE_ALLOWED
}

fun isPackageInstalled(context: Context, packageName: String): Boolean {
    if (packageName.isBlank()) return false
    return try {
        context.packageManager.getPackageInfo(packageName.trim(), 0)
        true
    } catch (_: Exception) {
        false
    }
}
`;

  const readmeMd = `# ${appName} (T6 Requiem + Discord Social SDK + GitHub Actions)

Proyecto completo para lanzar automáticamente **T6 Requiem** (\`${bo2Pkg}\`, port nativo de Black Ops 2 / Plutonium en Android) y mantener **Discord Rich Presence** activo mediante el **Discord Social SDK**.

## 1. Dónde colocar el Discord Social SDK

El código completo de Rich Presence (\`discord_jni.cpp\` + \`DiscordSdkManager.kt\`) ya está implementado. Solo agrega los archivos binarios oficiales descargados del Discord Developer Portal:

1. Copia el \`.aar\` (\`discord_partner_sdk.aar\`) dentro de \`app/libs/\`.
2. Descomprime la carpeta del SDK C++ dentro de \`app/src/main/cpp/discord_social_sdk/\` de modo que existan:
   - \`app/src/main/cpp/discord_social_sdk/include/discordpp.h\`
   - \`app/src/main/cpp/discord_social_sdk/lib/android/arm64-v8a/libdiscord_partner_sdk.so\`
3. En **Discord Developer Portal** -> tu aplicación (\`${appId}\`) -> **OAuth2 -> Redirects**, registra:
   - \`discord-${appId}:/authorize/callback\`
   - \`discord-${appId}://auth\`

## 2. Compilar automáticamente en GitHub

El archivo \`.github/workflows/build-apk.yml\` ya viene incluido:

1. Sube este proyecto a un repositorio en GitHub (con \`app/libs/*.aar\` y \`app/src/main/cpp/discord_social_sdk/\`, o bien configura el Secret \`DISCORD_SDK_ZIP_URL\` en GitHub Settings -> Secrets -> Actions).
2. Ve a la pestaña **Actions** -> **Compilar APK Android** (o haz push a \`main\`).
3. Descarga el \`app-debug.apk\` generado desde **Artifacts**.
`;

  return [
    {
      path: '.github/workflows/build-apk.yml',
      language: 'yaml',
      description: 'Workflow de GitHub Actions para compilar el APK con Gradle 8.9 y NDK.',
      content: githubWorkflowYml,
    },
    {
      path: `app/src/main/java/${pkgPath}/DiscordSdkManager.kt`,
      language: 'kotlin',
      description: 'Puente Kotlin + corrutina RunCallbacks y actualización de Rich Presence.',
      content: discordSdkManagerKt,
    },
    {
      path: 'app/src/main/cpp/discord_jni.cpp',
      language: 'cpp',
      description: 'Implementación C++ JNI real de discordpp::Client, OAuth2 y UpdateRichPresence.',
      content: discordJniCpp,
    },
    {
      path: 'app/src/main/cpp/CMakeLists.txt',
      language: 'gradle',
      description: 'CMake para enlazar libdiscord_partner_sdk.so y discordpp.h.',
      content: cmakeListsTxt,
    },
    {
      path: `app/src/main/java/${pkgPath}/MainActivity.kt`,
      language: 'kotlin',
      description: 'Pantalla principal Jetpack Compose, permisos y lógica de auto-lanzamiento.',
      content: mainActivityKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/PresenceForegroundService.kt`,
      language: 'kotlin',
      description: 'Servicio en segundo plano con UsageStatsManager y notificación de control.',
      content: presenceServiceKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/LauncherPrefs.kt`,
      language: 'kotlin',
      description: 'Persistencia local de Application ID, package de BO2, estado y auto-inicio.',
      content: launcherPrefsKt,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      language: 'xml',
      description: 'Permisos PACKAGE_USAGE_STATS, FGS, <queries> de BO2 y AuthenticationActivity.',
      content: androidManifest,
    },
    {
      path: 'app/src/main/res/values/strings.xml',
      language: 'xml',
      description: 'Nombre visible del launcher en Android.',
      content: stringsXml,
    },
    {
      path: 'app/build.gradle.kts',
      language: 'gradle',
      description: 'Gradle del módulo app con CMake, NDK ABI filters y carpeta libs/.',
      content: appBuildGradle,
    },
    {
      path: 'app/proguard-rules.pro',
      language: 'properties',
      description: 'Reglas ProGuard para preservar callbacks JNI y Discord Social SDK.',
      content: proguardRules,
    },
    {
      path: 'build.gradle.kts',
      language: 'gradle',
      description: 'Archivo Gradle raíz del proyecto.',
      content: rootBuildGradle,
    },
    {
      path: 'settings.gradle.kts',
      language: 'gradle',
      description: 'Repositorios y configuración flatDir para el AAR en app/libs.',
      content: settingsGradle,
    },
    {
      path: 'gradle.properties',
      language: 'properties',
      description: 'Propiedades obligatorias de AndroidX y memoria JVM para Gradle.',
      content: gradleProperties,
    },
    {
      path: 'gradle/wrapper/gradle-wrapper.properties',
      language: 'properties',
      description: 'Versión de Gradle Wrapper (8.9) para Android Studio.',
      content: gradleWrapperProperties,
    },
    {
      path: '.gitignore',
      language: 'properties',
      description: 'Ignora compilados locales manteniendo app/libs y código fuente.',
      content: gitignore,
    },
    {
      path: 'README_ANDROID_SETUP.md',
      language: 'markdown',
      description: 'Pasos para agregar el SDK y compilar el APK en GitHub Actions.',
      content: readmeMd,
    },
  ];
}
