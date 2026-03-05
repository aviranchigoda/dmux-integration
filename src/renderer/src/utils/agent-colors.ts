import type { AgentId } from '@/stores/dmux-store'

// =============================================================================
// agent-colors.ts — Identity colors for each AI agent
// Each agent gets a unique primary color, dim variant, and 3-letter label
// =============================================================================

export interface AgentColorEntry {
  primary: string
  dim: string
  label: string
  description: string
}

export const AGENT_COLORS: Record<AgentId, AgentColorEntry> = {
  claude:   { primary: 'var(--accent-cyan)',   dim: 'var(--accent-dim-blue)',  label: 'CLD', description: 'Anthropic Claude Code' },
  opencode: { primary: 'var(--accent-green)',  dim: 'var(--accent-dim-green)', label: 'OPC', description: 'OpenCode' },
  codex:    { primary: 'var(--accent-amber)',  dim: 'var(--accent-dim-amber)', label: 'CDX', description: 'OpenAI Codex' },
  cline:    { primary: 'var(--accent-blue)',   dim: 'var(--accent-dim-blue)',  label: 'CLN', description: 'Cline CLI' },
  gemini:   { primary: 'var(--accent-purple)', dim: 'rgba(188,140,255,0.12)', label: 'GEM', description: 'Google Gemini' },
  qwen:     { primary: 'var(--accent-green)',  dim: 'var(--accent-dim-green)', label: 'QWN', description: 'Alibaba Qwen Code' },
  amp:      { primary: 'var(--accent-red)',    dim: 'var(--accent-dim-red)',   label: 'AMP', description: 'Sourcegraph Amp' },
  pi:       { primary: 'var(--accent-amber)',  dim: 'var(--accent-dim-amber)', label: 'PI',  description: 'Pi Coding Agent' },
  cursor:   { primary: 'var(--accent-cyan)',   dim: 'var(--accent-dim-blue)',  label: 'CUR', description: 'Cursor Agent' },
  copilot:  { primary: 'var(--accent-blue)',   dim: 'var(--accent-dim-blue)',  label: 'COP', description: 'GitHub Copilot' },
  crush:    { primary: 'var(--accent-red)',    dim: 'var(--accent-dim-red)',   label: 'CRU', description: 'Charmbracelet Crush' },
}

/** All agent IDs in display order */
export const AGENT_IDS: AgentId[] = [
  'claude', 'codex', 'gemini', 'cline', 'qwen',
  'amp', 'pi', 'cursor', 'copilot', 'crush', 'opencode',
]

/** Get color entry for an agent, with fallback */
export function getAgentColor(agent: AgentId | null): AgentColorEntry {
  if (!agent) return { primary: 'var(--text-tertiary)', dim: 'transparent', label: '---', description: 'No agent' }
  return AGENT_COLORS[agent]
}
