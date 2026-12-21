import { CheckIcon } from '@heroicons/react/24/outline';
import {
  getModelThinkingLevels,
  type ModelThinkingConfig,
  ModelThinkingLevel,
} from '@shared/providers/modelThinking';
import React from 'react';

import { getModelThinkingLevelLabel } from '../modelSelector/ModelThinkingMenu';
import { i18nService } from '../../services/i18n';

/**
 * Right-click menu on the Fairy eye: pick the thinking strength for the model
 * in use without opening the model selector.
 *
 * The list of levels comes from the current model's thinkingConfig, so each
 * model offers exactly the strengths it accepts. The toggle at the top maps to
 * `off` — a model whose levels do not include `off` (most custom providers
 * "off" is the no-thinking mode) simply has no toggle.
 */
interface FairyThinkingMenuProps {
  /** Model display name, shown as the menu header. */
  modelName: string;
  config: ModelThinkingConfig;
  selectedLevel?: ModelThinkingLevel;
  onSelect: (level: ModelThinkingLevel) => void;
  onClose: () => void;
  /** Position the menu at the pointer, in viewport coordinates. */
  anchor?: { x: number; y: number } | null;
}

const FairyThinkingMenu: React.FC<FairyThinkingMenuProps> = ({
  modelName,
  config,
  selectedLevel,
  onSelect,
  onClose,
  anchor,
}) => {
  const menuRef = React.useRef<HTMLDivElement>(null);
  const levels = getModelThinkingLevels(config);
  const supportsOff = levels.includes(ModelThinkingLevel.Off);
  const enabledLevels = levels.filter(level => level !== ModelThinkingLevel.Off);
  const effectiveLevel = selectedLevel ?? config.defaultLevel;
  const thinkingEnabled = effectiveLevel !== ModelThinkingLevel.Off;
  const enabledFallback = config.defaultLevel !== ModelThinkingLevel.Off
    ? config.defaultLevel
    : enabledLevels[0];

  // Close on outside pointer / Escape, same as the selector menus.
  React.useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  // Keep the menu inside the viewport when opened near an edge.
  const style = React.useMemo<React.CSSProperties>(() => {
    const width = 200;
    const estimatedHeight = 60 + (supportsOff ? 40 : 0) + enabledLevels.length * 32 + 36;
    if (!anchor) return { position: 'fixed', top: 0, left: 0 };
    const x = Math.min(anchor.x, window.innerWidth - width - 8);
    const y = Math.min(anchor.y, window.innerHeight - estimatedHeight - 8);
    return { position: 'fixed', left: Math.max(8, x), top: Math.max(8, y) };
  }, [anchor, enabledLevels.length, supportsOff]);

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={i18nService.t('modelThinkingStrength')}
      style={style}
      className="z-[9999] w-[200px] overflow-hidden rounded-xl border border-border bg-surface shadow-popover"
    >
      <div className="truncate border-b border-border/60 px-3 py-2 text-[11px] font-medium text-secondary">
        {modelName}
      </div>

      {supportsOff && (
        <button
          type="button"
          role="switch"
          aria-checked={thinkingEnabled}
          onClick={() => {
            if (thinkingEnabled) {
              onSelect(ModelThinkingLevel.Off);
            } else if (enabledFallback) {
              onSelect(enabledFallback);
            }
          }}
          className="flex w-full items-center justify-between gap-3 border-b border-border/60 px-3 py-2.5 text-left text-[13px] font-medium leading-5 text-foreground"
        >
          <span>{i18nService.t('modelThinkingMode')}</span>
          <span
            aria-hidden="true"
            className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
              thinkingEnabled ? 'bg-emerald-500' : 'bg-border'
            }`}
          >
            <span
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                thinkingEnabled ? 'translate-x-[18px]' : 'translate-x-0.5'
              }`}
            />
          </span>
        </button>
      )}

      <div className="px-3 pb-0.5 pt-2 text-[11px] font-medium leading-4 text-secondary">
        {i18nService.t('modelThinkingStrength')}
      </div>
      <div className="p-1.5 pt-0.5">
        {enabledLevels.map((level) => {
          const selected = effectiveLevel === level;
          return (
            <button
              key={level}
              type="button"
              role="menuitemradio"
              aria-checked={selected}
              onClick={() => onSelect(level)}
              className={`flex h-8 w-full items-center justify-between gap-3 rounded-lg px-2.5 text-left text-[13px] leading-5 text-foreground transition-colors hover:bg-surface-raised ${
                selected ? 'bg-surface-raised/45 font-semibold' : ''
              }`}
            >
              <span className="min-w-0 truncate">{getModelThinkingLevelLabel(level)}</span>
              {selected && <CheckIcon className="h-4 w-4 shrink-0 text-emerald-500" strokeWidth={2.5} />}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default FairyThinkingMenu;
