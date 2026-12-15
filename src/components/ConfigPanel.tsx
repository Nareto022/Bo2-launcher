import { RotateCcw } from 'lucide-react';
import type { BO2ModeCategory, LauncherConfig, ValidationErrors } from '../types/launcher';
import { BO2_PRESETS } from '../utils/launcherConfig';

interface ConfigPanelProps {
  config: LauncherConfig;
  errors: ValidationErrors;
  activeCategory: BO2ModeCategory;
  onCategoryChange: (category: BO2ModeCategory) => void;
  onChange: (patch: Partial<LauncherConfig>) => void;
  onReset: () => void;
}

const CATEGORIES: { id: BO2ModeCategory; label: string }[] = [
  { id: 'zombies', label: 'Zombies' },
  { id: 'multiplayer', label: 'Multiplayer' },
  { id: 'campaign', label: 'Campaña' },
  { id: 'custom', label: 'Manual' },
];

const PACKAGE_SUGGESTIONS = [
  'com.t6requiem.bo2arm',
  'com.activision.bo2',
  'com.bo2.android',
];

const DELAY_OPTIONS = [
  { value: 0, label: '0s (Instantáneo)' },
  { value: 1500, label: '1.5s' },
  { value: 3000, label: '3.0s' },
];

export function ConfigPanel({
  config,
  errors,
  activeCategory,
  onCategoryChange,
  onChange,
  onReset,
}: ConfigPanelProps) {
  const filteredPresets = BO2_PRESETS.filter((p) => p.category === activeCategory);

  return (
    <section
      id="configurador"
      aria-labelledby="config-heading"
      className="rounded-xl border border-[#222634] bg-[#141720] p-6"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#222634] pb-4">
        <div>
          <h2 id="config-heading" className="text-xl font-semibold text-white">
            Configuración del Launcher
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Ajusta los identificadores de tu port de Black Ops 2, Rich Presence y arranque automático.
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3042] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Restablecer</span>
        </button>
      </div>

      <div className="mt-6 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="app-name" className="block text-sm font-medium text-slate-200">
              Nombre del Launcher
            </label>
            <input
              id="app-name"
              type="text"
              value={config.appName}
              onChange={(e) => onChange({ appName: e.target.value })}
              placeholder="BO2 Launcher"
              className="mt-1.5 w-full rounded-lg border border-[#2B3144] bg-[#0E1016] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#5865F2] focus:outline-none"
            />
            {errors.appName && (
              <p className="mt-1.5 text-xs text-rose-400" role="alert">
                {errors.appName}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="launcher-pkg" className="block text-sm font-medium text-slate-200">
              Package ID del Launcher
            </label>
            <input
              id="launcher-pkg"
              type="text"
              value={config.launcherPackage}
              onChange={(e) => onChange({ launcherPackage: e.target.value })}
              placeholder="com.bo2launcher.app"
              className="mt-1.5 w-full rounded-lg border border-[#2B3144] bg-[#0E1016] px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-slate-500 focus:border-[#5865F2] focus:outline-none"
            />
            {errors.launcherPackage && (
              <p className="mt-1.5 text-xs text-rose-400" role="alert">
                {errors.launcherPackage}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="discord-app-id" className="block text-sm font-medium text-slate-200">
              Discord Application ID
            </label>
            <input
              id="discord-app-id"
              type="text"
              inputMode="numeric"
              value={config.discordAppId}
              onChange={(e) => onChange({ discordAppId: e.target.value })}
              placeholder="1581399876288385190"
              className="mt-1.5 w-full rounded-lg border border-[#2B3144] bg-[#0E1016] px-3.5 py-2.5 font-mono text-sm text-white tabular-nums placeholder:text-slate-500 focus:border-[#5865F2] focus:outline-none"
            />
            {errors.discordAppId ? (
              <p className="mt-1.5 text-xs text-rose-400" role="alert">
                {errors.discordAppId}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-400">
                Redirect OAuth2: <span className="font-mono text-slate-300">discord-{config.discordAppId.trim() || 'APP_ID'}://auth</span>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="bo2-pkg" className="block text-sm font-medium text-slate-200">
              Package Name de T6 Requiem (BO2)
            </label>
            <input
              id="bo2-pkg"
              type="text"
              value={config.bo2Package}
              onChange={(e) => onChange({ bo2Package: e.target.value })}
              placeholder="com.t6requiem.bo2arm"
              className="mt-1.5 w-full rounded-lg border border-[#2B3144] bg-[#0E1016] px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-slate-500 focus:border-[#5865F2] focus:outline-none"
            />
            {errors.bo2Package ? (
              <p className="mt-1.5 text-xs text-rose-400" role="alert">
                {errors.bo2Package}
              </p>
            ) : (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span>Sugerencias:</span>
                {PACKAGE_SUGGESTIONS.map((pkg) => (
                  <button
                    key={pkg}
                    type="button"
                    onClick={() => onChange({ bo2Package: pkg })}
                    className={`rounded px-2 py-0.5 font-mono transition-colors whitespace-nowrap shrink-0 ${
                      config.bo2Package === pkg
                        ? 'bg-[#5865F2]/20 text-[#A5B4FC]'
                        : 'bg-[#1D2230] text-slate-300 hover:text-white'
                    }`}
                  >
                    {pkg}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-[#222634] pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-white">
              Modo y mapa para Rich Presence
            </h3>
            <div
              role="tablist"
              aria-label="Categoría de Black Ops 2"
              className="inline-flex rounded-lg bg-[#0E1016] p-1 border border-[#222634]"
            >
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat.id}
                  onClick={() => {
                    onCategoryChange(cat.id);
                    const first = BO2_PRESETS.find((p) => p.category === cat.id);
                    if (first) onChange({ selectedPresetId: first.id });
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeCategory === cat.id
                      ? 'bg-[#5865F2] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {filteredPresets.map((preset) => {
              const selected = config.selectedPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChange({ selectedPresetId: preset.id })}
                  className={`rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                    selected
                      ? 'border-[#5865F2] bg-[#5865F2]/12 text-white'
                      : 'border-[#262B3B] bg-[#0E1016] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="text-sm font-medium">{preset.label}</div>
                  <div className="mt-0.5 text-xs text-slate-400 truncate">
                    Asset: <span className="font-mono">{preset.largeImageKey}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4">
            <label htmlFor="manual-state" className="block text-sm font-medium text-slate-200">
              Estado manual (opcional)
            </label>
            <input
              id="manual-state"
              type="text"
              value={config.manualState}
              onChange={(e) => onChange({ manualState: e.target.value })}
              placeholder="ej. Easter Egg Origins · Ronda 24"
              className="mt-1.5 w-full rounded-lg border border-[#2B3144] bg-[#0E1016] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#5865F2] focus:outline-none"
            />
          </div>
        </div>

        <div className="border-t border-[#222634] pt-6">
          <h3 className="text-base font-semibold text-white">
            Comportamiento de Auto-Lanzamiento
          </h3>

          <div className="mt-3 divide-y divide-[#222634]">
            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <div className="text-sm font-medium text-white">
                  Ejecutar Black Ops 2 automáticamente al abrir
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  Al iniciar el launcher con Discord y Acceso al uso listos, arranca el servicio y abre el juego sin tocar Jugar.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.autoLaunchEnabled}
                aria-label="Ejecutar Black Ops 2 automáticamente al abrir"
                onClick={() => onChange({ autoLaunchEnabled: !config.autoLaunchEnabled })}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  config.autoLaunchEnabled ? 'bg-[#2ECC71]' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    config.autoLaunchEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {config.autoLaunchEnabled && (
              <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <div>
                  <div className="text-sm font-medium text-white">Espera antes de abrir el juego</div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Ventana breve para poder cancelar si deseas cambiar de mapa o modo.
                  </p>
                </div>
                <div className="inline-flex rounded-lg bg-[#0E1016] p-1 border border-[#222634]">
                  {DELAY_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChange({ autoLaunchDelayMs: opt.value })}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        config.autoLaunchDelayMs === opt.value
                          ? 'bg-[#5865F2] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-4 pt-3.5 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={config.clearPresenceOnExit}
                  onChange={(e) => onChange({ clearPresenceOnExit: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-[#5865F2]"
                />
                <div>
                  <div className="text-sm font-medium text-white">Limpiar estado al salir</div>
                  <div className="text-xs text-slate-400">
                    Detecta el cierre vía UsageStatsManager y detiene el servicio.
                  </div>
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={config.showNotificationConfigAction}
                  onChange={(e) => onChange({ showNotificationConfigAction: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-[#5865F2]"
                />
                <div>
                  <div className="text-sm font-medium text-white">Botón Configurar en notificación</div>
                  <div className="text-xs text-slate-400">
                    Permite abrir ajustes sin activar el auto-lanzamiento.
                  </div>
                </div>
              </label>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
