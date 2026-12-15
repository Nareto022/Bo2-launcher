interface SdkGuideSectionProps {
  discordAppId: string;
  bo2Package: string;
}

export function SdkGuideSection({ discordAppId, bo2Package }: SdkGuideSectionProps) {
  const safeAppId = discordAppId.trim() || '1581399876288385190';
  const safeBo2Pkg = bo2Package.trim() || 'com.t6requiem.bo2arm';

  return (
    <section
      id="guia-sdk"
      aria-labelledby="guide-heading"
      className="rounded-xl border border-[#222634] bg-[#141720] p-6"
    >
      <h2 id="guide-heading" className="text-xl font-semibold text-white">
        Cómo funciona en Android (igual que tu GD Launcher + Auto-ejecución)
      </h2>
      <p className="mt-1 text-sm text-slate-400">
        El código completo de Rich Presence (JNI + Kotlin) y el workflow de GitHub Actions ya están incluidos en el archivo .zip.
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <div className="border-t border-[#262B3B] pt-4">
          <div className="text-xs font-medium text-slate-400">01. Auto-lanzamiento seguro</div>
          <h3 className="mt-1 text-base font-semibold text-white">
            Abre T6 Requiem al instante sin bloquearte
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Cuando Discord está conectado y el permiso de uso concedido, <span className="font-mono text-slate-200">MainActivity</span> arranca el servicio y ejecuta <span className="font-mono text-slate-200">{safeBo2Pkg}</span>. Para volver a editar ajustes si pusiste 0s, usa el botón Configurar de la notificación.
          </p>
        </div>

        <div className="border-t border-[#262B3B] pt-4">
          <div className="text-xs font-medium text-slate-400">02. Solo agrega el SDK oficial</div>
          <h3 className="mt-1 text-base font-semibold text-white">
            Rich Presence C++ y GitHub Actions
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Copia tu <span className="font-mono text-slate-200">.aar</span> en <span className="font-mono text-slate-200">app/libs/</span> y la carpeta <span className="font-mono text-slate-200">discord_social_sdk</span> en <span className="font-mono text-slate-200">app/src/main/cpp/</span>. Sube el repo a GitHub y <span className="font-mono text-slate-200">.github/workflows/build-apk.yml</span> compilará el APK automáticamente.
          </p>
        </div>

        <div className="border-t border-[#262B3B] pt-4">
          <div className="text-xs font-medium text-slate-400">03. Detección de cierre</div>
          <h3 className="mt-1 text-base font-semibold text-white">
            Gracia de arranque + UsageStats
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            T6 Requiem tarda unos segundos en iniciar DXVK y Plutonium. <span className="font-mono text-slate-200">PresenceForegroundService</span> espera 15s tras lanzar y luego vigila el paquete activo para limpiar tu Rich Presence apenas salgas del juego.
          </p>
        </div>
      </div>
    </section>
  );
}
