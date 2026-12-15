import type {
  BO2Preset,
  LauncherConfig,
  PresencePayload,
  ValidationErrors,
  ValidationResult,
} from '../types/launcher';

export const BO2_PRESETS: BO2Preset[] = [
  {
    id: 'zombies-origins',
    category: 'zombies',
    label: 'Zombies · Origins',
    details: 'Zombies — Origins',
    defaultState: 'T6 Requiem · Plutonium (Android)',
    largeImageKey: 'bo2_origins',
    largeImageText: 'Call of Duty: Black Ops II',
    smallImageKey: 'perk_juggernog',
    smallImageText: 'Modo Zombies',
  },
  {
    id: 'zombies-mob',
    category: 'zombies',
    label: 'Zombies · Mob of the Dead',
    details: 'Zombies — Mob of the Dead',
    defaultState: 'Alcatraz · T6 Requiem Android',
    largeImageKey: 'bo2_mob',
    largeImageText: 'Call of Duty: Black Ops II',
    smallImageKey: 'perk_juggernog',
    smallImageText: 'Modo Zombies',
  },
  {
    id: 'zombies-tranzit',
    category: 'zombies',
    label: 'Zombies · TranZit',
    details: 'Zombies — Green Run (TranZit)',
    defaultState: 'T6 Requiem · Plutonium (Android)',
    largeImageKey: 'bo2_tranzit',
    largeImageText: 'Call of Duty: Black Ops II',
    smallImageKey: 'perk_juggernog',
    smallImageText: 'Modo Zombies',
  },
  {
    id: 'zombies-buried',
    category: 'zombies',
    label: 'Zombies · Buried',
    details: 'Zombies — Resolution 1295 (Buried)',
    defaultState: 'Subiendo rondas · T6 Requiem',
    largeImageKey: 'bo2_buried',
    largeImageText: 'Call of Duty: Black Ops II',
    smallImageKey: 'perk_juggernog',
    smallImageText: 'Modo Zombies',
  },
  {
    id: 'mp-nuketown',
    category: 'multiplayer',
    label: 'Multiplayer · Nuketown 2025',
    details: 'Multijugador — Nuketown 2025',
    defaultState: 'Plutonium T6 · T6 Requiem Android',
    largeImageKey: 'bo2_nuketown',
    largeImageText: 'Call of Duty: Black Ops II',
    smallImageKey: 'bo2_mp_icon',
    smallImageText: 'Multijugador',
  },
  {
    id: 'mp-hijacked',
    category: 'multiplayer',
    label: 'Multiplayer · Hijacked',
    details: 'Multijugador — Hijacked',
    defaultState: 'Plutonium T6 · T6 Requiem Android',
    largeImageKey: 'bo2_hijacked',
    largeImageText: 'Call of Duty: Black Ops II',
    smallImageKey: 'bo2_mp_icon',
    smallImageText: 'Multijugador',
  },
  {
    id: 'mp-standoff',
    category: 'multiplayer',
    label: 'Multiplayer · Standoff',
    details: 'Multijugador — Standoff',
    defaultState: 'Partida competitiva · T6 Requiem',
    largeImageKey: 'bo2_standoff',
    largeImageText: 'Call of Duty: Black Ops II',
    smallImageKey: 'bo2_mp_icon',
    smallImageText: 'Multijugador',
  },
  {
    id: 'campaign',
    category: 'campaign',
    label: 'Campaña · Historia 2025',
    details: 'Campaña — Black Ops II',
    defaultState: 'T6 Requiem (Port Nativo)',
    largeImageKey: 'bo2_cover',
    largeImageText: 'Call of Duty: Black Ops II',
    smallImageKey: 'bo2_android',
    smallImageText: 'T6 Requiem Android',
  },
  {
    id: 'custom',
    category: 'custom',
    label: 'Personalizado',
    details: 'Black Ops II — T6 Requiem',
    defaultState: 'Jugando Plutonium en Android',
    largeImageKey: 'bo2_cover',
    largeImageText: 'Call of Duty: Black Ops II',
    smallImageKey: 'bo2_android',
    smallImageText: 'T6 Requiem Android',
  },
];

export const DEFAULT_LAUNCHER_CONFIG: LauncherConfig = {
  appName: 'BO2 Requiem Launcher',
  launcherPackage: 'com.bo2launcher.app',
  bo2Package: 'com.t6requiem.bo2arm',
  discordAppId: '1581399876288385190',
  selectedPresetId: 'zombies-origins',
  manualState: '',
  autoLaunchEnabled: true,
  autoLaunchDelayMs: 1500,
  clearPresenceOnExit: true,
  pollIntervalMs: 2000,
  showNotificationConfigAction: true,
};

const PACKAGE_NAME_REGEX = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;
const DISCORD_SNOWFLAKE_REGEX = /^\d{17,20}$/;

export function validateDiscordAppId(appId: string): string | undefined {
  const trimmed = appId.trim();
  if (!trimmed) {
    return 'Ingresa el Application ID de tu app en Discord Developer Portal.';
  }
  if (!DISCORD_SNOWFLAKE_REGEX.test(trimmed)) {
    return 'El Application ID debe tener entre 17 y 20 dígitos numéricos.';
  }
  return undefined;
}

export function validateAndroidPackage(pkg: string, label: string): string | undefined {
  const trimmed = pkg.trim();
  if (!trimmed) {
    return `Ingresa el package name de ${label}.`;
  }
  if (!PACKAGE_NAME_REGEX.test(trimmed)) {
    return `Formato inválido para ${label} (ej. com.activision.bo2).`;
  }
  return undefined;
}

export function validateLauncherConfig(config: LauncherConfig): ValidationResult {
  const errors: ValidationErrors = {};

  if (!config.appName.trim()) {
    errors.appName = 'El nombre del launcher es obligatorio.';
  }

  const launcherPkgErr = validateAndroidPackage(config.launcherPackage, 'tu launcher');
  if (launcherPkgErr) errors.launcherPackage = launcherPkgErr;

  const bo2PkgErr = validateAndroidPackage(config.bo2Package, 'Black Ops 2');
  if (bo2PkgErr) errors.bo2Package = bo2PkgErr;

  if (
    !launcherPkgErr &&
    !bo2PkgErr &&
    config.launcherPackage.trim() === config.bo2Package.trim()
  ) {
    errors.bo2Package = 'El package de BO2 no puede ser idéntico al package del launcher.';
  }

  const appIdErr = validateDiscordAppId(config.discordAppId);
  if (appIdErr) errors.discordAppId = appIdErr;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function getPresetById(presetId: string): BO2Preset {
  return BO2_PRESETS.find((preset) => preset.id === presetId) ?? BO2_PRESETS[0];
}

export function buildPresencePayload(config: LauncherConfig): PresencePayload {
  const preset = getPresetById(config.selectedPresetId);
  const customState = config.manualState.trim();

  return {
    details: preset.details,
    state: customState.length > 0 ? customState : preset.defaultState,
    largeImageKey: preset.largeImageKey,
    largeImageText: preset.largeImageText,
    smallImageKey: preset.smallImageKey,
    smallImageText: preset.smallImageText,
  };
}

export function formatElapsedTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;

  const pad = (n: number) => n.toString().padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}
