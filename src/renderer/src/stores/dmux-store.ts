import { create } from 'zustand'

// =============================================================================
// dmux-store.ts — Zustand store for AI agent management (dmux integration)
// Follows ssh-store.ts patterns: typed state + actions, IPC integration
// =============================================================================

// ─── Agent Types ─────────────────────────────────────────────────────────────

export type AgentId =
  | 'claude'
  | 'opencode'
  | 'codex'
  | 'cline'
  | 'gemini'
  | 'qwen'
  | 'amp'
  | 'pi'
  | 'cursor'
  | 'copilot'
  | 'crush'

export type AgentStatus = 'idle' | 'analyzing' | 'waiting' | 'working'
export type PaneType = 'worktree' | 'shell'
export type TestStatus = 'none' | 'running' | 'pass' | 'fail'
export type DevStatus = 'none' | 'starting' | 'running' | 'error'

// ─── Merge Types ─────────────────────────────────────────────────────────────

export type MergePhase =
  | 'idle'
  | 'validating'
  | 'checking'
  | 'merging'
  | 'cleaning'
  | 'done'
  | 'error'

export type MergeIssue =
  | 'nothing-to-merge'
  | 'main-dirty'
  | 'worktree-uncommitted'
  | 'merge-conflict'

// ─── Hook Types ──────────────────────────────────────────────────────────────

export type HookName =
  | 'before_pane_create'
  | 'pane_created'
  | 'worktree_created'
  | 'pre_merge'
  | 'post_merge'
  | 'before_pane_close'
  | 'pane_closed'
  | 'agent_started'
  | 'agent_stopped'
  | 'autopilot_toggled'
  | 'settings_changed'

// ─── Data Models ─────────────────────────────────────────────────────────────

export interface DmuxPane {
  id: string
  slug: string
  branchName: string
  prompt: string
  paneId: string
  projectRoot: string
  projectName: string
  type: PaneType
  worktreePath: string | null
  agent: AgentId | null
  agentStatus: AgentStatus
  optionsQuestion: string | null
  options: string[]
  potentialHarm: string | null
  agentSummary: string | null
  autopilot: boolean
  testStatus: TestStatus
  devStatus: DevStatus
  devUrl: string | null
  createdAt: number
}

export interface DmuxSettings {
  permissionMode: 'ask' | 'auto-accept' | 'auto-reject'
  enableAutopilotByDefault: boolean
  defaultAgent: AgentId | ''
  enabledAgents: AgentId[]
  useTmuxHooks: boolean
  baseBranch: string
  branchPrefix: string
  minPaneWidth: number
  maxPaneWidth: number
}

export interface DmuxProject {
  name: string
  root: string
  panes: DmuxPane[]
  settings: DmuxSettings
  lastUpdated: number
}

export interface MergeState {
  paneId: string | null
  phase: MergePhase
  issues: MergeIssue[]
  progress: number // 0-100
  detail: string
  error: string | null
}

export interface HookExecution {
  hook: HookName
  timestamp: number
  exitCode: number
  stdout: string
  stderr: string
  durationMs: number
}

export interface HookDefinition {
  name: HookName
  path: string | null
  enabled: boolean
}

// ─── Store Interface ─────────────────────────────────────────────────────────

export interface DmuxStore {
  // ─── State ──────────────────────────────────────────────────
  projects: DmuxProject[]
  activeProjectName: string | null
  selectedPaneId: string | null
  mergeState: MergeState
  hookHistory: HookExecution[]
  hookDefinitions: HookDefinition[]
  pollInterval: number
  initialized: boolean
  showCreateModal: boolean

  // ─── Computed helpers ───────────────────────────────────────
  activeProject: () => DmuxProject | null
  activePanes: () => DmuxPane[]
  paneById: (id: string) => DmuxPane | undefined
  agentCounts: () => { total: number; working: number; waiting: number; idle: number; analyzing: number; autopilot: number }

  // ─── Lifecycle ──────────────────────────────────────────────
  initialize: () => Promise<void>
  selectProject: (name: string) => void
  selectPane: (id: string | null) => void

  // ─── Pane CRUD ──────────────────────────────────────────────
  createPane: (opts: { agent: AgentId; prompt: string; type: PaneType; projectName?: string }) => Promise<void>
  closePane: (id: string) => Promise<void>
  duplicatePane: (id: string) => Promise<void>
  renamePane: (id: string, newSlug: string) => Promise<void>

  // ─── Agent operations ───────────────────────────────────────
  attachAgent: (paneId: string, agent: AgentId) => Promise<void>
  toggleAutopilot: (paneId: string) => void
  resumeAgent: (paneId: string, option?: string) => Promise<void>

  // ─── Merge ──────────────────────────────────────────────────
  startMerge: (paneId: string) => Promise<void>
  cancelMerge: () => void

  // ─── Settings ───────────────────────────────────────────────
  updateSettings: (partial: Partial<DmuxSettings>) => void

  // ─── UI ────────────────────────────────────────────────────
  setShowCreateModal: (show: boolean) => void

  // ─── Polling ────────────────────────────────────────────────
  refreshPaneStatuses: () => Promise<void>
  setPollInterval: (ms: number) => void

