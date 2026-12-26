// Cross-process constants for LobsterAI's primary DeepSeek Harness (DSH) host.

export const DSH_PROFILE_DIR_NAME = 'dsh-profile';
export const DSH_PROFILE_NAME = 'lobsterai';
export const DSH_ECOSYSTEM_PARTITION = 'persist:dsh-ecosystem';
export const DSH_HOST_BUNDLE_NAME = '@lobsterai/dsh-bundle';
export const DSH_CHANNELS_BUNDLE_NAME = '@lobsterai/dsh-channels';
export const DSH_BASE_BUNDLE_NAME = '@deepseek-ai/dsh-base';
export const DSH_WEB_APP_BUNDLE_NAME = '@deepseek-ai/dsh-web-app';
export const DSH_OPS_ROUTE_PATH = '/api/lobsterai/ops';
export const DSH_CHANNELS_READY_EVENT = 'channelsReady';
export const DSH_POPO_PAIRING_EVENT = 'popoPairing';
export const DSH_CHANNELS_ROUTE_PATH = '/api/lobsterai/channels';
export const DSH_SESSION_ID_PREFIX = 'dsh:';
export const DSH_QUESTION_REQUEST_ID_PREFIX = 'dsh-question:';
// Remote approval IDs must match the v1 wire identifier alphabet.
export const DSH_APPROVAL_REQUEST_ID_PREFIX = 'dsh-approval-';
export function isDshApprovalRequestId(id: string): boolean {
  return id.startsWith(DSH_APPROVAL_REQUEST_ID_PREFIX) || id.startsWith('dsh-approval:');
}
export const DSH_SKILL_INSTALL_TOOL = 'lobster_skill_install';
export const DshSkillInstallAction = { Inspect: 'inspect', Install: 'install' } as const;
export const DSH_AGENT_RULES_TOOL = 'lobster_agent_rules' as const;
export const DshAgentRulesAction = {
  Read: 'read',
  Save: 'save',
} as const;
export type DshAgentRulesAction = typeof DshAgentRulesAction[keyof typeof DshAgentRulesAction];
export const DshAgentRulesMode = {
  Replace: 'replace',
  Append: 'append',
} as const;
export type DshAgentRulesMode = typeof DshAgentRulesMode[keyof typeof DshAgentRulesMode];
export const AGENT_RULES_LIMITS = {
  MaxRulesChars: 32_000,
} as const;
export const DSH_HTML_RENDER_TOOL = 'lobsterai_render_html_to_image' as const;
export const HtmlRenderFormat = {
  Png: 'png',
  Jpeg: 'jpeg',
} as const;
export type HtmlRenderFormat = typeof HtmlRenderFormat[keyof typeof HtmlRenderFormat];
export const HTML_RENDER_LIMITS = {
  MaxItems: 20,
  MinDimension: 64,
  MaxDimension: 4096,
  DefaultWidth: 1242,
  DefaultHeight: 1656,
  DefaultQuality: 92,
  MaxWaitMs: 5000,
  DefaultTimeoutMs: 60_000,
} as const;
export const DSH_DELEGATE_AGENT_TOOL = 'delegate_agent';
export const DSH_DELEGATE_MAX_DEPTH = 2;
export const DSH_BRIDGE_SUBAGENT_BINDING_PATH = '/dsh-bridge/subagent-binding';
export const DSH_BRIDGE_WEB_SEARCH_PATH = '/dsh-bridge/web-search';

export const RetainedImPlatform = {
  Feishu: 'feishu',
  Weixin: 'weixin',
  DingTalk: 'dingtalk',
  WeCom: 'wecom',
  QQ: 'qq',
  Telegram: 'telegram',
  Discord: 'discord',
  Popo: 'popo',
} as const;
export type RetainedImPlatform = typeof RetainedImPlatform[keyof typeof RetainedImPlatform];

