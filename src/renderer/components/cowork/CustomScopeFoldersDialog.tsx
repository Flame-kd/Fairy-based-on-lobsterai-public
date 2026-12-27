import { ArrowUturnLeftIcon, FolderIcon, PlusIcon, ShieldCheckIcon, XMarkIcon } from '@heroicons/react/24/outline';
import React, { useEffect, useId, useState } from 'react';

import {
  DEFAULT_DSH_CUSTOM_SCOPE_CAPABILITIES,
  type DshCustomScopeCapabilities,
  DshCustomScopeTerminalAccess,
} from '../../../shared/dshEngine/hostConstants';
import { dshHostService } from '../../services/dshHost';
import { i18nService } from '../../services/i18n';
import Modal from '../common/Modal';

/** What the dialog hands back when the user saves. */
export interface CustomScopeSaveValue {
  roots: string[];
  capabilities: DshCustomScopeCapabilities;
  /**
   * Home composer only: the user ticked "apply to default". Sessions always
   * save for themselves, so this is false when a `sessionId` is present.
   */
  applyToDefault: boolean;
}

interface CustomScopeFoldersDialogProps {
  isOpen: boolean;
  saving?: boolean;
  error?: string | null;
  /**
   * The session's own working directory. It is always writable, so it is seeded
   * into the list when missing: the user should not have to add the workspace
   * they are already working in. It stays a normal entry they can remove.
   */
  workspaceDirectory?: string;
  /** Present inside a conversation: the dialog then saves for that session. */
  sessionId?: string;
  /**
   * The settings page edits the global default itself, so the "apply to
   * default" choice is meaningless there and is left out.
   */
  defaultScopeOnly?: boolean;
  onCancel: () => void;
  onConfirm: (value: CustomScopeSaveValue) => void;
  onResetToDefault?: () => void | Promise<void>;
}

const normalizeScopePathForCompare = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z]:[/\\]?$/.test(trimmed)) {
    return `${trimmed[0].toLowerCase()}:\\`;
  }
  return (trimmed === '/' ? '/' : trimmed.replace(/[/\\]+$/, '')).toLowerCase();
};

const isWindowsDriveRoot = (dirPath: string): boolean => (
  window.electron?.platform === 'win32' && /^[a-zA-Z]:[/\\]?$/.test(dirPath.trim())
);

/**
 * Seed the session's own working directory into the folder list. The workspace
 * is always writable under `custom-scope`; the user should not have to add the
 * folder they are already working in. It stays an ordinary entry they can remove.
 */
export function withWorkspaceRoot(loaded: string[], workspaceDirectory?: string): string[] {
  const workspace = typeof workspaceDirectory === 'string' ? workspaceDirectory.trim() : '';
  if (!workspace) return loaded;
  const normalizedWorkspace = normalizeScopePathForCompare(workspace);
  const present = loaded.some((root) => normalizeScopePathForCompare(root) === normalizedWorkspace);
  return present ? loaded : [workspace, ...loaded];
}

const TERMINAL_OPTIONS = [
  { value: DshCustomScopeTerminalAccess.Off, labelKey: 'coworkCustomScopeTerminalOff' },
  { value: DshCustomScopeTerminalAccess.Safe, labelKey: 'coworkCustomScopeTerminalSafe' },
  { value: DshCustomScopeTerminalAccess.All, labelKey: 'coworkCustomScopeTerminalAll' },
] as const;

