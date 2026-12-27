import { describe, expect, test } from 'vitest';

import { withWorkspaceRoot } from './CustomScopeFoldersDialog';

describe('withWorkspaceRoot', () => {
  test('seeds the session workspace ahead of the existing folders', () => {
    expect(withWorkspaceRoot(['D:\\notes'], 'E:\\projects\\alpha')).toEqual([
      'E:\\projects\\alpha',
      'D:\\notes',
    ]);
  });

  test('leaves the list alone when the workspace is already there', () => {
    expect(withWorkspaceRoot(['E:\\projects\\alpha', 'D:\\notes'], 'E:\\Projects\\Alpha')).toEqual([
      'E:\\projects\\alpha',
      'D:\\notes',
    ]);
  });

  test('ignores an empty workspace and deduplicates trailing slashes', () => {
    expect(withWorkspaceRoot(['D:\\notes'], undefined)).toEqual(['D:\\notes']);
    expect(withWorkspaceRoot(['D:\\notes'], '  ')).toEqual(['D:\\notes']);
    expect(withWorkspaceRoot(['E:\\projects\\alpha\\', 'D:\\notes'], 'E:\\projects\\alpha')).toEqual([
      'E:\\projects\\alpha\\',
      'D:\\notes',
    ]);
  });
});
