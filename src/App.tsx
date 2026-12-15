import { useEffect, useMemo, useState } from 'react';
import { AndroidPreview, type SimPhase } from './components/AndroidPreview';
import { CodeExplorer } from './components/CodeExplorer';
import { ConfigPanel } from './components/ConfigPanel';
import { SdkGuideSection } from './components/SdkGuideSection';
import { TopBar } from './components/TopBar';
import type { BO2ModeCategory, LauncherConfig } from './types/launcher';
import { generateAndroidProjectFiles } from './utils/androidProjectGenerator';
import {
  DEFAULT_LAUNCHER_CONFIG,
  getPresetById,
  validateLauncherConfig,
} from './utils/launcherConfig';
import { downloadProjectZip } from './utils/zipExporter';

const STORAGE_KEY = 'bo2_launcher_studio_config_v2';

function loadSavedConfig(): LauncherConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_LAUNCHER_CONFIG;
    const parsed = JSON.parse(raw) as Partial<LauncherConfig>;
    return { ...DEFAULT_LAUNCHER_CONFIG, ...parsed };
  } catch {
    return DEFAULT_LAUNCHER_CONFIG;
  }
}

export default function App() {
  const [config, setConfig] = useState<LauncherConfig>(() => loadSavedConfig());
  const [activeCategory, setActiveCategory] = useState<BO2ModeCategory>(() =>
    getPresetById(loadSavedConfig().selectedPresetId).category
  );

  const [discordConnected, setDiscordConnected] = useState(true);
  const [usageGranted, setUsageGranted] = useState(true);
  const [simPhase, setSimPhase] = useState<SimPhase>('idle');
  const [countdownMs, setCountdownMs] = useState(config.autoLaunchDelayMs);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const validation = useMemo(() => validateLauncherConfig(config), [config]);
  const generatedFiles = useMemo(() => generateAndroidProjectFiles(config), [config]);
  const [selectedPath, setSelectedPath] = useState(() => generatedFiles[0]?.path ?? '');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignorar si storage está restringido
    }
  }, [config]);

  useEffect(() => {
    const stillExists = generatedFiles.some((f) => f.path === selectedPath);
    if (!stillExists && generatedFiles[0]) {
      setSelectedPath(generatedFiles[0].path);
    }
  }, [generatedFiles, selectedPath]);

  // Temporizador de cuenta regresiva en el simulador de auto-lanzamiento
  useEffect(() => {
    if (simPhase !== 'counting') return;

    const interval = window.setInterval(() => {
      setCountdownMs((prev) => {
        if (prev <= 100) {
          setSimPhase('running');
          setElapsedSeconds(0);
          return 0;
        }
        return prev - 100;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [simPhase]);

  // Temporizador de sesión activa en Discord Rich Presence
  useEffect(() => {
    if (simPhase !== 'running') return;

    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [simPhase]);

  function handleConfigChange(patch: Partial<LauncherConfig>) {
    setConfig((prev) => ({ ...prev, ...patch }));
  }

  function handleReset() {
    setConfig(DEFAULT_LAUNCHER_CONFIG);
    setActiveCategory(getPresetById(DEFAULT_LAUNCHER_CONFIG.selectedPresetId).category);
    setSimPhase('idle');
    setElapsedSeconds(0);
    setExportMessage(null);
  }

  function handleSimulateOpenLauncher() {
    if (!discordConnected || !usageGranted) {
      setSimPhase('idle');
      return;
    }

    if (config.autoLaunchEnabled) {
      if (config.autoLaunchDelayMs <= 0) {
        setCountdownMs(0);
        setElapsedSeconds(0);
        setSimPhase('running');
      } else {
        setCountdownMs(config.autoLaunchDelayMs);
        setSimPhase('counting');
      }
    } else {
      setSimPhase('idle');
    }
  }

  function handleManualPlayOrCancel() {
    if (simPhase === 'counting') {
      setSimPhase('idle');
      setCountdownMs(config.autoLaunchDelayMs);
      return;
    }
    if (simPhase === 'idle' && discordConnected && usageGranted) {
      setElapsedSeconds(0);
      setSimPhase('running');
    }
  }

  function handleSimulateCloseGame() {
    setSimPhase('idle');
    setElapsedSeconds(0);
  }

  async function handleDownloadZip() {
    if (!validation.valid) return;
    setIsExporting(true);
    setExportMessage(null);
    try {
      const filename = await downloadProjectZip(config);
      setExportMessage(`Proyecto exportado: ${filename}`);
    } catch {
      setExportMessage('No se pudo generar el archivo ZIP. Inténtalo de nuevo.');
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0D0F14] text-slate-100">
      <TopBar
        onDownloadZip={handleDownloadZip}
        isExporting={isExporting}
        canExport={validation.valid}
      />

      <main className="mx-auto max-w-[1360px] px-4 sm:px-6 py-8 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
              Launcher auto-ejecutable para Black Ops 2 en Android
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Adaptado a tu arquitectura de GD Launcher con Discord Social SDK, monitoreo por UsageStatsManager y arranque automático al abrir la app.
            </p>
          </div>

          {exportMessage && (
            <div
              role="status"
              className="rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-4 py-2 text-xs font-medium text-emerald-300"
            >
              {exportMessage}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] items-start">
          <ConfigPanel
            config={config}
            errors={validation.errors}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            onChange={handleConfigChange}
            onReset={handleReset}
          />

          <AndroidPreview
            config={config}
            discordConnected={discordConnected}
            usageGranted={usageGranted}
            simPhase={simPhase}
            countdownMs={countdownMs}
            elapsedSeconds={elapsedSeconds}
            onToggleDiscord={() => {
              setDiscordConnected((prev) => {
                const next = !prev;
                if (!next) setSimPhase('idle');
                return next;
              });
            }}
            onToggleUsage={() => {
              setUsageGranted((prev) => {
                const next = !prev;
                if (!next) setSimPhase('idle');
                return next;
              });
            }}
            onSimulateOpenLauncher={handleSimulateOpenLauncher}
            onManualPlayOrCancel={handleManualPlayOrCancel}
            onSimulateCloseGame={handleSimulateCloseGame}
            onUpdateManualState={(manualState) => handleConfigChange({ manualState })}
          />
        </div>

        <CodeExplorer
          files={generatedFiles}
          selectedPath={selectedPath}
          onSelectPath={setSelectedPath}
        />

        <SdkGuideSection
          discordAppId={config.discordAppId}
          bo2Package={config.bo2Package}
        />
      </main>
    </div>
  );
}