export const RETAINED_IM_PLATFORM_LIST: readonly RetainedImPlatform[] = [
  RetainedImPlatform.Feishu,
  RetainedImPlatform.Weixin,
  RetainedImPlatform.DingTalk,
  RetainedImPlatform.WeCom,
  RetainedImPlatform.QQ,
  RetainedImPlatform.Telegram,
  RetainedImPlatform.Discord,
  RetainedImPlatform.Popo,
];

export const RetiredImPlatform = {
  Nim: 'nim',
  NeteaseBee: 'netease-bee',
  Email: 'email',
} as const;
export type RetiredImPlatform = typeof RetiredImPlatform[keyof typeof RetiredImPlatform];

export const WORKSPACES_DIR_NAME = 'workspaces';
export const LEGACY_OPENCLAW_BACKUP_DIR_NAME = 'legacy-openclaw-backup';

export const DSH_REQUIRED_DISABLED_TELEMETRY_IDS = [
  'session-log-deepseek',
  'plugin-package-inventory-deepseek',
  'session-telemetry-otel',
  'deepseek-account',
  'llm-deepseek-account',
  'desktop-product-telemetry',
  'product-analytics',
] as const;

export const DshHostPhase = {
  Stopped: 'stopped',
  Starting: 'starting',
  Ready: 'ready',
  Failed: 'failed',
  Restarting: 'restarting',
} as const;
export type DshHostPhase = typeof DshHostPhase[keyof typeof DshHostPhase];

export const DshHostBundleEnvVar = {
  BridgeUrl: 'LOBSTERAI_DSH_BRIDGE_URL',
  BridgeSecret: 'LOBSTERAI_DSH_BRIDGE_SECRET',
  ProxyUrl: 'LOBSTERAI_DSH_PROXY_URL',
  WorkspacesDir: 'LOBSTERAI_WORKSPACES_DIR',
  SkillsDir: 'LOBSTERAI_SKILLS_DIR',
  InstanceId: 'LOBSTERAI_DSH_INSTANCE_ID',
  SearchPolicy: 'LOBSTERAI_DSH_SEARCH_POLICY',
} as const;
export type DshHostBundleEnvVar = typeof DshHostBundleEnvVar[keyof typeof DshHostBundleEnvVar];

export const DshMcpTransport = {
  Stdio: 'stdio',
  StreamableHttp: 'streamable-http',
  Sse: 'sse',
} as const;
export type DshMcpTransport = typeof DshMcpTransport[keyof typeof DshMcpTransport];

export const DshOpsAction = {
  Health: 'health',
  SyncProviders: 'syncProviders',
  SyncMcpServers: 'syncMcpServers',
  SyncSkillsPolicy: 'syncSkillsPolicy',
  SyncMemoryPolicy: 'syncMemoryPolicy',
  SyncAgents: 'syncAgents',
  SyncSubagentBindings: 'syncSubagentBindings',
  InspectDecisionReceipt: 'inspectDecisionReceipt',
  ApplyModelOperation: 'applyModelOperation',
  InspectModelOperation: 'inspectModelOperation',
  InspectRemoteTurn: 'inspectRemoteTurn',
  RepairInterruptedRemoteTurn: 'repairInterruptedRemoteTurn',
  CancelRemoteTurn: 'cancelRemoteTurn',
  CancelDesktopTurn: 'cancelDesktopTurn',
  CancelBoundDesktopTurn: 'cancelBoundDesktopTurn',
  InspectBoundDesktopTurn: 'inspectBoundDesktopTurn',
  InspectDesktopTurn: 'inspectDesktopTurn',
  BindSessionContext: 'bindSessionContext',
  DeleteSessionFiles: 'deleteSessionFiles',
  SyncHostTools: 'syncHostTools',
  SyncWebAccessPolicy: 'syncWebAccessPolicy',
  SetPermissionPreset: 'setPermissionPreset',
  SetCustomScopeRoots: 'setCustomScopeRoots',
  SetSessionCustomScopeRoots: 'setSessionCustomScopeRoots',
  ListPluginSkills: 'listPluginSkills',
} as const;
export type DshOpsAction = typeof DshOpsAction[keyof typeof DshOpsAction];