/** Picks the folders that the custom permission scope may freely edit. */
const CustomScopeFoldersDialog: React.FC<CustomScopeFoldersDialogProps> = ({
  isOpen,
  saving = false,
  error = null,
  workspaceDirectory,
  sessionId,
  defaultScopeOnly = false,
  onCancel,
  onConfirm,
  onResetToDefault,
}) => {
  const titleId = useId();
  const descriptionId = useId();
  const [roots, setRoots] = useState<string[]>([]);
  const [capabilities, setCapabilities] = useState<DshCustomScopeCapabilities>({
    ...DEFAULT_DSH_CUSTOM_SCOPE_CAPABILITIES,
  });
  // Home composer only: ticked means "write these as the global default".
  // Unticked stages them for the next new session instead.
  const [applyToDefault, setApplyToDefault] = useState(false);
  const [hasSessionOverride, setHasSessionOverride] = useState(false);
  const [loading, setLoading] = useState(false);
  const [picking, setPicking] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);
    setApplyToDefault(false);
    setLocalError(null);

    if (sessionId) {
      void Promise.all([
        dshHostService.getCustomScopeRootsWithMeta(sessionId),
        dshHostService.getCustomScopeCapabilities(),
      ]).then(([rootsMeta, loadedCapabilities]) => {
        if (!active) return;
        setRoots(withWorkspaceRoot(rootsMeta.roots, workspaceDirectory));
        const sessionOverride = loadedCapabilities.sessions[sessionId];
        setCapabilities({ ...(sessionOverride ?? loadedCapabilities.capabilities) });
        setHasSessionOverride(rootsMeta.hasOverride || Boolean(sessionOverride));
        setLoading(false);
      });
    } else if (defaultScopeOnly) {
      void Promise.all([
        dshHostService.getCustomScopeRoots(),
        dshHostService.getCustomScopeCapabilities(),
      ]).then(([loadedRoots, loadedCapabilities]) => {
        if (!active) return;
        setRoots(withWorkspaceRoot(loadedRoots, workspaceDirectory));
        setCapabilities({ ...loadedCapabilities.capabilities });
        setHasSessionOverride(false);
        setLoading(false);
      });
    } else {
      void Promise.all([
        dshHostService.getCustomScopeRoots(),
        dshHostService.getCustomScopeCapabilities(),
        dshHostService.getPendingSessionScope(),
      ]).then(([loadedRoots, loadedCapabilities, staged]) => {
        if (!active) return;
        const effectiveRoots = staged?.roots ?? loadedRoots;
        const effectiveCapabilities = staged?.capabilities ?? loadedCapabilities.capabilities;
        setRoots(withWorkspaceRoot(effectiveRoots, workspaceDirectory));
        setCapabilities({ ...effectiveCapabilities });
        setHasSessionOverride(false);
        setLoading(false);
      });
    }

    return () => {
      active = false;
    };
  }, [isOpen, workspaceDirectory, sessionId, defaultScopeOnly]);

  const handleAdd = async () => {
    if (picking || saving || resetting) return;
    setPicking(true);
    setLocalError(null);
    try {
      const result = await window.electron.dialog.selectDirectory();
      if (result?.success && result.path) {
        if (isWindowsDriveRoot(result.path)) {
          setLocalError(i18nService.t('coworkCustomScopeDriveRootError'));
          return;
        }
        const normalizedCandidate = normalizeScopePathForCompare(result.path);
        setRoots((current) => {
          if (current.some((root) => normalizeScopePathForCompare(root) === normalizedCandidate)) {
            return current;
          }
          return [...current, result.path!];
        });
      }
    } finally {
      setPicking(false);
    }
  };

  const handleRemove = (target: string) => {
    setLocalError(null);
    setRoots((current) => current.filter((root) => root !== target));
  };

  const handleRestoreWorkspace = () => {
    const workspace = typeof workspaceDirectory === 'string' ? workspaceDirectory.trim() : '';
    if (!workspace) return;
    setLocalError(null);
    setRoots((current) => withWorkspaceRoot(current, workspace));
  };

  const handleResetToDefault = async () => {
    if (!sessionId || resetting || saving) return;
    setResetting(true);
    setLocalError(null);
    try {
      await dshHostService.clearCustomScopeSessionRoots(sessionId);
      await dshHostService.clearCustomScopeSessionCapabilities(sessionId);
      const [globalRoots, globalCapabilities] = await Promise.all([
        dshHostService.getCustomScopeRoots(),
        dshHostService.getCustomScopeCapabilities(),
      ]);
      setRoots(withWorkspaceRoot(globalRoots, workspaceDirectory));
      setCapabilities({ ...globalCapabilities.capabilities });
      setHasSessionOverride(false);
      await onResetToDefault?.();
    } finally {
      setResetting(false);
    }
  };

  const patchCapabilities = (patch: Partial<DshCustomScopeCapabilities>) => {
    setLocalError(null);
    setCapabilities((current) => ({ ...current, ...patch }));
  };

  const trimmedWorkspace = typeof workspaceDirectory === 'string' ? workspaceDirectory.trim() : '';
  const normalizedWorkspace = trimmedWorkspace ? normalizeScopePathForCompare(trimmedWorkspace) : '';
  const hasWorkspaceInRoots = Boolean(
    normalizedWorkspace && roots.some((root) => normalizeScopePathForCompare(root) === normalizedWorkspace),
  );
  const hasCapabilityGrant =
    capabilities.terminal !== DshCustomScopeTerminalAccess.Off
    || capabilities.schedules
    || capabilities.logs;
  const canConfirm = !loading && !saving && !resetting && (roots.length > 0 || hasCapabilityGrant);
  const displayedError = localError || error;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => { if (!saving && !resetting) onCancel(); }}
      onEscape={() => { if (!saving && !resetting) onCancel(); }}
      overlayClassName="fixed inset-0 z-[9999] flex items-center justify-center modal-backdrop px-4"
      className="modal-content w-full max-w-[520px] overflow-hidden rounded-2xl border border-border bg-surface shadow-modal"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
      >
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <ShieldCheckIcon className="h-5 w-5 shrink-0 text-secondary" aria-hidden={true} />
            <h2 id={titleId} className="text-base font-semibold text-foreground">
              {i18nService.t('coworkCustomScopeDialogTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => { if (!saving && !resetting) onCancel(); }}
            disabled={saving || resetting}
            aria-label={i18nService.t('close')}
            className="rounded-lg p-1 text-secondary transition-colors hover:bg-surface-raised hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            <XMarkIcon className="h-4 w-4" aria-hidden={true} />
          </button>
        </div>

        <div className="space-y-3.5 px-6 pb-5 max-h-[75vh] overflow-y-auto">
          <p id={descriptionId} className="text-sm leading-relaxed text-secondary">
            {i18nService.t('coworkCustomScopeDialogDesc')}
          </p>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs leading-relaxed text-secondary/85">
              {i18nService.t('coworkCustomScopeWorkspaceNote')}
            </p>
            <span className="shrink-0 rounded-md bg-surface-raised px-2 py-0.5 text-[11px] font-medium text-secondary tabular-nums">
              {i18nService.t('coworkCustomScopeFolderCount').replace('{count}', String(roots.length))}
            </span>
          </div>

          <div className="rounded-xl border border-border/70 bg-surface-raised/60">
            {roots.length === 0 ? (
              <p className="px-3.5 py-4 text-xs text-secondary">
                {i18nService.t('coworkCustomScopeEmpty')}
              </p>
            ) : (
              <ul className="divide-y divide-border/60 max-h-44 overflow-y-auto">
                {roots.map((root) => {
                  const isWorkspace = Boolean(
                    normalizedWorkspace && normalizeScopePathForCompare(root) === normalizedWorkspace,
                  );
                  return (
                    <li key={root} className="flex items-center gap-2.5 px-3.5 py-2">
                      <FolderIcon className="h-4 w-4 shrink-0 text-secondary" aria-hidden={true} />
                      <span className="min-w-0 flex-1 truncate text-xs text-foreground" title={root}>
                        {root}
                      </span>
                      {isWorkspace && (
                        <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[10.5px] font-medium text-primary">
                          {i18nService.t('coworkCustomScopeWorkspaceBadge')}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemove(root)}
                        disabled={saving || resetting}
                        aria-label={i18nService.t('coworkCustomScopeRemove')}
                        title={i18nService.t('coworkCustomScopeRemove')}
                        className="rounded-md p-1 text-secondary transition-colors hover:bg-surface-raised hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <XMarkIcon className="h-3.5 w-3.5" aria-hidden={true} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => { void handleAdd(); }}
              disabled={loading || picking || saving || resetting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-raised disabled:cursor-not-allowed disabled:opacity-50"
            >
              <PlusIcon className="h-3.5 w-3.5" aria-hidden={true} />
              {i18nService.t('coworkCustomScopeAddFolder')}
            </button>
            {trimmedWorkspace && !hasWorkspaceInRoots && (
              <button
                type="button"
                onClick={handleRestoreWorkspace}
                disabled={loading || saving || resetting}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-surface-raised/60 px-2.5 py-1.5 text-xs text-secondary transition-colors hover:bg-surface-raised hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FolderIcon className="h-3.5 w-3.5" aria-hidden={true} />
                {i18nService.t('coworkCustomScopeRestoreWorkspace')}
              </button>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-border/70 bg-surface-raised/60 px-3.5 py-3">
            <p className="text-xs font-semibold text-foreground">
              {i18nService.t('coworkCustomScopeCapabilitiesTitle')}
            </p>

            <div className="space-y-1.5">
              <label
                htmlFor={`${titleId}-terminal`}
                className="block text-xs font-medium text-foreground"
              >
                {i18nService.t('coworkCustomScopeTerminalLabel')}
              </label>
              <select
                id={`${titleId}-terminal`}
                value={capabilities.terminal}
                onChange={(event) => patchCapabilities({
                  terminal: event.target.value as DshCustomScopeCapabilities['terminal'],
                })}
                disabled={saving || resetting}
                className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                {TERMINAL_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {i18nService.t(option.labelKey)}
                  </option>
                ))}
              </select>
              <p className="text-[11px] leading-relaxed text-secondary/85">
                {i18nService.t('coworkCustomScopeTerminalHint')}
              </p>
            </div>

            <div className="space-y-1">
              <label className="flex items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={capabilities.schedules}
                  onChange={(event) => patchCapabilities({ schedules: event.target.checked })}
                  disabled={saving || resetting}
                  className="h-3.5 w-3.5 shrink-0"
                />
                {i18nService.t('coworkCustomScopeSchedulesLabel')}
              </label>
              <p className="text-[11px] leading-relaxed text-secondary/85">
                {i18nService.t('coworkCustomScopeSchedulesHint')}
              </p>
            </div>

            <div className="space-y-1">
              <label className="flex items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={capabilities.logs}
                  onChange={(event) => patchCapabilities({ logs: event.target.checked })}
                  disabled={saving || resetting}
                  className="h-3.5 w-3.5 shrink-0"
                />
                {i18nService.t('coworkCustomScopeLogsLabel')}
              </label>
              <p className="text-[11px] leading-relaxed text-secondary/85">
                {i18nService.t('coworkCustomScopeLogsHint')}
              </p>
            </div>
          </div>

          {sessionId ? (
            <p className="text-[11px] leading-relaxed text-secondary/85">
              {i18nService.t('coworkCustomScopeSessionScopeNote')}
            </p>
          ) : defaultScopeOnly ? null : (
            <div className="space-y-1">
              <label className="flex items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={applyToDefault}
                  onChange={(event) => setApplyToDefault(event.target.checked)}
                  disabled={saving}
                  className="h-3.5 w-3.5 shrink-0"
                />
                {i18nService.t('coworkCustomScopeApplyToDefault')}
              </label>
              <p className="text-[11px] leading-relaxed text-secondary/85">
                {i18nService.t('coworkCustomScopeApplyToDefaultHint')}
              </p>
            </div>
          )}

          {displayedError && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-800/70 dark:bg-red-950/40 dark:text-red-300">
              {displayedError}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2.5 px-6 pb-5 pt-0.5">
          <div>
            {sessionId && hasSessionOverride && (
              <button
                type="button"
                onClick={() => { void handleResetToDefault(); }}
                disabled={loading || saving || resetting}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-secondary transition-colors hover:bg-surface-raised hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ArrowUturnLeftIcon className="h-3.5 w-3.5" aria-hidden={true} />
                {i18nService.t('coworkCustomScopeResetSessionDefault')}
              </button>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              autoFocus
              onClick={onCancel}
              disabled={saving || resetting}
              className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-raised disabled:cursor-not-allowed disabled:opacity-50"
            >
              {i18nService.t('cancel')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (canConfirm) {
                  onConfirm({
                    roots,
                    capabilities,
                    applyToDefault: defaultScopeOnly ? true : (sessionId ? false : applyToDefault),
                  });
                }
              }}
              disabled={!canConfirm}
              className="rounded-xl bg-action px-4 py-2 text-sm font-medium text-action-foreground transition-colors hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {i18nService.t('coworkCustomScopeApply')}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default CustomScopeFoldersDialog;
