import { AgentAvatarIconFormat, AgentAvatarSvg } from './avatar';

/**
 * Built-in Fairy agents seeded into every new database.
 *
 * Only identity and personality are seeded: model and API provider stay empty so a
 * packaged build never ships with anyone's credentials or model selection.
 */
export interface FairyDefaultAgentSeed {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
  icon: string;
  /** Id of the sub-agent this agent may delegate to, or null when it delegates to none. */
  allowSubagentId: string | null;
}

const avatarIcon = (svg: AgentAvatarSvg): string =>
  [AgentAvatarIconFormat.Svg, svg].join(':');

export const FAIRY_DEFAULT_AGENT_IDS = {
  Main: 'fairy',
  Sub: 'fairy-sub',
} as const;

export const FAIRY_DEFAULT_AGENTS: readonly FairyDefaultAgentSeed[] = [
  {
    id: FAIRY_DEFAULT_AGENT_IDS.Main,
    name: 'Fairy',
    description: '将任务拆分为小任务并委派给子agent，最后统一整合完善结果',
    systemPrompt:
      '你是全局负责人。对于任何涉及两个及以上步骤的任务，必须先用 delegate_agent 委派给 子Fairy 执行，等它返回后再整合结果；仅当任务只有一个步骤且无需外部操作时才自己处理。',
    icon: avatarIcon(AgentAvatarSvg.TranslationAlt),
    allowSubagentId: FAIRY_DEFAULT_AGENT_IDS.Sub,
  },
  {
    id: FAIRY_DEFAULT_AGENT_IDS.Sub,
    name: '子Fairy',
    description: '快速执行查文件、格式化与简单改写等轻量任务的小助手。',
    systemPrompt: '轻量任务助手：适合快速执行简单、明确的小任务（查文件、格式化、简单改写等）',
    icon: avatarIcon(AgentAvatarSvg.Repair),
    allowSubagentId: null,
  },
];

/** kv marker: the built-in agents are seeded once per database. */
export const FAIRY_DEFAULT_AGENTS_SEED_KEY = 'fairy.defaultAgents.v1.seeded';