export const DshChannelsAction = {
  ListStatus: 'listStatus',
  SyncInstances: 'syncInstances',
  Send: 'send',
  ReplyFeedback: 'replyFeedback',
  WeixinQrStart: 'weixinQrStart',
  WeixinQrPoll: 'weixinQrPoll',
} as const;
export type DshChannelsAction = typeof DshChannelsAction[keyof typeof DshChannelsAction];

export const DshChannelState = {
  Stopped: 'stopped',
  Connecting: 'connecting',
  Connected: 'connected',
  Reconnecting: 'reconnecting',
  Error: 'error',
} as const;
export type DshChannelState = typeof DshChannelState[keyof typeof DshChannelState];

export const DshPermissionPreset = {
  ReadOnly: 'read-only',
  WorkspaceWrite: 'workspace-write',
  /** Workspace-write plus a user-managed list of extra writable folders. */
  CustomScope: 'custom-scope',
  FullAccess: 'danger-full-access',
} as const;
export type DshPermissionPreset = typeof DshPermissionPreset[keyof typeof DshPermissionPreset];

export const DEFAULT_DSH_PERMISSION_PRESET: DshPermissionPreset = DshPermissionPreset.WorkspaceWrite;
export const DSH_CUSTOM_SCOPE_ROOTS_KV_KEY = 'dsh.permissionPreset.customScopeRoots';
export const DSH_CUSTOM_SCOPE_CAPABILITIES_KV_KEY = 'dsh.permissionPreset.customScopeCapabilities';
/** Per-session overrides of the custom-scope capability switches. */
export const DSH_CUSTOM_SCOPE_SESSION_CAPABILITIES_KV_KEY = 'dsh.permissionPreset.customScopeSessionCapabilities';
/** Per-session overrides of the custom-scope folder list. */
export const DSH_CUSTOM_SCOPE_SESSION_ROOTS_KV_KEY = 'dsh.permissionPreset.customScopeSessionRoots';

/** How freely terminal (shell) calls run inside the custom permission scope. */
export const DshCustomScopeTerminalAccess = {
  /** Every shell call keeps the ordinary approval path. */
  Off: 'off',
  /** Ordinary commands run freely; destructive ones still ask. */
  Safe: 'safe',
  /** Every shell call runs without asking. */
  All: 'all',
} as const;
export type DshCustomScopeTerminalAccess =
  typeof DshCustomScopeTerminalAccess[keyof typeof DshCustomScopeTerminalAccess];

export interface DshCustomScopeCapabilities {
  terminal: DshCustomScopeTerminalAccess;
  /** `lobster_schedule` writes (create/update/toggle/delete) run without asking. */
  schedules: boolean;
  /** The `lobster_logs` tool runs without asking. */
  logs: boolean;
}

export const DEFAULT_DSH_CUSTOM_SCOPE_CAPABILITIES: DshCustomScopeCapabilities = {
  terminal: DshCustomScopeTerminalAccess.Off,
  schedules: false,
  logs: false,
};

export function normalizeDshCustomScopeCapabilities(value: unknown): DshCustomScopeCapabilities {
  const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const terminal = raw.terminal;
  return {
    terminal: terminal === DshCustomScopeTerminalAccess.Safe || terminal === DshCustomScopeTerminalAccess.All
      ? terminal
      : DshCustomScopeTerminalAccess.Off,
    schedules: raw.schedules === true,
    logs: raw.logs === true,
  };
}

/** Per-session capability overrides: `{ [coworkSessionId]: capabilities }`. */
export function normalizeDshCustomScopeSessionCapabilities(
  value: unknown,
): Record<string, DshCustomScopeCapabilities> {
  const raw = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const result: Record<string, DshCustomScopeCapabilities> = {};
  let count = 0;
  for (const [sessionId, capabilities] of Object.entries(raw)) {
    if (!sessionId.trim() || count >= 256) continue;
    result[sessionId] = normalizeDshCustomScopeCapabilities(capabilities);
    count += 1;
  }
  return result;
}

