# BO2 Requiem Launcher (T6 Requiem + Discord Social SDK + GitHub Actions)

Este repositorio ya incluye el proyecto Android completo (`app/`, `build.gradle.kts`, `settings.gradle.kts`, `gradle.properties`) y el workflow `.github/workflows/build-apk.yml` listo para compilar en GitHub Actions cuando sincronices desde AI Studio.

## Pasos después de sincronizar con GitHub

1. **Agrega el Discord Social SDK** en tu repositorio de GitHub (`Nareto022`):
   - Sube tu `.aar` (`discord_partner_sdk.aar`) dentro de `app/libs/`.
   - Sube el contenido de `discord_social_sdk` dentro de `app/src/main/cpp/discord_social_sdk/` (`include/discordpp.h` y `lib/android/arm64-v8a/libdiscord_partner_sdk.so`), **o bien** guarda el enlace directo del `.zip` en `Settings -> Secrets and variables -> Actions -> DISCORD_SDK_ZIP_URL`.
2. **Discord Developer Portal** (`1581399876288385190`):
   - En **OAuth2 -> Redirects**, verifica que estén registrados:
     - `discord-1581399876288385190:/authorize/callback`
     - `discord-1581399876288385190://auth`
3. **Compila el APK en GitHub**:
   - Entra a la pestaña **Actions -> Compilar APK Android** y ejecuta el workflow (o haz cualquier commit).
   - Descarga `bo2-requiem-launcher-debug-apk` desde **Artifacts**.