  // ─── Internal: state update from IPC ────────────────────────
  _updatePaneStatus: (paneId: string, status: AgentStatus, summary?: string) => void
  _updatePaneOptions: (paneId: string, question: string, options: string[], harm: string | null) => void
  _addHookExecution: (exec: HookExecution) => void
  _setMergeProgress: (phase: MergePhase, progress: number, detail: string) => void
  _setMergeIssues: (issues: MergeIssue[]) => void
  _setMergeError: (error: string) => void
}

// ─── Default Settings ────────────────────────────────────────────────────────

const DEFAULT_SETTINGS: DmuxSettings = {
  permissionMode: 'ask',
  enableAutopilotByDefault: false,
  defaultAgent: '',
  enabledAgents: ['claude', 'codex', 'gemini', 'cursor', 'copilot', 'opencode'],
  useTmuxHooks: true,
  baseBranch: 'main',
  branchPrefix: 'feat/',
  minPaneWidth: 80,
  maxPaneWidth: 200,
}

const DEFAULT_MERGE_STATE: MergeState = {
  paneId: null,
  phase: 'idle',
  issues: [],
  progress: 0,
  detail: '',
  error: null,
}

const ALL_HOOKS: HookName[] = [
  'before_pane_create', 'pane_created', 'worktree_created',
  'pre_merge', 'post_merge', 'before_pane_close', 'pane_closed',
  'agent_started', 'agent_stopped', 'autopilot_toggled', 'settings_changed',
]

// ─── Store ───────────────────────────────────────────────────────────────────

