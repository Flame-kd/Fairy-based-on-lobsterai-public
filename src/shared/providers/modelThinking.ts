export const ModelThinkingLevel = {
  Off: 'off',
  Minimal: 'minimal',
  Low: 'low',
  Medium: 'medium',
  High: 'high',
  XHigh: 'xhigh',
  Max: 'max',
} as const;

export type ModelThinkingLevel =
  typeof ModelThinkingLevel[keyof typeof ModelThinkingLevel];

export const OpenClawThinkingLevel = {
  Off: 'off',
  Minimal: 'minimal',
  Low: 'low',
  Medium: 'medium',
  High: 'high',
  XHigh: 'xhigh',
} as const;

export type OpenClawThinkingLevel =
  typeof OpenClawThinkingLevel[keyof typeof OpenClawThinkingLevel];

export interface ModelThinkingOption {
  level: ModelThinkingLevel;
  openclawLevel: OpenClawThinkingLevel;
}

export interface ModelThinkingConfig {
  options: ModelThinkingOption[];
  defaultLevel: ModelThinkingLevel;
}

const MODEL_THINKING_LEVEL_VALUES = new Set<string>(
  Object.values(ModelThinkingLevel),
);
const OPENCLAW_THINKING_LEVEL_VALUES = new Set<string>(
  Object.values(OpenClawThinkingLevel),
);

export const parseModelThinkingLevel = (
  value: unknown,
): ModelThinkingLevel | undefined => (
  typeof value === 'string' && MODEL_THINKING_LEVEL_VALUES.has(value)
    ? value as ModelThinkingLevel
    : undefined
);

export const parseOpenClawThinkingLevel = (
  value: unknown,
): OpenClawThinkingLevel | undefined => (
  typeof value === 'string' && OPENCLAW_THINKING_LEVEL_VALUES.has(value)
    ? value as OpenClawThinkingLevel
    : undefined
);

export const parseModelThinkingConfig = (
  value: unknown,
): ModelThinkingConfig | undefined => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }

  const candidate = value as Record<string, unknown>;
  if (!Array.isArray(candidate.options) || candidate.options.length === 0) {
    return undefined;
  }

  const options: ModelThinkingOption[] = [];
  const seenLevels = new Set<ModelThinkingLevel>();
  const seenOpenClawLevels = new Set<OpenClawThinkingLevel>();
  for (const rawOption of candidate.options) {
    if (!rawOption || typeof rawOption !== 'object' || Array.isArray(rawOption)) {
      return undefined;
    }
    const option = rawOption as Record<string, unknown>;
    const level = parseModelThinkingLevel(option.level);
    const openclawLevel = parseOpenClawThinkingLevel(option.openclawLevel);
    if (
      !level
      || !openclawLevel
      || seenLevels.has(level)
      || seenOpenClawLevels.has(openclawLevel)
      || (level === ModelThinkingLevel.Off) !== (openclawLevel === OpenClawThinkingLevel.Off)
    ) {
      return undefined;
    }
    seenLevels.add(level);
    seenOpenClawLevels.add(openclawLevel);
    options.push({ level, openclawLevel });
  }
  if (options.length === 1 && options[0]?.level === ModelThinkingLevel.Off) {
    return undefined;
  }

  const defaultLevel = parseModelThinkingLevel(candidate.defaultLevel);
  if (!defaultLevel || !seenLevels.has(defaultLevel)) {
    return undefined;
  }

  return { options, defaultLevel };
};

export const getModelThinkingLevels = (
  config: ModelThinkingConfig,
): ModelThinkingLevel[] => config.options.map(option => option.level);

/**
 * Build a thinking config from a user-declared list of levels.
 *
 * Custom providers (bring your own API key) don't ship a thinkingConfig, so the
 * user declares the strength levels their model accepts. The runtime level is
 * the same name except `max`, which the upstream `reasoning_effort` contract
 * spells `xhigh`.
 *
 * Returns undefined when nothing usable is declared, so callers can fall back
 * to "this model can't be tuned".
 */
export const buildModelThinkingConfigFromLevels = (
  levels: readonly string[] | undefined,
  defaultLevel?: string,
): ModelThinkingConfig | undefined => {
  if (!Array.isArray(levels) || levels.length === 0) return undefined;

  const options: ModelThinkingOption[] = [];
  const seenLevels = new Set<ModelThinkingLevel>();
  const seenOpenClawLevels = new Set<OpenClawThinkingLevel>();

  for (const raw of levels) {
    const level = parseModelThinkingLevel(raw);
    if (!level || seenLevels.has(level)) continue;
    const openclawLevel = level === ModelThinkingLevel.Max
      ? OpenClawThinkingLevel.XHigh
      : parseOpenClawThinkingLevel(level);
    if (!openclawLevel || seenOpenClawLevels.has(openclawLevel)) continue;
    if ((level === ModelThinkingLevel.Off) !== (openclawLevel === OpenClawThinkingLevel.Off)) continue;
    seenLevels.add(level);
    seenOpenClawLevels.add(openclawLevel);
    options.push({ level, openclawLevel });
  }

  if (options.length === 0) return undefined;
  // A config that only offers "off" is not a configurable strength — it is off.
  if (options.length === 1 && options[0]?.level === ModelThinkingLevel.Off) return undefined;

  const parsedDefault = parseModelThinkingLevel(defaultLevel);
  const resolvedDefault = parsedDefault && seenLevels.has(parsedDefault)
    ? parsedDefault
    : options.find(option => option.level !== ModelThinkingLevel.Off)?.level ?? options[0]!.level;

  return { options, defaultLevel: resolvedDefault };
};

export const resolveOpenClawThinkingLevel = (
  config: ModelThinkingConfig,
  level: ModelThinkingLevel,
): OpenClawThinkingLevel | undefined => (
  config.options.find(option => option.level === level)?.openclawLevel
);

export const resolveProductThinkingLevel = (
  config: ModelThinkingConfig,
  openclawLevel: OpenClawThinkingLevel,
): ModelThinkingLevel | undefined => (
  config.options.find(option => option.openclawLevel === openclawLevel)?.level
);
