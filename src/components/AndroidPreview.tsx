import { Gamepad2, Play, Square } from 'lucide-react';
import type { LauncherConfig } from '../types/launcher';
import { buildPresencePayload, formatElapsedTime } from '../utils/launcherConfig';

export type SimPhase = 'idle' | 'counting' | 'running';

interface AndroidPreviewProps {
  config: LauncherConfig;
  discordConnected: boolean;
  usageGranted: boolean;
  simPhase: SimPhase;
  countdownMs: number;
  elapsedSeconds: number;
  onToggleDiscord: () => void;
  onToggleUsage: () => void;
  onSimulateOpenLauncher: () => void;
  onManualPlayOrCancel: () => void;
  onSimulateCloseGame: () => void;
  onUpdateManualState: (value: string) => void;
}

export function AndroidPreview({
  config,
  discordConnected,
  usageGranted,
  simPhase,
  countdownMs,
  elapsedSeconds,
  onToggleDiscord,
  onToggleUsage,
  onSimulateOpenLauncher,
  onManualPlayOrCancel,
  onSimulateCloseGame,
  onUpdateManualState,
}: AndroidPreviewProps) {
  const presence = buildPresencePayload(config);
  const canAutoRun = discordConnected && usageGranted;

  const buttonLabel = (() => {
    if (simPhase === 'counting') {
      return `Abriendo BO2 en ${(countdownMs / 1000).toFixed(1)}s (Cancelar)`;
    }
    if (simPhase === 'running') {
      return 'BO2 en ejecución';
    }
    return 'Jugar';
  })();

  return (
    <aside id="vista-previa" aria-labelledby="preview-heading" className="space-y-5">
      <div className="rounded-xl border border-[#222634] bg-[#141720] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#222634] pb-4">
          <div>
            <h2 id="preview-heading" className="text-lg font-semibold text-white">
              Simulador Android
            </h2>
            <p className="text-xs text-slate-400">
              Flujo basado en tu GD Launcher con auto-ejecución para BO2.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSimulateOpenLauncher}
              disabled={simPhase === 'running'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2ECC71] px-3 py-1.5 text-xs font-semibold text-[#08130D] transition-colors hover:bg-[#27B863] disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Simular Abrir Launcher</span>
            </button>
            {simPhase === 'running' && (
              <button
                type="button"
                onClick={onSimulateCloseGame}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/25 whitespace-nowrap shrink-0"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Simular Cerrar BO2</span>
              </button>
            )}
          </div>
        </div>

        {/* Estado de permisos simulados */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={onToggleDiscord}
            className={`rounded-md border px-2.5 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 ${
              discordConnected
                ? 'border-[#5865F2]/50 bg-[#5865F2]/15 text-[#C7D2FE]'
                : 'border-[#2A3042] bg-[#0E1016] text-slate-400 hover:text-white'
            }`}
          >
            Sesión Discord: {discordConnected ? 'Conectada' : 'Desconectada'}
          </button>
          <button
            type="button"
            onClick={onToggleUsage}
            className={`rounded-md border px-2.5 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 ${
              usageGranted
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-[#2A3042] bg-[#0E1016] text-slate-400 hover:text-white'
            }`}
          >
            Acceso al uso: {usageGranted ? 'Concedido' : 'Pendiente'}
          </button>
        </div>

        {/* Marco fiel al screenshot de GD Launcher */}
        <div className="mx-auto mt-5 max-w-[356px] rounded-[28px] border border-[#2C3142] bg-[#121318] p-5 shadow-xl">
          <div className="mb-5 flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums">
            <span>03:35</span>
            <span>{config.launcherPackage || 'com.bo2launcher.app'}</span>
          </div>

          <h3 className="text-2xl font-bold tracking-tight text-white">
            {config.appName || 'BO2 Launcher'}
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Discord Rich Presence para Black Ops 2
          </p>

          <div className="mt-5 space-y-3">
            <div className="rounded-lg border border-[#323646] px-3.5 py-2">
              <div className="text-[11px] text-slate-400">Discord Application ID</div>
              <div className="mt-0.5 font-mono text-sm text-white tabular-nums truncate">
                {config.discordAppId || 'Sin configurar'}
              </div>
            </div>

            <div className="rounded-lg border border-[#323646] px-3.5 py-2">
              <label htmlFor="preview-manual-state" className="block text-[11px] text-slate-400">
                Estado manual (ej. Origins Ronda 30)
              </label>
              <input
                id="preview-manual-state"
                type="text"
                value={config.manualState}
                onChange={(e) => onUpdateManualState(e.target.value)}
                placeholder={presence.state}
                className="mt-0.5 w-full bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={onToggleDiscord}
              className="mt-2 w-full rounded-full bg-[#5865F2] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4752C4]"
            >
              {discordConnected ? 'Reconectar con Discord' : 'Iniciar sesión con Discord'}
            </button>

            <button
              type="button"
              onClick={onManualPlayOrCancel}
              disabled={!canAutoRun && simPhase === 'idle'}
              className={`w-full rounded-full py-2.5 text-sm font-bold transition-colors ${
                simPhase === 'counting'
                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                  : simPhase === 'running'
                    ? 'bg-emerald-700 text-white cursor-default'
                    : 'bg-[#2ECC71] text-[#08150E] hover:bg-[#27B863] disabled:opacity-45'
              }`}
            >
              {buttonLabel}
            </button>
          </div>

          {/* Tarjeta de estado igual al screenshot */}
          <div
            data-testid="android-status-card"
            className="mt-5 rounded-xl bg-[#1B1E26] p-4 text-[13px] leading-relaxed text-slate-200"
          >
            <div>
              Discord:{' '}
              {discordConnected
                ? 'Conectado como Rikku (SDK listo)'
                : 'Desconectado (SDK listo)'}
            </div>
            <div>
              Juego:{' '}
              <span className={simPhase === 'running' ? 'text-emerald-400 font-medium' : ''}>
                {simPhase === 'running'
                  ? `En ejecución (${config.bo2Package})`
                  : simPhase === 'counting'
                    ? 'Iniciando automáticamente...'
                    : 'Inactivo'}
              </span>
            </div>
            <div>Acceso al uso: {usageGranted ? 'Concedido' : 'Pendiente'}</div>
            <div>
              Auto-lanzamiento:{' '}
              {config.autoLaunchEnabled
                ? `Activo (${(config.autoLaunchDelayMs / 1000).toFixed(1)}s)`
                : 'Manual'}
            </div>
            <div className="text-slate-300">
              {discordConnected
                ? 'Sesión lista para Rich Presence'
                : 'Inicia sesión para habilitar Rich Presence'}
            </div>
          </div>
        </div>
      </div>

      {/* Vista previa de la tarjeta en Discord */}
      <div className="rounded-xl border border-[#222634] bg-[#141720] p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">Vista previa en Discord</h3>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {simPhase === 'running' ? 'RPC Activo' : 'En espera'}
          </span>
        </div>

        <div className="mt-3 rounded-lg bg-[#1E1F22] p-4 border border-[#2B2D31]">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Jugando a un juego
          </div>
          <div className="mt-2.5 flex items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#2B2D31] border border-[#383A40] text-amber-400">
              <Gamepad2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-white">
                Call of Duty: Black Ops II
              </div>
              <div className="truncate text-xs text-slate-300">{presence.details}</div>
              <div className="truncate text-xs text-slate-400">{presence.state}</div>
              <div className="mt-0.5 font-mono text-xs text-emerald-400 tabular-nums">
                {simPhase === 'running'
                  ? `${formatElapsedTime(elapsedSeconds)} transcurrido`
                  : '00:00 al abrir el juego'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