/** Per-session folder overrides: `{ [coworkSessionId]: roots }`. */
export function normalizeDshCustomScopeSessionRoots(
  value: unknown,
): Record<string, string[]> {
  const raw = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const result: Record<string, string[]> = {};
  let count = 0;
  for (const [sessionId, roots] of Object.entries(raw)) {
    if (!sessionId.trim() || count >= 256) continue;
    result[sessionId] = normalizeDshCustomScopeRoots(roots);
    count += 1;
  }
  return result;
}

/** The folder list a session runs with: its own override, else the global default. */
export function resolveDshCustomScopeRoots(
  globalRoots: readonly string[],
  sessionOverrides: Record<string, string[]> | undefined,
  coworkSessionId?: string,
): string[] {
  if (!coworkSessionId) return [...globalRoots];
  const override = sessionOverrides?.[coworkSessionId];
  return override ? [...override] : [...globalRoots];
}

/** The capabilities a session runs with: its own override, else the global default. */
export function resolveDshCustomScopeCapabilities(
  globalCapabilities: DshCustomScopeCapabilities,
  sessionOverrides: Record<string, DshCustomScopeCapabilities> | undefined,
  coworkSessionId?: string,
): DshCustomScopeCapabilities {
  if (!coworkSessionId) return globalCapabilities;
  return sessionOverrides?.[coworkSessionId] ?? globalCapabilities;
}
/** Upper bound on extra folders granted to the custom permission scope. */
export const DSH_CUSTOM_SCOPE_ROOTS_LIMIT = 32;

/** Normalize a persisted custom-scope folder list: absolute, deduplicated, bounded. */
export function normalizeDshCustomScopeRoots(value: unknown): string[] {
  const raw = Array.isArray(value) ? value : [];
  const seen = new Set<string>();
  const roots: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > 4096 || trimmed.includes('\0')) continue;
    if (!isAbsoluteDshRootPath(trimmed)) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    roots.push(trimmed);
    if (roots.length >= DSH_CUSTOM_SCOPE_ROOTS_LIMIT) break;
  }
  return roots;
}

function isAbsoluteDshRootPath(value: string): boolean {
  return /^[a-zA-Z]:[\\/]/.test(value) || value.startsWith('/');
}
export const DEFAULT_DSH_AGENT_PRESET_ID = 'lobsterai';
export const DSH_BUILTIN_DEVELOPER_AGENT_PRESET_IDS = [
  'standard',
  'ptc',
  'minimal',
  'cordis',
] as const;
export const DSH_PERMISSION_PRESET_KV_KEY = 'dsh.permissionPreset.default';
/** Scope settings the home composer staged for the next new session only. */
export const DSH_PENDING_SESSION_SCOPE_KV_KEY = 'dsh.permissionPreset.pendingNextSession';

/**
 * What the home (non-conversation) composer staged when the user kept
 * "apply to default" unticked: the next new session picks these up once and
 * then they are gone.
 */
export interface DshPendingSessionScope {
  preset?: DshPermissionPreset;
  roots?: string[];
  capabilities?: DshCustomScopeCapabilities;
}

export function normalizeDshPendingSessionScope(value: unknown): DshPendingSessionScope | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const preset = parseDshPermissionPreset(raw.preset) ?? undefined;
  const roots = raw.roots === undefined ? undefined : normalizeDshCustomScopeRoots(raw.roots);
  const capabilities = raw.capabilities === undefined
    ? undefined
    : normalizeDshCustomScopeCapabilities(raw.capabilities);
  if (preset === undefined && roots === undefined && capabilities === undefined) return null;
  return {
    ...(preset !== undefined ? { preset } : {}),
    ...(roots !== undefined ? { roots } : {}),
    ...(capabilities !== undefined ? { capabilities } : {}),
  };
}

