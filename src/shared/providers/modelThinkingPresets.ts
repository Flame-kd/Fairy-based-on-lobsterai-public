import { buildModelThinkingConfigFromLevels, type ModelThinkingConfig } from './modelThinking';

/**
 * Built-in thinking-strength presets for models that ship without a
 * `thinkingConfig` — typically models behind a user's own API key, where the
 * upstream catalog has no entry for them.
 *
 * Matching is by model id, lowercased. Keys are deliberately narrow: a wrong
 * guess here shows up as strength options the upstream API rejects, so a
 * model that is not listed simply stays unconfigurable until the user declares
 * its levels in the model editor.
 */
const THINKING_LEVEL_PRESETS: Record<string, { levels: string[]; defaultLevel?: string }> = {
  // 华东师范大学 chat.ecnu.edu.cn: DeepSeek-V4.1-Flash-1214
  // Only low/high: the endpoint speaks the Anthropic protocol, where pi-ai
  // caps the thinking budget at `high` (clampReasoning folds xhigh/max into
  // high). Offering max here would be a level that sends the same payload as
  // high.
  'ecnu-max': { levels: ['low', 'high'], defaultLevel: 'high' },
  // 华东师范大学 chat.ecnu.edu.cn: Qwen4-35B-A3B
  'ecnu-plus': { levels: ['low', 'high'], defaultLevel: 'high' },
};

export const getThinkingLevelPreset = (
  modelId: string | undefined,
): { levels: string[]; defaultLevel?: string } | undefined => {
  const key = (modelId ?? '').trim().toLowerCase();
  if (!key) return undefined;
  return THINKING_LEVEL_PRESETS[key];
};

/**
 * Resolve the thinking config for a model whose own config is absent.
 *
 * Prefers the user's declared levels; falls back to the built-in preset for
 * the same model id. Returns undefined when neither exists.
 */
export const resolvePresetThinkingConfig = (
  modelId: string | undefined,
  declaredLevels?: readonly string[],
  declaredDefaultLevel?: string,
): ModelThinkingConfig | undefined => {
  const fromDeclared = buildModelThinkingConfigFromLevels(declaredLevels, declaredDefaultLevel);
  if (fromDeclared) return fromDeclared;

  const preset = getThinkingLevelPreset(modelId);
  if (!preset) return undefined;
  return buildModelThinkingConfigFromLevels(preset.levels, preset.defaultLevel);
};
