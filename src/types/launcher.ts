export type BO2ModeCategory = 'zombies' | 'multiplayer' | 'campaign' | 'custom';

export interface BO2Preset {
  id: string;
  category: BO2ModeCategory;
  label: string;
  details: string;
  defaultState: string;
  largeImageKey: string;
  largeImageText: string;
  smallImageKey: string;
  smallImageText: string;
}

export interface LauncherConfig {
  appName: string;
  launcherPackage: string;
  bo2Package: string;
  discordAppId: string;
  selectedPresetId: string;
  manualState: string;
  autoLaunchEnabled: boolean;
  autoLaunchDelayMs: number;
  clearPresenceOnExit: boolean;
  pollIntervalMs: number;
  showNotificationConfigAction: boolean;
}

export interface ValidationErrors {
  appName?: string;
  launcherPackage?: string;
  bo2Package?: string;
  discordAppId?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationErrors;
}

export interface GeneratedFile {
  path: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'markdown' | 'cpp' | 'yaml' | 'properties';
  description: string;
  content: string;
}

export interface PresencePayload {
  details: string;
  state: string;
  largeImageKey: string;
  largeImageText: string;
  smallImageKey: string;
  smallImageText: string;
}
