/**
 * App identity constants.
 *
 * A fork build (Fairy) can own its own userData directory, taskbar group and
 * protocol handler instead of sharing them with the stock LobsterAI app. The
 * identity is resolved in this order:
 *
 *   1. environment variables (packaging scripts and dev runs),
 *   2. `fairy-identity.json` shipped as an extraResource of a forked package,
 *   3. the stock LobsterAI defaults below.
 *
 * A fork package ships the json next to app.asar, so double-clicking the
 * binary keeps the fork identity without any environment setup.
 */
import { existsSync, readFileSync } from 'fs';
import path from 'path';

interface AppIdentity {
  appName?: string;
  appDisplayName?: string;
  appId?: string;
  appUserModelId?: string;
  protocolScheme?: string;
}

const IDENTITY_RESOURCE_FILENAME = 'fairy-identity.json';

function readIdentityFile(): AppIdentity {
  const resourcesPath = process.resourcesPath;
  if (typeof resourcesPath !== 'string' || resourcesPath.length === 0) return {};
  const identityPath = path.join(resourcesPath, IDENTITY_RESOURCE_FILENAME);
  if (!existsSync(identityPath)) return {};
  try {
    const parsed: unknown = JSON.parse(readFileSync(identityPath, 'utf8'));
    return parsed && typeof parsed === 'object' ? (parsed as AppIdentity) : {};
  } catch {
    return {};
  }
}

function readIdentityEnv(name: string): string | null {
  const raw = process.env[name];
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  return value.length > 0 ? value : null;
}

const identityFile = readIdentityFile();

function resolveIdentity(envName: string, fileValue: string | undefined, fallback: string): string {
  const fromEnv = readIdentityEnv(envName);
  if (fromEnv) return fromEnv;
  if (typeof fileValue === 'string' && fileValue.trim().length > 0) return fileValue.trim();
  return fallback;
}

export const APP_NAME = resolveIdentity('FAIRY_APP_NAME', identityFile.appName, 'LobsterAI');
/** 界面上显示的产品名；与 APP_NAME 分开，避免影响 userData 等路径推导 */
export const APP_DISPLAY_NAME = resolveIdentity(
  'FAIRY_APP_DISPLAY_NAME',
  identityFile.appDisplayName,
  'Fairy',
);
export const APP_ID = resolveIdentity('FAIRY_APP_ID', identityFile.appId, 'lobsterai');
export const APP_USER_MODEL_ID = resolveIdentity(
  'FAIRY_APP_USER_MODEL_ID',
  identityFile.appUserModelId,
  'com.lobsterai.app',
);
/** Custom URL scheme used for OAuth callbacks and taskbar grouping. */
export const APP_PROTOCOL_SCHEME = resolveIdentity(
  'FAIRY_APP_PROTOCOL_SCHEME',
  identityFile.protocolScheme,
  'lobsterai',
);
export const APP_ATTENTION_BADGE_COLOR = '#FF3B30';
export const DB_FILENAME = 'lobsterai.sqlite';
export const APP_UPDATE_DOWNLOAD_DIR_NAME = 'updates';