export const useDmuxStore = create<DmuxStore>((set, get) => ({
  projects: [],
  activeProjectName: null,
  selectedPaneId: null,
  mergeState: { ...DEFAULT_MERGE_STATE },
  hookHistory: [],
  hookDefinitions: ALL_HOOKS.map((h) => ({ name: h, path: null, enabled: false })),
  pollInterval: 3000,
  initialized: false,
  showCreateModal: false,

  // ─── Computed helpers ───────────────────────────────────────

  activeProject: () => {
    const { projects, activeProjectName } = get()
    if (!activeProjectName) return projects[0] ?? null
    return projects.find((p) => p.name === activeProjectName) ?? null
  },

  activePanes: () => {
    const project = get().activeProject()
    return project?.panes ?? []
  },

  paneById: (id: string) => {
    return get().activePanes().find((p) => p.id === id)
  },

  agentCounts: () => {
    const panes = get().activePanes()
    return {
      total: panes.length,
      working: panes.filter((p) => p.agentStatus === 'working').length,
      waiting: panes.filter((p) => p.agentStatus === 'waiting').length,
      idle: panes.filter((p) => p.agentStatus === 'idle').length,
      analyzing: panes.filter((p) => p.agentStatus === 'analyzing').length,
      autopilot: panes.filter((p) => p.autopilot).length,
    }
  },

  // ─── Lifecycle ──────────────────────────────────────────────

  initialize: async () => {
    // TODO: IPC call to dmux backend to fetch projects/panes
    // For now, set initialized flag. When dmux IPC is wired up:
    // const data = await window.api.dmux.initialize()
    // set({ projects: data.projects, activeProjectName: data.activeProject, initialized: true })
    set({ initialized: true })
  },

  selectProject: (name: string) => {
    set({ activeProjectName: name, selectedPaneId: null })
  },

  selectPane: (id: string | null) => {
    set({ selectedPaneId: id })
  },

  // ─── Pane CRUD ──────────────────────────────────────────────

  createPane: async ({ agent, prompt, type, projectName }) => {
    const project = projectName
      ? get().projects.find((p) => p.name === projectName)
      : get().activeProject()
    if (!project) return

    // TODO: IPC call to create pane via dmux backend
    // const result = await window.api.dmux.createPane({ agent, prompt, type, projectRoot: project.root })
    const newPane: DmuxPane = {
      id: `pane-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      slug: prompt.toLowerCase().replace(/\s+/g, '-').slice(0, 30),
      branchName: `${project.settings.branchPrefix}${prompt.toLowerCase().replace(/\s+/g, '-').slice(0, 30)}`,
      prompt,
      paneId: '',
      projectRoot: project.root,
      projectName: project.name,
      type,
      worktreePath: type === 'worktree' ? `${project.root}/.git/worktrees/${prompt.toLowerCase().replace(/\s+/g, '-').slice(0, 30)}` : null,
      agent,
      agentStatus: 'idle',
      optionsQuestion: null,
      options: [],
      potentialHarm: null,
      agentSummary: null,
      autopilot: project.settings.enableAutopilotByDefault,
      testStatus: 'none',
      devStatus: 'none',
      devUrl: null,
      createdAt: Date.now(),
    }

    set((state) => ({
      projects: state.projects.map((p) =>
        p.name === project.name
          ? { ...p, panes: [...p.panes, newPane], lastUpdated: Date.now() }
          : p
      ),
    }))
  },

  closePane: async (id: string) => {
    // TODO: IPC call to close pane, cleanup worktree
    // await window.api.dmux.closePane(id)
    set((state) => ({
      projects: state.projects.map((p) => ({
        ...p,
        panes: p.panes.filter((pane) => pane.id !== id),
        lastUpdated: Date.now(),
      })),
      selectedPaneId: state.selectedPaneId === id ? null : state.selectedPaneId,
    }))
  },

  duplicatePane: async (id: string) => {
    const pane = get().paneById(id)
    if (!pane) return
    await get().createPane({ agent: pane.agent!, prompt: pane.prompt, type: pane.type })
  },

  renamePane: async (id: string, newSlug: string) => {
    // TODO: IPC call to rename branch/worktree
    set((state) => ({
      projects: state.projects.map((p) => ({
        ...p,
        panes: p.panes.map((pane) =>
          pane.id === id ? { ...pane, slug: newSlug } : pane
        ),
        lastUpdated: Date.now(),
      })),
    }))
  },

  // ─── Agent operations ───────────────────────────────────────

  attachAgent: async (paneId: string, agent: AgentId) => {
    // TODO: IPC call to attach agent
    set((state) => ({
      projects: state.projects.map((p) => ({
        ...p,
        panes: p.panes.map((pane) =>
          pane.id === paneId ? { ...pane, agent, agentStatus: 'idle' as const } : pane
        ),
      })),
    }))
  },

  toggleAutopilot: (paneId: string) => {
    set((state) => ({
      projects: state.projects.map((p) => ({
        ...p,
        panes: p.panes.map((pane) =>
          pane.id === paneId ? { ...pane, autopilot: !pane.autopilot } : pane
        ),
      })),
    }))
  },

  resumeAgent: async (paneId: string, option?: string) => {
    // TODO: IPC call to send option to agent
    // await window.api.dmux.sendOption(paneId, option)
    set((state) => ({
      projects: state.projects.map((p) => ({
        ...p,
        panes: p.panes.map((pane) =>
          pane.id === paneId
            ? { ...pane, agentStatus: 'working' as const, optionsQuestion: null, options: [], potentialHarm: null }
            : pane
        ),
      })),
    }))
  },

  // ─── Merge ──────────────────────────────────────────────────

  startMerge: async (paneId: string) => {
    set({
      mergeState: {
        paneId,
        phase: 'validating',
        issues: [],
        progress: 10,
        detail: 'Checking branch state...',
        error: null,
      },
    })
    // TODO: IPC call to dmux merge system
    // await window.api.dmux.merge(paneId)
  },

  cancelMerge: () => {
    set({ mergeState: { ...DEFAULT_MERGE_STATE } })
  },

  // ─── UI ────────────────────────────────────────────────────

  setShowCreateModal: (show: boolean) => {
    set({ showCreateModal: show })
  },

  // ─── Settings ───────────────────────────────────────────────

  updateSettings: (partial: Partial<DmuxSettings>) => {
    set((state) => {
      const project = state.activeProjectName
        ? state.projects.find((p) => p.name === state.activeProjectName)
        : state.projects[0]
      if (!project) return state
      return {
        projects: state.projects.map((p) =>
          p.name === project.name
            ? { ...p, settings: { ...p.settings, ...partial }, lastUpdated: Date.now() }
            : p
        ),
      }
    })
  },

  // ─── Polling ────────────────────────────────────────────────

  refreshPaneStatuses: async () => {
    // TODO: IPC call to poll all pane statuses
    // const statuses = await window.api.dmux.allStatuses()
    // Apply status updates to store
  },

  setPollInterval: (ms: number) => {
    set({ pollInterval: ms })
  },

  // ─── Internal state updates (called from IPC listeners) ────

  _updatePaneStatus: (paneId: string, status: AgentStatus, summary?: string) => {
    set((state) => ({
      projects: state.projects.map((p) => ({
        ...p,
        panes: p.panes.map((pane) =>
          pane.id === paneId
            ? { ...pane, agentStatus: status, agentSummary: summary ?? pane.agentSummary }
            : pane
        ),
      })),
    }))
  },

  _updatePaneOptions: (paneId: string, question: string, options: string[], harm: string | null) => {
    set((state) => ({
      projects: state.projects.map((p) => ({
        ...p,
        panes: p.panes.map((pane) =>
          pane.id === paneId
            ? { ...pane, agentStatus: 'waiting' as const, optionsQuestion: question, options, potentialHarm: harm }
            : pane
        ),
      })),
    }))
  },

  _addHookExecution: (exec: HookExecution) => {
    set((state) => ({
      hookHistory: [exec, ...state.hookHistory].slice(0, 50),
    }))
  },

  _setMergeProgress: (phase: MergePhase, progress: number, detail: string) => {
    set((state) => ({
      mergeState: { ...state.mergeState, phase, progress, detail },
    }))
  },

  _setMergeIssues: (issues: MergeIssue[]) => {
    set((state) => ({
      mergeState: { ...state.mergeState, issues },
    }))
  },

  _setMergeError: (error: string) => {
    set((state) => ({
      mergeState: { ...state.mergeState, phase: 'error' as const, error },
    }))
  },
}))
