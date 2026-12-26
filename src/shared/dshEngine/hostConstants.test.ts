import { describe, expect, test } from 'vitest';

import {
  DEFAULT_DSH_CUSTOM_SCOPE_CAPABILITIES,
  DshCustomScopeTerminalAccess,
  DshPermissionPreset,
  normalizeDshCustomScopeCapabilities,
  normalizeDshCustomScopeRoots,
  normalizeDshCustomScopeSessionCapabilities,
  normalizeDshCustomScopeSessionRoots,
  normalizeDshPendingSessionScope,
  parseDshPermissionPreset,
  resolveDshCustomScopeCapabilities,
  resolveDshCustomScopeRoots,
} from './hostConstants';

describe('custom permission scope', () => {
  test('accepts custom-scope as a permission preset', () => {
    expect(parseDshPermissionPreset('custom-scope')).toBe(DshPermissionPreset.CustomScope);
    expect(parseDshPermissionPreset('  custom-scope  ')).toBe(DshPermissionPreset.CustomScope);
    expect(parseDshPermissionPreset('custom')).toBeNull();
    expect(parseDshPermissionPreset('')).toBeNull();
  });

  test('normalizes absolute, deduplicated, bounded writable roots', () => {
    expect(
      normalizeDshCustomScopeRoots([
        'E:\\projects\\alpha',
        'E:\\projects\\alpha',
        ' /home/alice/notes ',
        'relative/path',
        '',
        42,
        'C:\\bad\0path',
      ]),
    ).toEqual(['E:\\projects\\alpha', '/home/alice/notes']);

    expect(normalizeDshCustomScopeRoots(null)).toEqual([]);
    expect(normalizeDshCustomScopeRoots('E:\\projects\\alpha')).toEqual([]);
  });
});

describe('custom scope capability switches', () => {
  test('defaults to every switch off', () => {
    expect(normalizeDshCustomScopeCapabilities(undefined)).toEqual(DEFAULT_DSH_CUSTOM_SCOPE_CAPABILITIES);
    expect(normalizeDshCustomScopeCapabilities({})).toEqual(DEFAULT_DSH_CUSTOM_SCOPE_CAPABILITIES);
    expect(DEFAULT_DSH_CUSTOM_SCOPE_CAPABILITIES).toEqual({
      terminal: DshCustomScopeTerminalAccess.Off,
      schedules: false,
      logs: false,
    });
  });

  test('keeps recognized values and drops unknown terminal levels', () => {
    expect(normalizeDshCustomScopeCapabilities({
      terminal: DshCustomScopeTerminalAccess.Safe, schedules: true, logs: true,
    })).toEqual({ terminal: 'safe', schedules: true, logs: true });
    expect(normalizeDshCustomScopeCapabilities({ terminal: 'yolo', schedules: 'yes', logs: 1 })).toEqual({
      terminal: 'off', schedules: false, logs: false,
    });
  });

  test('normalizes per-session overrides', () => {
    const sessions = normalizeDshCustomScopeSessionCapabilities({
      'session-a': { terminal: 'all', schedules: true, logs: true },
      '': { terminal: 'safe' },
      'session-b': { terminal: 'off' },
    });
    expect(sessions).toEqual({
      'session-a': { terminal: 'all', schedules: true, logs: true },
      'session-b': { terminal: 'off', schedules: false, logs: false },
    });
    expect(normalizeDshCustomScopeSessionCapabilities(null)).toEqual({});
    expect(normalizeDshCustomScopeSessionCapabilities([])).toEqual({});
  });

  test('a session uses its own switches and otherwise falls back to the global default', () => {
    const global = { terminal: 'safe', schedules: false, logs: true } as const;
    const sessions = { 'session-a': { terminal: 'all', schedules: true, logs: false } } as const;
    expect(resolveDshCustomScopeCapabilities(global, sessions, 'session-a'))
      .toEqual({ terminal: 'all', schedules: true, logs: false });
    expect(resolveDshCustomScopeCapabilities(global, sessions, 'session-b')).toEqual(global);
    expect(resolveDshCustomScopeCapabilities(global, sessions, undefined)).toEqual(global);
  });

  test('normalizes per-session folder overrides', () => {
    const sessions = normalizeDshCustomScopeSessionRoots({
      'session-a': ['E:\\projects\\alpha', 'E:\\projects\\alpha', 'relative/path'],
      '': ['E:\\projects\\beta'],
      'session-b': 'not-a-list',
    });
    expect(sessions).toEqual({
      'session-a': ['E:\\projects\\alpha'],
      'session-b': [],
    });
    expect(normalizeDshCustomScopeSessionRoots(null)).toEqual({});
  });

  test('a session uses its own folder list and otherwise falls back to the global one', () => {
    const global = ['E:\\projects\\alpha'];
    const sessions = { 'session-a': ['D:\\notes'] };
    expect(resolveDshCustomScopeRoots(global, sessions, 'session-a')).toEqual(['D:\\notes']);
    expect(resolveDshCustomScopeRoots(global, sessions, 'session-b')).toEqual(global);
    expect(resolveDshCustomScopeRoots(global, sessions, undefined)).toEqual(global);
  });
});

describe('pending next-session scope', () => {
  test('keeps the staged preset, folders and switches', () => {
    expect(normalizeDshPendingSessionScope({
      preset: DshPermissionPreset.CustomScope,
      roots: ['E:\\projects\\alpha'],
      capabilities: { terminal: 'safe', schedules: true, logs: false },
    })).toEqual({
      preset: DshPermissionPreset.CustomScope,
      roots: ['E:\\projects\\alpha'],
      capabilities: { terminal: 'safe', schedules: true, logs: false },
    });
  });

  test('returns null when nothing was staged', () => {
    expect(normalizeDshPendingSessionScope(undefined)).toBeNull();
    expect(normalizeDshPendingSessionScope(null)).toBeNull();
    expect(normalizeDshPendingSessionScope({})).toBeNull();
    expect(normalizeDshPendingSessionScope({ preset: 'nope' })).toBeNull();
    expect(normalizeDshPendingSessionScope([])).toBeNull();
  });
});
