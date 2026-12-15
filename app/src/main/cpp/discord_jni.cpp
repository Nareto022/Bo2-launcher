#include <jni.h>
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
        jclass local = env->FindClass("com/bo2launcher/app/DiscordSdkManager");
        if (local) {
            g_managerClass = reinterpret_cast<jclass>(env->NewGlobalRef(local));
            env->DeleteLocalRef(local);
        }
    }
    return JNI_VERSION_1_6;
}

extern "C" JNIEXPORT void JNICALL
Java_com_bo2launcher_app_DiscordSdkManager_nativeInitialize(JNIEnv*, jobject, jlong applicationId) {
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
Java_com_bo2launcher_app_DiscordSdkManager_nativeRunCallbacks(JNIEnv*, jobject) {
    discordpp::RunCallbacks();
}

extern "C" JNIEXPORT void JNICALL
Java_com_bo2launcher_app_DiscordSdkManager_nativeAuthorize(JNIEnv*, jobject, jlong applicationId) {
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
Java_com_bo2launcher_app_DiscordSdkManager_nativeExchangeAuthCode(JNIEnv* env, jobject, jstring codeStr) {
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
Java_com_bo2launcher_app_DiscordSdkManager_nativeConnectWithToken(JNIEnv* env, jobject, jstring tokenStr) {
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
Java_com_bo2launcher_app_DiscordSdkManager_nativeUpdateRichPresence(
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
Java_com_bo2launcher_app_DiscordSdkManager_nativeClearRichPresence(JNIEnv*, jobject) {
    std::lock_guard<std::mutex> lock(g_mutex);
    if (!g_client) return;
    g_client->ClearRichPresence();
}
