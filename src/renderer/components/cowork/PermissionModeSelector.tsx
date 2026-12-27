import {
  CheckIcon,
  ChevronDownIcon,
  EyeIcon,
  FolderIcon,
  ShieldCheckIcon,
  ShieldExclamationIcon,
} from '@heroicons/react/24/outline';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import {
  DEFAULT_DSH_CUSTOM_SCOPE_CAPABILITIES,
  DEFAULT_DSH_PERMISSION_PRESET,
  type DshCustomScopeCapabilities,
  DshPermissionPreset,
} from '../../../shared/dshEngine/hostConstants';
import {
  DSH_CUSTOM_SCOPE_CHANGED_EVENT,
  DSH_PERMISSION_PRESET_CHANGED_EVENT,
  dshHostService,
  type DshPermissionPresetChangedDetail,
  shouldApplyPermissionPresetEvent,
} from '../../services/dshHost';
import { i18nService } from '../../services/i18n';
import CustomScopeFoldersDialog, { type CustomScopeSaveValue, withWorkspaceRoot } from './CustomScopeFoldersDialog';
import FullAccessConfirmDialog from './FullAccessConfirmDialog';
import {
  formatCustomScopeSummary,
  getPermissionPresetOption,
  PERMISSION_PRESET_OPTIONS,
  requiresPermissionPresetConfirmation,
} from './permissionPresetOptions';

interface PermissionModeSelectorProps {
  sessionId?: string | null;
  /** The session working directory; seeded into the custom-scope folder list. */
  workspaceDirectory?: string;
  compact?: boolean;
  disabled?: boolean;
}

const PRESET_ICONS: Record<DshPermissionPreset, React.ComponentType<{ className?: string }>> = {
  [DshPermissionPreset.ReadOnly]: EyeIcon,
  [DshPermissionPreset.WorkspaceWrite]: ShieldCheckIcon,
  [DshPermissionPreset.CustomScope]: FolderIcon,
  [DshPermissionPreset.FullAccess]: ShieldExclamationIcon,
};

