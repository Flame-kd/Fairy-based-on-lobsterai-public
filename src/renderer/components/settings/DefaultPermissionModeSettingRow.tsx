import React, { useEffect, useState } from 'react';

import {
  DEFAULT_DSH_PERMISSION_PRESET,
  DshPermissionPreset,
} from '../../../shared/dshEngine/hostConstants';
import {
  DSH_PERMISSION_PRESET_CHANGED_EVENT,
  dshHostService,
  type DshPermissionPresetChangedDetail,
  shouldApplyPermissionPresetEvent,
} from '../../services/dshHost';
import { i18nService } from '../../services/i18n';
import CustomScopeFoldersDialog, { type CustomScopeSaveValue } from '../cowork/CustomScopeFoldersDialog';
import FullAccessConfirmDialog from '../cowork/FullAccessConfirmDialog';
import {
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
  const [updating, setUpdating] = useState(false);
  const [confirmFullAccessOpen, setConfirmFullAccessOpen] = useState(false);
  const [customScopeOpen, setCustomScopeOpen] = useState(false);
  const [savingCustomScope, setSavingCustomScope] = useState(false);

  useEffect(() => {
    let active = true;
    void dshHostService.getPermissionPreset().then((res) => {
      if (active) setPreset(res.defaultPreset ?? res.preset);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handlePresetChanged = (event: Event) => {
      const detail = (event as CustomEvent<DshPermissionPresetChangedDetail>).detail;
      const reaction = shouldApplyPermissionPresetEvent(undefined, detail);
      if (reaction.apply && reaction.nextPreset) {
        setPreset(reaction.nextPreset);
      }
    };
    window.addEventListener(DSH_PERMISSION_PRESET_CHANGED_EVENT, handlePresetChanged);
    return () => {
      window.removeEventListener(DSH_PERMISSION_PRESET_CHANGED_EVENT, handlePresetChanged);
    };
  }, []);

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
    try {
      const saved = await dshHostService.setCustomScopeRoots(roots);
      if (!saved.ok) {
        console.warn('[DefaultPermissionModeSettingRow] failed to save custom scope folders:', saved.error ?? 'unknown error');
        return;
      }
      // The settings row edits the global default; sessions without their own
      // override fall back to these switches.
      const savedCapabilities = await dshHostService.setCustomScopeCapabilities(capabilities);
      if (!savedCapabilities.ok) {
        console.warn('[DefaultPermissionModeSettingRow] failed to save custom scope capabilities:', savedCapabilities.error ?? 'unknown error');
        return;
      }
      if (preset !== DshPermissionPreset.CustomScope) {
        const res = await dshHostService.setPermissionPreset(DshPermissionPreset.CustomScope);
        if (!res.ok) return;
        setPreset(res.defaultPreset ?? res.preset ?? DshPermissionPreset.CustomScope);
      }
      setCustomScopeOpen(false);
    } finally {
      setSavingCustomScope(false);
    }
  };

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
      <FullAccessConfirmDialog
        isOpen={confirmFullAccessOpen}
        confirming={updating}
        onCancel={() => setConfirmFullAccessOpen(false)}
        onConfirm={() => { void handleConfirmFullAccess(); }}
      />
      <CustomScopeFoldersDialog
        isOpen={customScopeOpen}
        saving={savingCustomScope}
        defaultScopeOnly
        onCancel={() => setCustomScopeOpen(false)}
        onConfirm={(value) => { void handleConfirmCustomScope(value); }}
      />
    </div>
  );
};

export default DefaultPermissionModeSettingRow;
