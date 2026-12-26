import fs from 'node:fs';
import path from 'node:path';

import { app } from 'electron';

import { DSH_PROFILE_DIR_NAME } from '../../shared/dshEngine/hostConstants';
import { getRecentComputerUseLogEntries } from '../computerUse/computerUseLogs';
import { getRecentMainLogEntries } from '../logger';
import { getCoworkLogPath } from './coworkLogger';
import type { LogArchiveEntry } from './logExport';

function isExistingRegularFile(filePath: string): boolean {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

export function buildLogExportEntries(options: {
  mainLogEntries: LogArchiveEntry[];
  coworkLogPath: string;
  computerUseLogEntries: LogArchiveEntry[];
  userDataDir: string;
  appDataDir: string;
  platform?: NodeJS.Platform;
}): LogArchiveEntry[] {
  const platform = options.platform ?? process.platform;
  const optionalEntries: LogArchiveEntry[] = [
    { archiveName: 'dsh.log', filePath: path.join(options.userDataDir, DSH_PROFILE_DIR_NAME, 'dsh.log') },
    ...(platform === 'win32' ? [{
      archiveName: 'install-timing.log',
      filePath: path.join(options.appDataDir, 'LobsterAI', 'install-timing.log'),
    }] : []),
  ];

  return [
    ...options.mainLogEntries,
    ...(isExistingRegularFile(options.coworkLogPath)
      ? [{ archiveName: 'cowork.log', filePath: options.coworkLogPath }]
      : []),
    ...options.computerUseLogEntries,
    ...optionalEntries.filter((entry) => isExistingRegularFile(entry.filePath)),
  ];
}

export function getLogExportEntries(): LogArchiveEntry[] {
  return buildLogExportEntries({
    mainLogEntries: getRecentMainLogEntries(),
    coworkLogPath: getCoworkLogPath(),
    computerUseLogEntries: getRecentComputerUseLogEntries(),
    userDataDir: app.getPath('userData'),
    appDataDir: app.getPath('appData'),
  });
}

/** Upper bound on log lines a single `lobster_logs` call hands to the model. */
export const APP_LOG_READ_LINE_LIMIT = 500;

/** The last `lines` lines of a text file, newest last; missing files read as empty. */
function readTailLines(filePath: string, lines: number): string {
  try {
    const text = fs.readFileSync(filePath, 'utf-8');
    const all = text.split(/\r?\n/u);
    if (all.length > 0 && all[all.length - 1] === '') all.pop();
    return all.slice(-lines).join('\n');
  } catch {
    return '';
  }
}

/**
 * Reads LobsterAI's application logs for the `lobster_logs` built-in tool. With
 * no `name` it reports which logs exist; with one it returns that log's tail.
 */
export function readAppLogs(request: { name?: string; lines?: number } = {}): {
  available: string[];
  name?: string;
  text: string;
} {
  const entries = getLogExportEntries();
  const available = entries.map((entry) => entry.archiveName);
  const requested = typeof request.name === 'string' ? request.name.trim() : '';
  if (!requested) {
    return {
      available,
      text: available.length > 0
        ? `可读取的日志：${available.join('、')}`
        : '当前没有可读取的日志文件',
    };
  }
  const matched = entries.find((entry) => entry.archiveName.toLowerCase() === requested.toLowerCase());
  if (!matched) {
    throw new Error(`未找到日志 "${requested}"；可读取：${available.join('、') || '无'}`);
  }
  const requestedLines = request.lines === undefined ? 100 : request.lines;
  const bounded = Number.isFinite(requestedLines)
    ? Math.min(Math.max(Math.round(requestedLines), 1), APP_LOG_READ_LINE_LIMIT)
    : 100;
  const text = readTailLines(matched.filePath, bounded);
  return { available, name: matched.archiveName, text };
}