export function parseDshPermissionPreset(value: unknown): DshPermissionPreset | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (
    trimmed === DshPermissionPreset.ReadOnly
    || trimmed === DshPermissionPreset.WorkspaceWrite
    || trimmed === DshPermissionPreset.CustomScope
    || trimmed === DshPermissionPreset.FullAccess
  ) {
    return trimmed;
  }
  return null;
}

export function mapLegacyExecutionModeToPermissionPreset(
  executionMode: unknown,
): DshPermissionPreset | null {
  if (typeof executionMode !== 'string') return null;
  const normalized = executionMode.trim().toLowerCase();
  if (normalized === 'auto') return DshPermissionPreset.FullAccess;
  if (normalized === 'local' || normalized === 'sandbox') {
    return DshPermissionPreset.WorkspaceWrite;
  }
  return null;
}

export const DshApprovalPermissionAction = {
  AllowSession: 'allow-session',
  SetPermissionPreset: 'set-permission-preset',
} as const;
export type DshApprovalPermissionAction =
  typeof DshApprovalPermissionAction[keyof typeof DshApprovalPermissionAction];

export const DshSearchPolicy = {
  DeepSeekNativeOnly: 'deepseek_native_only',
  LobsterWebSearchOnly: 'lobster_web_search_only',
  AllowAll: 'allow_all',
} as const;
export type DshSearchPolicy = typeof DshSearchPolicy[keyof typeof DshSearchPolicy];

export const DshProgressiveCapability = {
  ComputerUse: 'computer-use',
  Browser: 'browser',
  Word: 'word',
  Excel: 'excel',
  Ppt: 'ppt',
  HtmlRender: 'html-render',
  SkinManage: 'skin-manage',
} as const;
export type DshProgressiveCapability =
  typeof DshProgressiveCapability[keyof typeof DshProgressiveCapability];

export const DshPluginSurface = {
  Native: 'native',
  Hybrid: 'hybrid',
  WebOnly: 'web-only',
} as const;
export type DshPluginSurface = typeof DshPluginSurface[keyof typeof DshPluginSurface];

export const DshPluginPanelKind = {
  Main: 'main',
  SettingsSection: 'settings-section',
} as const;
export type DshPluginPanelKind = typeof DshPluginPanelKind[keyof typeof DshPluginPanelKind];

export const DshPluginApplicationStatus = {
  Applied: 'applied',
  RestartRequired: 'restart-required',
  Overridden: 'overridden',
  Failed: 'failed',
  Cancelled: 'cancelled',
} as const;
export type DshPluginApplicationStatus =
  typeof DshPluginApplicationStatus[keyof typeof DshPluginApplicationStatus];

export const DshPluginInstallSource = {
  Registry: 'registry',
  Git: 'git',
  Local: 'local',
} as const;
export type DshPluginInstallSource =
  typeof DshPluginInstallSource[keyof typeof DshPluginInstallSource];

export const DshPluginInstallPhase = {
  Installing: 'installing',
  Cancelling: 'cancelling',
  Applying: 'applying',
} as const;
export type DshPluginInstallPhase =
  typeof DshPluginInstallPhase[keyof typeof DshPluginInstallPhase];

export const DshPluginUpdateKind = {
  Registry: 'registry',
  Git: 'git',
} as const;
export type DshPluginUpdateKind =
  typeof DshPluginUpdateKind[keyof typeof DshPluginUpdateKind];

export const DshPluginAvailability = {
  Installation: 'installation',
  Profile: 'profile',
  Missing: 'missing',
} as const;
export type DshPluginAvailability =
  typeof DshPluginAvailability[keyof typeof DshPluginAvailability];

export const DshPluginUpdateStep = {
  Checking: 'checking',
  Removing: 'removing',
  Installing: 'installing',
  Restoring: 'restoring',
} as const;
export type DshPluginUpdateStep =
  typeof DshPluginUpdateStep[keyof typeof DshPluginUpdateStep];

