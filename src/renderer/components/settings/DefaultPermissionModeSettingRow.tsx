import { FolderIcon } from '@heroicons/react/24/outline';
import React, { useCallback, useEffect, useState } from 'react';

import {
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
import CustomScopeFoldersDialog, { type CustomScopeSaveValue } from '../cowork/CustomScopeFoldersDialog';
import FullAccessConfirmDialog from '../cowork/FullAccessConfirmDialog';
import {
  formatCustomScopeSummary,
  getPermissionPresetOption,
  PERMISSION_PRESET_OPTIONS,
  requiresPermissionPresetConfirmation,
} from '../cowork/permissionPresetOptions';
import ThemedSelect from '../ui/ThemedSelect';
import {
  SETTINGS_DESCRIPTION_TEXT,
  SETTINGS_ITEM_TITLE_TEXT,
} from './settingsTypography';

const DefaultPermissionModeSettingRow: React.FC = () => {
  const [preset, setPreset] = useState<DshPermissionPreset>(DEFAULT_DSH_PERMISSION_PRESET);
  const [customScopeSummary, setCustomScopeSummary] = useState<{
    folderCount: number;
    capabilities: DshCustomScopeCapabilities;
  } | null>(null);
  const [updating, setUpdating] = useState(false);
  const [confirmFullAccessOpen, setConfirmFullAccessOpen] = useState(false);
  const [customScopeOpen, setCustomScopeOpen] = useState(false);
  const [savingCustomScope, setSavingCustomScope] = useState(false);
  const [customScopeError, setCustomScopeError] = useState<string | null>(null);

  const loadCustomScopeSummary = useCallback(async () => {
    const [roots, capabilitiesRes] = await Promise.all([
      dshHostService.getCustomScopeRoots(),
      dshHostService.getCustomScopeCapabilities(),
    ]);
    setCustomScopeSummary({
      folderCount: roots.length,
      capabilities: capabilitiesRes.capabilities,
    });
  }, []);

  useEffect(() => {
    let active = true;
    void dshHostService.getPermissionPreset().then((res) => {
      if (active) setPreset(res.defaultPreset ?? res.preset);
    });
    void loadCustomScopeSummary().catch(() => undefined);
    return () => {
      active = false;
    };
  }, [loadCustomScopeSummary]);

  useEffect(() => {
    const handlePresetChanged = (event: Event) => {
      const detail = (event as CustomEvent<DshPermissionPresetChangedDetail>).detail;
      const reaction = shouldApplyPermissionPresetEvent(undefined, detail);
      if (reaction.apply && reaction.nextPreset) {
        setPreset(reaction.nextPreset);
      }
    };
    const handleCustomScopeChanged = () => {
      void loadCustomScopeSummary();
    };
    window.addEventListener(DSH_PERMISSION_PRESET_CHANGED_EVENT, handlePresetChanged);
    window.addEventListener(DSH_CUSTOM_SCOPE_CHANGED_EVENT, handleCustomScopeChanged);
    return () => {
      window.removeEventListener(DSH_PERMISSION_PRESET_CHANGED_EVENT, handlePresetChanged);
      window.removeEventListener(DSH_CUSTOM_SCOPE_CHANGED_EVENT, handleCustomScopeChanged);
    };
  }, [loadCustomScopeSummary]);

  const currentOption = getPermissionPresetOption(preset);

  const applyPreset = async (nextPreset: DshPermissionPreset) => {
    if (nextPreset === preset || updating) return;
    setUpdating(true);
    try {
      const res = await dshHostService.setPermissionPreset(nextPreset);
      if (res.ok) {
        const applied = res.defaultPreset ?? res.preset ?? nextPreset;
        setPreset(applied);
      }
    } finally {
      setUpdating(false);
    }
  };

  const handleChange = (value: string) => {
    const nextPreset = value as DshPermissionPreset;
    if (updating) return;
    if (nextPreset === DshPermissionPreset.CustomScope) {
      setCustomScopeError(null);
      setCustomScopeOpen(true);
      return;
    }
    if (nextPreset === preset) return;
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

  const handleConfirmCustomScope = async ({ roots, capabilities }: CustomScopeSaveValue) => {
    if (savingCustomScope) return;
    setSavingCustomScope(true);
    setCustomScopeError(null);
    try {
      const saved = await dshHostService.setCustomScopeRoots(roots);
      if (!saved.ok) {
        setCustomScopeError(saved.error || i18nService.t('coworkCustomScopeSaveFailed'));
        return;
      }
      // The settings row edits the global default; sessions without their own
      // override fall back to these switches.
      const savedCapabilities = await dshHostService.setCustomScopeCapabilities(capabilities);
      if (!savedCapabilities.ok) {
        setCustomScopeError(savedCapabilities.error || i18nService.t('coworkCustomScopeSaveFailed'));
        return;
      }
      if (preset !== DshPermissionPreset.CustomScope) {
        const res = await dshHostService.setPermissionPreset(DshPermissionPreset.CustomScope);
        if (!res.ok) {
          setCustomScopeError(res.error || i18nService.t('coworkCustomScopeSaveFailed'));
          return;
        }
        setPreset(res.defaultPreset ?? res.preset ?? DshPermissionPreset.CustomScope);
      }
      setCustomScopeOpen(false);
    } finally {
      setSavingCustomScope(false);
    }
  };

  const summaryText = customScopeSummary
    ? formatCustomScopeSummary(
        customScopeSummary.folderCount,
        customScopeSummary.capabilities,
        (key) => i18nService.t(key),
      )
    : '';

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h4 className={`min-w-0 flex-1 ${SETTINGS_ITEM_TITLE_TEXT} font-medium text-foreground`}>
          {i18nService.t('coworkDefaultPermissionModeTitle')}
        </h4>
        <div className="w-[180px] shrink-0">
          <ThemedSelect
            id="default-permission-mode"
            value={preset}
            onChange={handleChange}
            options={PERMISSION_PRESET_OPTIONS.map((option) => ({
              value: option.value,
              label: i18nService.t(option.labelKey),
            }))}
          />
        </div>
      </div>
      <p className={`mt-1 ${SETTINGS_DESCRIPTION_TEXT} text-secondary`}>
        {i18nService.t('coworkDefaultPermissionModeDescription')}
      </p>
      <p className={`mt-0.5 ${SETTINGS_DESCRIPTION_TEXT} text-secondary/80`}>
        {i18nService.t(currentOption.descKey)}
      </p>
      {preset === DshPermissionPreset.CustomScope && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-surface-raised/60 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2 text-xs text-secondary">
            <FolderIcon className="h-3.5 w-3.5 shrink-0 text-secondary" aria-hidden={true} />
            <span className="truncate">{summaryText || i18nService.t('coworkCustomScopeEmpty')}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setCustomScopeError(null);
              setCustomScopeOpen(true);
            }}
            className="shrink-0 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-surface-raised"
          >
            {i18nService.t('coworkCustomScopeConfigureAction')}
          </button>
        </div>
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
        defaultScopeOnly
        onCancel={() => {
          setCustomScopeError(null);
          setCustomScopeOpen(false);
        }}
        onConfirm={(value) => { void handleConfirmCustomScope(value); }}
      />
    </div>
  );
};

export default DefaultPermissionModeSettingRow;