const PermissionModeSelector: React.FC<PermissionModeSelectorProps> = ({
  sessionId,
  workspaceDirectory,
  compact = false,
  disabled = false,
}) => {
  const [preset, setPreset] = useState<DshPermissionPreset>(DEFAULT_DSH_PERMISSION_PRESET);
  const [defaultPreset, setDefaultPreset] = useState<DshPermissionPreset>(DEFAULT_DSH_PERMISSION_PRESET);
  const [hasPendingScope, setHasPendingScope] = useState(false);
  const [customScopeSummary, setCustomScopeSummary] = useState<{
    folderCount: number;
    capabilities: DshCustomScopeCapabilities;
  } | null>(null);
  const [open, setOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [confirmFullAccessOpen, setConfirmFullAccessOpen] = useState(false);
  const [customScopeOpen, setCustomScopeOpen] = useState(false);
  const [savingCustomScope, setSavingCustomScope] = useState(false);
  const [customScopeError, setCustomScopeError] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState<{ left: number; bottom: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const normalizedSessionId = typeof sessionId === 'string' && sessionId.trim()
    ? sessionId.trim()
    : undefined;

  const refreshSelectorState = useCallback(async () => {
    const res = await dshHostService.getPermissionPreset(normalizedSessionId);
    const resolvedDefault = res.defaultPreset ?? res.preset;
    setDefaultPreset(resolvedDefault);

    if (!normalizedSessionId) {
      const [staged, globalRoots, globalCapabilities] = await Promise.all([
        dshHostService.getPendingSessionScope(),
        dshHostService.getCustomScopeRoots(),
        dshHostService.getCustomScopeCapabilities(),
      ]);
      const stagedPreset = staged?.preset;
      const effectiveRoots = withWorkspaceRoot(staged?.roots ?? globalRoots, workspaceDirectory);
      const effectiveCaps = staged?.capabilities ?? globalCapabilities.capabilities;
      setHasPendingScope(Boolean(stagedPreset));
      setPreset(stagedPreset ?? res.preset);
      setCustomScopeSummary({
        folderCount: effectiveRoots.length,
        capabilities: effectiveCaps,
      });
      return;
    }

    setHasPendingScope(false);
    setPreset(res.preset);
    const [sessionRoots, allCapabilities] = await Promise.all([
      dshHostService.getCustomScopeRoots(normalizedSessionId),
      dshHostService.getCustomScopeCapabilities(),
    ]);
    const effectiveRoots = withWorkspaceRoot(sessionRoots, workspaceDirectory);
    const effectiveCaps = allCapabilities.sessions[normalizedSessionId]
      ?? allCapabilities.capabilities
      ?? DEFAULT_DSH_CUSTOM_SCOPE_CAPABILITIES;
    setCustomScopeSummary({
      folderCount: effectiveRoots.length,
      capabilities: effectiveCaps,
    });
  }, [normalizedSessionId, workspaceDirectory]);

  useEffect(() => {
    setConfirmFullAccessOpen(false);
    let active = true;
    void refreshSelectorState().catch(() => {
      if (active) setHasPendingScope(false);
    });
    return () => {
      active = false;
    };
  }, [refreshSelectorState]);

  useEffect(() => {
    let active = true;
    const handlePresetChanged = (event: Event) => {
      const detail = (event as CustomEvent<DshPermissionPresetChangedDetail>).detail;
      if (!normalizedSessionId) {
        if (detail?.defaultPreset ?? (!detail?.sessionId ? detail?.preset : undefined)) {
          setDefaultPreset(detail?.defaultPreset ?? detail?.preset ?? DEFAULT_DSH_PERMISSION_PRESET);
        }
        if (active) {
          void refreshSelectorState();
        }
        return;
      }
      const reaction = shouldApplyPermissionPresetEvent(normalizedSessionId, detail);
      if (reaction.apply && reaction.nextPreset) {
        setPreset(reaction.nextPreset);
      } else if (reaction.refetch) {
        void dshHostService.getPermissionPreset(normalizedSessionId).then((res) => {
          if (active) setPreset(res.preset);
        });
      }
    };
    const handleCustomScopeChanged = () => {
      if (active) {
        void refreshSelectorState();
      }
    };
    window.addEventListener(DSH_PERMISSION_PRESET_CHANGED_EVENT, handlePresetChanged);
    window.addEventListener(DSH_CUSTOM_SCOPE_CHANGED_EVENT, handleCustomScopeChanged);
    return () => {
      active = false;
      window.removeEventListener(DSH_PERMISSION_PRESET_CHANGED_EVENT, handlePresetChanged);
      window.removeEventListener(DSH_CUSTOM_SCOPE_CHANGED_EVENT, handleCustomScopeChanged);
    };
  }, [normalizedSessionId, refreshSelectorState]);

  useEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const menuWidth = 288;
      const clampedLeft = Math.max(12, Math.min(rect.left, window.innerWidth - menuWidth - 12));
      setMenuPos({
        left: clampedLeft,
        bottom: window.innerHeight - rect.top + 8,
      });
    };
    updatePosition();

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target)
        || menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const currentOption = getPermissionPresetOption(preset);
  const CurrentIcon = PRESET_ICONS[currentOption.value];

  const applyPreset = async (nextPreset: DshPermissionPreset) => {
    if (updating) return;
    if (nextPreset === preset && !(!normalizedSessionId && hasPendingScope)) return;
    setUpdating(true);
    try {
      if (!normalizedSessionId) {
        // Switching away from a staged one-time scope clears it so it cannot
        // override the next new conversation silently.
        await dshHostService.setPendingSessionScope(null);
        setHasPendingScope(false);
      }
      // Scope changes to the active session when inside a conversation; only
      // update the global default preset when on the home / new-session composer.
      const res = await dshHostService.setPermissionPreset(nextPreset, normalizedSessionId);
      if (res.ok) {
        const applied = res.preset ?? nextPreset;
        setPreset(applied);
        if (!normalizedSessionId) {
          setDefaultPreset(res.defaultPreset ?? applied);
        }
      }
    } finally {
      setUpdating(false);
    }
  };

  const handleSelect = (nextPreset: DshPermissionPreset) => {
    setOpen(false);
    if (updating) return;
    if (nextPreset === DshPermissionPreset.CustomScope) {
      // Always open the folder editor; confirming saves the folders and enables the mode.
      setCustomScopeError(null);
      setCustomScopeOpen(true);
      return;
    }
    if (nextPreset === preset && !(!normalizedSessionId && hasPendingScope)) return;
    if (requiresPermissionPresetConfirmation(preset, nextPreset)) {
      setConfirmFullAccessOpen(true);
      return;
    }
    void applyPreset(nextPreset);
  };

  const handleConfirmFullAccess = async () => {
    await applyPreset(DshPermissionPreset.FullAccess);
    setConfirmFullAccessOpen(false);
  };

  const handleConfirmCustomScope = async ({ roots, capabilities, applyToDefault }: CustomScopeSaveValue) => {
    if (savingCustomScope) return;
    setSavingCustomScope(true);
    setCustomScopeError(null);
    try {
      if (normalizedSessionId) {
        // Inside a conversation the settings always belong to this session.
        const saved = await dshHostService.setCustomScopeRoots(roots, normalizedSessionId);
        if (!saved.ok) {
          setCustomScopeError(saved.error || i18nService.t('coworkCustomScopeSaveFailed'));
          return;
        }
        const savedCapabilities = await dshHostService.setCustomScopeCapabilities(capabilities, normalizedSessionId);
        if (!savedCapabilities.ok) {
          setCustomScopeError(savedCapabilities.error || i18nService.t('coworkCustomScopeSaveFailed'));
          return;
        }
        if (preset !== DshPermissionPreset.CustomScope) {
          const res = await dshHostService.setPermissionPreset(
            DshPermissionPreset.CustomScope,
            normalizedSessionId,
          );
          if (!res.ok) {
            setCustomScopeError(res.error || i18nService.t('coworkCustomScopeSaveFailed'));
            return;
          }
          setPreset(res.preset ?? DshPermissionPreset.CustomScope);
        }
        setCustomScopeOpen(false);
        return;
      }
      if (applyToDefault) {
        // Home composer with "apply to default" ticked: write the global default.
        const saved = await dshHostService.setCustomScopeRoots(roots);
        if (!saved.ok) {
          setCustomScopeError(saved.error || i18nService.t('coworkCustomScopeSaveFailed'));
          return;
        }
        const savedCapabilities = await dshHostService.setCustomScopeCapabilities(capabilities);
        if (!savedCapabilities.ok) {
          setCustomScopeError(savedCapabilities.error || i18nService.t('coworkCustomScopeSaveFailed'));
          return;
        }
        await dshHostService.setPendingSessionScope(null);
        setHasPendingScope(false);
        if (defaultPreset !== DshPermissionPreset.CustomScope) {
          const res = await dshHostService.setPermissionPreset(DshPermissionPreset.CustomScope);
          if (!res.ok) {
            setCustomScopeError(res.error || i18nService.t('coworkCustomScopeSaveFailed'));
            return;
          }
          const applied = res.preset ?? DshPermissionPreset.CustomScope;
          setDefaultPreset(res.defaultPreset ?? applied);
          setPreset(applied);
        } else {
          setPreset(DshPermissionPreset.CustomScope);
        }
      } else {
        // Home composer without "apply to default": stage for the next new
        // conversation only; the global default stays untouched.
        const staged = await dshHostService.setPendingSessionScope({
          preset: DshPermissionPreset.CustomScope,
          roots,
          capabilities,
        });
        if (!staged) {
          setCustomScopeError(i18nService.t('coworkCustomScopeSaveFailed'));
          return;
        }
        setHasPendingScope(true);
        setPreset(DshPermissionPreset.CustomScope);
      }
      setCustomScopeOpen(false);
    } finally {
      setSavingCustomScope(false);
    }
  };

  const customScopeMenuSummary = customScopeSummary
    ? formatCustomScopeSummary(
        customScopeSummary.folderCount,
        customScopeSummary.capabilities,
        (key) => i18nService.t(key),
      )
    : '';

  return (
    <div className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled || updating}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center gap-1 rounded-lg transition-colors ${
          compact
            ? 'h-8 w-8 justify-center hover:bg-surface-raised'
            : 'h-8 px-2 hover:bg-surface-raised'
        } text-[13px] ${currentOption.accentClass} hover:text-foreground disabled:opacity-50 ${
          open ? 'bg-surface-raised text-foreground' : ''
        }`}
        aria-label={`${i18nService.t('coworkPermissionModeLabel')}: ${i18nService.t(currentOption.labelKey)}`}
        aria-expanded={open}
        title={`${i18nService.t('coworkPermissionModeLabel')}: ${i18nService.t(currentOption.labelKey)}${
          preset === DshPermissionPreset.CustomScope && customScopeMenuSummary ? ` (${customScopeMenuSummary})` : ''
        }`}
      >
        <CurrentIcon className="h-4 w-4 shrink-0" />
        {!compact && (
          <>
            <span className="max-w-[96px] truncate text-xs">
              {i18nService.t(currentOption.shortLabelKey)}
            </span>
            <ChevronDownIcon className="h-3.5 w-3.5 shrink-0" />
          </>
        )}
      </button>

      {open && menuPos && createPortal(
        <div
          ref={menuRef}
          style={{ left: menuPos.left, bottom: menuPos.bottom }}
          className="fixed z-50 w-72 rounded-xl border border-border bg-surface p-1.5 shadow-lg"
          role="menu"
        >
          <div className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-secondary">
            {i18nService.t('coworkPermissionModeLabel')}
          </div>
          {PERMISSION_PRESET_OPTIONS.map((option) => {
            const OptionIcon = PRESET_ICONS[option.value];
            const selected = option.value === preset;
            const isCustomScope = option.value === DshPermissionPreset.CustomScope;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => handleSelect(option.value)}
                className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-foreground transition-colors ${
                  selected
                    ? 'bg-surface-raised'
                    : 'hover:bg-surface-raised'
                }`}
              >
                <OptionIcon className={`mt-0.5 h-4 w-4 shrink-0 ${option.accentClass}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="text-xs font-medium text-foreground">
                        {i18nService.t(option.labelKey)}
                      </span>
                      {isCustomScope && selected && !normalizedSessionId && hasPendingScope && (
                        <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                          {i18nService.t('coworkCustomScopeStagedBadge')}
                        </span>
                      )}
                    </div>
                    {selected && <CheckIcon className="h-3.5 w-3.5 shrink-0 text-primary" />}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-secondary">
                    {i18nService.t(option.descKey)}
                  </p>
                  {isCustomScope && selected && customScopeMenuSummary && (
                    <p className="mt-1 truncate text-[10.5px] font-medium text-primary/90">
                      {customScopeMenuSummary}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>,
        document.body,
      )}
      <FullAccessConfirmDialog
        isOpen={confirmFullAccessOpen}
        confirming={updating}
        onCancel={() => setConfirmFullAccessOpen(false)}
        onConfirm={() => { void handleConfirmFullAccess(); }}
      />
      <CustomScopeFoldersDialog
        isOpen={customScopeOpen}
        saving={savingCustomScope}
        error={customScopeError}
        workspaceDirectory={workspaceDirectory}
        sessionId={normalizedSessionId}
        onCancel={() => {
          setCustomScopeError(null);
          setCustomScopeOpen(false);
        }}
        onConfirm={(value) => { void handleConfirmCustomScope(value); }}
        onResetToDefault={() => { void refreshSelectorState(); }}
      />
    </div>
  );
};

export default PermissionModeSelector;