export const DshPluginUpdateOutcomeKind = {
  Applied: 'applied',
  RestartRequired: 'restart-required',
  CheckRefused: 'check-refused',
  RemoveFailed: 'remove-failed',
  InstallFailedKept: 'install-failed-kept',
  InstallFailedRestored: 'install-failed-restored',
  InstallFailedBroken: 'install-failed-broken',
  TransportLost: 'transport-lost',
} as const;
export type DshPluginUpdateOutcomeKind =
  typeof DshPluginUpdateOutcomeKind[keyof typeof DshPluginUpdateOutcomeKind];

export const DshHostIpc = {
  GetStatus: 'dshHost:getStatus',
  GetSessionRecovery: 'dshHost:getSessionRecovery',
  ConnectionChanged: 'dshHost:connectionChanged',
  Restart: 'dshHost:restart',
  GetWebUrl: 'dshHost:getWebUrl',
  OpenEcosystemView: 'dshHost:openEcosystemView',
  CloseEcosystemView: 'dshHost:closeEcosystemView',
  ListPlugins: 'dshHost:listPlugins',
  ListPluginModels: 'dshHost:listPluginModels',
  ListAgentPresets: 'dshHost:listAgentPresets',
  ListPluginSkills: 'dshHost:listPluginSkills',
  InspectPlugin: 'dshHost:inspectPlugin',
  InstallPlugin: 'dshHost:installPlugin',
  CancelPluginInstall: 'dshHost:cancelPluginInstall',
  PluginInstallState: 'dshHost:pluginInstallState',
  PluginInstallLog: 'dshHost:pluginInstallLog',
  RemovePlugin: 'dshHost:removePlugin',
  SetPluginEnabled: 'dshHost:setPluginEnabled',
  CheckPluginVersions: 'dshHost:checkPluginVersions',
  UpdatePlugin: 'dshHost:updatePlugin',
  PluginUpdateState: 'dshHost:pluginUpdateState',
  PluginsChanged: 'dshHost:pluginsChanged',
  GetPluginRegistries: 'dshHost:getPluginRegistries',
  PickLocalPluginDir: 'dshHost:pickLocalPluginDir',
  OpenProfileDir: 'dshHost:openProfileDir',
  CopyCliShimCommand: 'dshHost:copyCliShimCommand',
  GetPermissionPreset: 'dshHost:getPermissionPreset',
  SetPermissionPreset: 'dshHost:setPermissionPreset',
  GetCustomScopeRoots: 'dshHost:getCustomScopeRoots',
  SetCustomScopeRoots: 'dshHost:setCustomScopeRoots',
  ClearCustomScopeSessionRoots: 'dshHost:clearCustomScopeSessionRoots',
  GetCustomScopeCapabilities: 'dshHost:getCustomScopeCapabilities',
  SetCustomScopeCapabilities: 'dshHost:setCustomScopeCapabilities',
  ClearCustomScopeSessionCapabilities: 'dshHost:clearCustomScopeSessionCapabilities',
  GetPendingSessionScope: 'dshHost:getPendingSessionScope',
  SetPendingSessionScope: 'dshHost:setPendingSessionScope',
} as const;
export type DshHostIpc = typeof DshHostIpc[keyof typeof DshHostIpc];

export const DshRecoveryPhase = { Pending: 'pending', Checking: 'checking', Waiting: 'waiting' } as const;
export type DshRecoveryPhase = typeof DshRecoveryPhase[keyof typeof DshRecoveryPhase];

export const DshDeliveryOutcome = {
  Cancelled: 'cancelled', Unsent: 'unsent', Interrupted: 'interrupted', Unconfirmed: 'unconfirmed',
} as const;
export type DshDeliveryOutcome = typeof DshDeliveryOutcome[keyof typeof DshDeliveryOutcome];

export interface DshSessionRecovery {
  since: number;
  messageId: string;
  phase: DshRecoveryPhase;
}
