import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AgentId } from '@shared/agent';
import { type AgentModelSelectionMode, AgentSource, type SubagentCollaborationMode } from '@shared/agent/constants';
import type { ModelThinkingLevel } from '@shared/providers/modelThinking';

import { resetAccountSessionData } from '../accountSessionBoundary';

interface AgentSummary {
  id: string;
  name: string;
  description: string;
  systemPrompt?: string;
  identity?: string;
  icon: string;
  iconCustomized?: boolean;
  model: string;
  modelSelectionMode?: AgentModelSelectionMode;
  thinkingLevel: ModelThinkingLevel | '';
  workingDirectory: string;
  enabled: boolean;
  pinned: boolean;
  pinOrder?: number | null;
  sortOrder?: number | null;
  isDefault: boolean;
  source: 'custom' | 'preset';
  presetId?: string;
  presetRevision?: number;
  dismissedPresetRevision?: number;
  skillIds: string[];
  subagentCollaborationMode?: SubagentCollaborationMode;
  subagentAllowAgentIds: string[];
}

interface AgentState {
  agents: AgentSummary[];
  expertRevisions: Record<string, number>;
  currentAgentId: string;
  /** True once the first agent list load has chosen the startup agent. */
  startupAgentResolved: boolean;
  loading: boolean;
  sidebarRevealAgentId: string | null;
}

const initialState: AgentState = {
  agents: [],
  expertRevisions: {},
  currentAgentId: AgentId.Main,
  startupAgentResolved: false,
  loading: false,
  sidebarRevealAgentId: null,
};

/**
 * Agent selected when the app opens with no prior selection.
 *
 * The main agent id is a fixed constant, so the startup selection always fell back to it.
 * Resolving by name keeps this working when the agent is recreated and gets a new id.
 * The sidebar hides AgentId.Main, so falling back to it would open on an agent that is not
 * visible anywhere; when no named agent matches, pick the first agent the sidebar shows.
 * AgentId.Main stays the last resort for an empty or fully disabled list.
 */
const PREFERRED_STARTUP_AGENT_NAME = 'Fairy';
const resolveStartupAgentId = (agents: AgentSummary[]): string => {
  const named = agents.find(agent => agent.enabled
    && agent.name.trim().toLowerCase() === PREFERRED_STARTUP_AGENT_NAME.toLowerCase());
  if (named) return named.id;
  return agents.find(agent => agent.enabled && agent.id !== AgentId.Main)?.id ?? AgentId.Main;
};

const agentSlice = createSlice({
  name: 'agent',
  initialState,
  reducers: {
    setExpertRevisions(state, action: PayloadAction<Record<string, number>>) {
      state.expertRevisions = action.payload;
    },

    setAgents(state, action: PayloadAction<AgentSummary[]>) {
      state.agents = action.payload;
      // Only the first successful load picks the startup agent. Comparing currentAgentId
      // against the bootstrap value cannot express this: deliberately selecting the main
      // agent also makes them equal, and the next list refresh would drag the user back.
      if (!state.startupAgentResolved && state.agents.length > 0) {
        state.startupAgentResolved = true;
        state.currentAgentId = resolveStartupAgentId(state.agents);
      } else if (!state.agents.some(agent => agent.id === state.currentAgentId)) {
        state.currentAgentId = resolveStartupAgentId(state.agents);
      }
    },

    setCurrentAgentId(state, action: PayloadAction<string>) {
      if (action.payload === AgentId.Main || state.agents.some(agent => agent.id === action.payload)) {
        state.currentAgentId = action.payload;
      }
    },

    setSidebarRevealAgentId(state, action: PayloadAction<string | null>) {
      state.sidebarRevealAgentId = action.payload;
    },

    setLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload;
    },

    addAgent(state, action: PayloadAction<AgentSummary>) {
      const index = state.agents.findIndex(agent => agent.id === action.payload.id);
      if (index === -1) {
        state.agents.push(action.payload);
      } else {
        state.agents[index] = action.payload;
      }
    },

    updateAgent(state, action: PayloadAction<{ id: string; updates: Partial<AgentSummary> }>) {
      const index = state.agents.findIndex((a) => a.id === action.payload.id);
      if (index !== -1) {
        state.agents[index] = { ...state.agents[index], ...action.payload.updates };
      }
    },

    removeAgent(state, action: PayloadAction<string>) {
      state.agents = state.agents.filter((a) => a.id !== action.payload);
      if (state.sidebarRevealAgentId === action.payload) {
        state.sidebarRevealAgentId = null;
      }
      if (state.currentAgentId === action.payload) {
        state.currentAgentId = AgentId.Main;
      }
    },
  },
  extraReducers: builder => {
    builder.addCase(resetAccountSessionData, (state, { payload }) => {
      // Preserve only a guest preset's navigation target until the scoped agent list revalidates it.
      const guestPreset = payload?.firstLogin && state.agents.find(agent =>
        agent.id === state.currentAgentId && agent.source === AgentSource.Preset && agent.presetId);
      return { ...initialState, currentAgentId: guestPreset ? guestPreset.id : AgentId.Main };
    });
  },
});

export const {
  setAgents,
  setExpertRevisions,
  setCurrentAgentId,
  setSidebarRevealAgentId,
  setLoading,
  addAgent,
  updateAgent,
  removeAgent,
} = agentSlice.actions;

export default agentSlice.reducer;
