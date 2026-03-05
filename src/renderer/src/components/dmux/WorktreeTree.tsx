import React from 'react'
import type { DmuxPane } from '@/stores/dmux-store'
import { useDmuxStore } from '@/stores/dmux-store'
import { AgentStatusIndicator } from './AgentStatusIndicator'
import { AGENT_STATUS_LABELS } from '@/utils/dmux-thresholds'
import { getAgentColor } from '@/utils/agent-colors'

// =============================================================================
// WorktreeTree — Alternate tree view grouped by pane type
// Collapsible sections: WORKTREE PANES and SHELL PANES
// Follows TmuxSessionPanel's server/session tree pattern
// =============================================================================

interface WorktreeTreeProps {
  panes: DmuxPane[]
  selectedPaneId: string | null
}

const WorktreeTree: React.FC<WorktreeTreeProps> = ({ panes, selectedPaneId }) => {
  const [worktreeCollapsed, setWorktreeCollapsed] = React.useState(false)
  const [shellCollapsed, setShellCollapsed] = React.useState(false)
  const selectPane = useDmuxStore((s) => s.selectPane)

  const worktreePanes = React.useMemo(
    () => panes.filter((p) => p.type === 'worktree'),
    [panes]
  )

  const shellPanes = React.useMemo(
    () => panes.filter((p) => p.type === 'shell'),
    [panes]
  )

  // Uptime formatter
  const fmtUptime = (createdAt: number) => {
    const elapsed = Math.floor((Date.now() - createdAt) / 1000)
    const h = Math.floor(elapsed / 3600)
    const m = Math.floor((elapsed % 3600) / 60)
    const s = elapsed % 60
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  const renderPaneRow = (pane: DmuxPane, index: number) => {
    const isSelected = pane.id === selectedPaneId
    const agentColor = pane.agent ? getAgentColor(pane.agent) : null

    return (
      <div
        key={pane.id}
        style={{
          ...treeRowStyle,
          backgroundColor: isSelected ? 'var(--bg-active)' : 'transparent',
          borderLeft: isSelected ? '2px solid var(--accent-blue)' : '2px solid transparent',
          animation: `section-row-fadein 80ms linear ${index * 80}ms both`,
        }}
        onClick={() => selectPane(pane.id)}
      >
        <span style={{ width: '24px' }} /> {/* indent */}
        <span style={treeSlug}>{pane.slug}</span>
        <span style={treeAgent}>{agentColor ? agentColor.label.toLowerCase() : '(none)'}</span>
        <span style={{ flex: 1 }} />
        <AgentStatusIndicator status={pane.agentStatus} showLabel size="sm" />
        <span style={treeUptime}>{fmtUptime(pane.createdAt)}</span>
      </div>
    )
  }

  return (
    <div style={treeContainerStyle}>
      {/* Worktree section */}
      {worktreePanes.length > 0 && (
        <>
          <div
            style={sectionHeaderStyle}
            onClick={() => setWorktreeCollapsed(!worktreeCollapsed)}
          >
            <span style={arrowStyle}>{worktreeCollapsed ? '\u25B6' : '\u25BC'}</span>
            <span style={sectionLabel}>WORKTREE PANES</span>
            <span style={sectionCount}>[{worktreePanes.length}]</span>
          </div>
          {!worktreeCollapsed && worktreePanes.map((pane, idx) => renderPaneRow(pane, idx))}
        </>
      )}

      {/* Shell section */}
      {shellPanes.length > 0 && (
        <>
          <div
            style={sectionHeaderStyle}
            onClick={() => setShellCollapsed(!shellCollapsed)}
          >
            <span style={arrowStyle}>{shellCollapsed ? '\u25B6' : '\u25BC'}</span>
            <span style={sectionLabel}>SHELL PANES</span>
            <span style={sectionCount}>[{shellPanes.length}]</span>
          </div>
          {!shellCollapsed && shellPanes.map((pane, idx) => renderPaneRow(pane, idx))}
        </>
      )}

      {/* Empty */}
      {worktreePanes.length === 0 && shellPanes.length === 0 && (
        <div style={emptyStyle}>
          <span style={{ color: 'var(--text-ghost)', textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: 'var(--text-xs)' }}>
            NO PANES
          </span>
        </div>
      )}
    </div>
  )
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const treeContainerStyle: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
}

const sectionHeaderStyle: React.CSSProperties = {
  height: '24px',
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  padding: '0 8px',
  backgroundColor: 'var(--bg-surface)',
  borderBottom: '1px solid var(--border-subtle)',
  cursor: 'pointer',
  userSelect: 'none',
}

const arrowStyle: React.CSSProperties = {
  fontSize: '8px',
  color: 'var(--text-tertiary)',
  width: '12px',
  textAlign: 'center',
}

const sectionLabel: React.CSSProperties = {
  fontSize: 'var(--text-xs)',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  color: 'var(--text-secondary)',
}

const sectionCount: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  color: 'var(--text-ghost)',
  fontVariantNumeric: 'tabular-nums',
}

const treeRowStyle: React.CSSProperties = {
  height: '24px',
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  padding: '0 8px',
  cursor: 'pointer',
  transition: 'background-color 50ms linear',
}

const treeSlug: React.CSSProperties = {
  fontSize: 'var(--text-xs)',
  fontFamily: 'var(--font-mono)',
  color: 'var(--text-primary)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  maxWidth: '180px',
}

const treeAgent: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  color: 'var(--text-tertiary)',
  width: '60px',
}

const treeUptime: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  fontVariantNumeric: 'tabular-nums',
  color: 'var(--text-ghost)',
  width: '56px',
  textAlign: 'right',
}

const emptyStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: '100%',
  minHeight: '80px',
}

export { WorktreeTree }
export type { WorktreeTreeProps }
