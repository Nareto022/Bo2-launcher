# Mantener callbacks JNI invocados desde discord_jni.cpp
-keepclassmembers class com.bo2launcher.app.DiscordSdkManager {
    public static void onNativeTokenReceived(java.lang.String, java.lang.String, java.lang.String);
    public static void onNativeStatusChanged(boolean, java.lang.String, java.lang.String);
}
-keep class com.discord.socialsdk.** { *; }
