import { describe, expect, test } from 'vitest';

import {
  DshPermissionPreset,
  normalizeDshCustomScopeRoots,
  parseDshPermissionPreset,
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
