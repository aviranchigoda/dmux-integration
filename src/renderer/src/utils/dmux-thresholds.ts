import type { AgentStatus, MergePhase } from '@/stores/dmux-store'

// =============================================================================
// dmux-thresholds.ts — Status color and animation mappings for dmux UI
// Follows thresholds.ts pattern: pure functions, CSS variable returns
// =============================================================================

// ─── Agent Status Colors ─────────────────────────────────────────────────────

export const AGENT_STATUS_COLORS: Record<AgentStatus, string> = {
  idle: 'var(--text-tertiary)',
  analyzing: 'var(--accent-cyan)',
  working: 'var(--accent-green)',
  waiting: 'var(--accent-amber)',
}

export const AGENT_STATUS_DIM_COLORS: Record<AgentStatus, string> = {
  idle: 'transparent',
  analyzing: 'var(--accent-dim-blue)',
  working: 'var(--accent-dim-green)',
  waiting: 'var(--accent-dim-amber)',
}

export const AGENT_STATUS_LABELS: Record<AgentStatus, string> = {
  idle: 'IDLE',
  analyzing: 'ANALYZING',
  working: 'WORKING',
  waiting: 'WAITING',
}

// ─── Agent Status Symbols ────────────────────────────────────────────────────

export const AGENT_STATUS_SYMBOLS: Record<AgentStatus, string> = {
  idle: '\u25CB',      // ○
  analyzing: '\u25D0', // ◐
  working: '\u25CF',   // ●
  waiting: '\u25C6',   // ◆
}

// ─── Agent Status Animations ─────────────────────────────────────────────────

export const AGENT_STATUS_ANIMATIONS: Record<AgentStatus, string | undefined> = {
  idle: 'breathing 3s ease-in-out infinite',
  analyzing: 'cursor-blink 530ms step-end infinite',
  working: 'heartbeat 2s steps(1, start) infinite',
  waiting: 'critical-flash 800ms step-end infinite',
}

// ─── Agent Card Border Animations ────────────────────────────────────────────

export const AGENT_CARD_BORDER_ANIMATIONS: Record<AgentStatus, string | undefined> = {
  idle: undefined,
  analyzing: 'agent-analyzing-sweep 1.5s linear infinite',
  working: 'agent-working-border 2s linear infinite',
  waiting: 'agent-waiting-pulse 1.5s step-end infinite',
}

// ─── Merge Phase Colors ──────────────────────────────────────────────────────

export const MERGE_PHASE_COLORS: Record<MergePhase, string> = {
  idle: 'var(--text-ghost)',
  validating: 'var(--accent-cyan)',
  checking: 'var(--accent-amber)',
  merging: 'var(--accent-green)',
  cleaning: 'var(--accent-blue)',
  done: 'var(--accent-green)',
  error: 'var(--accent-red)',
}

// ─── Test/Dev Status Colors ──────────────────────────────────────────────────

export const TEST_STATUS_COLORS: Record<string, string> = {
  none: 'var(--text-ghost)',
  running: 'var(--accent-amber)',
  pass: 'var(--accent-green)',
  fail: 'var(--accent-red)',
}

export const DEV_STATUS_COLORS: Record<string, string> = {
  none: 'var(--text-ghost)',
  starting: 'var(--accent-amber)',
  running: 'var(--accent-cyan)',
  error: 'var(--accent-red)',
}

// ─── Helper Functions ────────────────────────────────────────────────────────

/** Get border color for an agent card based on status */
export function getAgentBorderColor(status: AgentStatus): string {
  return AGENT_STATUS_COLORS[status]
}

/** Get background gradient for agent card */
export function getAgentCardBackground(status: AgentStatus, isHovered: boolean): string {
  if (status === 'working') return 'linear-gradient(90deg, var(--accent-dim-green) 0%, transparent 40%)'
  if (status === 'waiting') return 'var(--accent-dim-amber)'
  if (status === 'analyzing') return 'var(--accent-dim-blue)'
  if (isHovered) return 'var(--bg-hover)'
  return 'var(--bg-base)'
}
