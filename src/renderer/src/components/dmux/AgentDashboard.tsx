import React from 'react'
import { useDmuxStore } from '@/stores/dmux-store'
import type { DmuxPane, AgentStatus } from '@/stores/dmux-store'
import { AgentCard } from './AgentCard'
import { WorktreeTree } from './WorktreeTree'
import { MergeWorkflowModal } from './MergeWorkflowModal'
import { MergeProgressStrip } from './MergeProgressStrip'
import { AGENT_STATUS_COLORS } from '@/utils/dmux-thresholds'

// =============================================================================
// AgentDashboard — AGENTS tab content
// Summary strip + responsive card grid + view toggle (LIST/TREE) + filter/sort
// =============================================================================

type ViewMode = 'list' | 'tree'
type FilterMode = 'all' | 'working' | 'waiting' | 'idle' | 'analyzing' | 'shell'
type SortMode = 'status' | 'agent' | 'created' | 'name'

// ─── Status sort priority ───────────────────────────────────────────────────

const STATUS_SORT_ORDER: Record<AgentStatus, number> = {
  waiting: 0,
  working: 1,
  analyzing: 2,
  idle: 3,
}

// ─── Component ──────────────────────────────────────────────────────────────

const AgentDashboard: React.FC = () => {
  const panes = useDmuxStore((s) => s.activePanes())
  const counts = useDmuxStore((s) => s.agentCounts())
  const selectedPaneId = useDmuxStore((s) => s.selectedPaneId)
  const refreshPaneStatuses = useDmuxStore((s) => s.refreshPaneStatuses)
  const mergePhase = useDmuxStore((s) => s.mergeState.phase)

  const [viewMode, setViewMode] = React.useState<ViewMode>('list')
  const [filter, setFilter] = React.useState<FilterMode>('all')
  const [sort, setSort] = React.useState<SortMode>('status')
  const [showMergeModal, setShowMergeModal] = React.useState(false)

  // Auto-open merge modal when merge starts
  React.useEffect(() => {
    if (mergePhase !== 'idle') {
      setShowMergeModal(true)
    }
  }, [mergePhase])

  // ─── Filter logic ─────────────────────────────────────────────────

  const filteredPanes = React.useMemo(() => {
    let result = panes
    if (filter === 'working') result = result.filter((p) => p.agentStatus === 'working')
    else if (filter === 'waiting') result = result.filter((p) => p.agentStatus === 'waiting')
    else if (filter === 'idle') result = result.filter((p) => p.agentStatus === 'idle')
    else if (filter === 'analyzing') result = result.filter((p) => p.agentStatus === 'analyzing')
    else if (filter === 'shell') result = result.filter((p) => p.type === 'shell')
    return result
  }, [panes, filter])

  // ─── Sort logic ───────────────────────────────────────────────────

  const sortedPanes = React.useMemo(() => {
    const sorted = [...filteredPanes]
    if (sort === 'status') {
      sorted.sort((a, b) => STATUS_SORT_ORDER[a.agentStatus] - STATUS_SORT_ORDER[b.agentStatus])
    } else if (sort === 'agent') {
      sorted.sort((a, b) => (a.agent || '').localeCompare(b.agent || ''))
    } else if (sort === 'created') {
      sorted.sort((a, b) => b.createdAt - a.createdAt)
    } else if (sort === 'name') {
      sorted.sort((a, b) => a.slug.localeCompare(b.slug))
    }
    return sorted
  }, [filteredPanes, sort])

  // ─── Container ref for responsive grid ────────────────────────────

  const containerRef = React.useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = React.useState(800)

  React.useEffect(() => {
    if (!containerRef.current) return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width)
      }
    })
    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [])

  const gridColumns = containerWidth > 900 ? 3 : containerWidth > 600 ? 2 : 1

  return (
    <div style={outerStyle} ref={containerRef}>
      {/* ─── Summary Strip ──────────────────────────────── */}
      <div style={summaryStripStyle}>
        <span style={{ ...countStyle, color: 'var(--text-primary)' }}>
          {counts.total} PANES
        </span>
        <span style={{ ...countStyle, color: AGENT_STATUS_COLORS.working }}>
          {counts.working} WORKING {'\u25CF'}
        </span>
        <span style={{ ...countStyle, color: AGENT_STATUS_COLORS.waiting }}>
          {counts.waiting} WAITING {'\u25C6'}
        </span>
        <span style={{ ...countStyle, color: AGENT_STATUS_COLORS.analyzing }}>
          {counts.analyzing} ANALYZING {'\u25D0'}
        </span>
        <span style={{ ...countStyle, color: 'var(--text-tertiary)' }}>
          {counts.idle} IDLE {'\u25CB'}
        </span>
        {counts.autopilot > 0 && (
          <span style={{ ...countStyle, color: 'var(--accent-cyan)' }}>
            AP:{counts.autopilot}
          </span>
        )}
        <span style={{ flex: 1 }} />
        <button
          style={refreshBtnStyle}
          onClick={() => refreshPaneStatuses()}
          title="Refresh agent statuses"
        >
          {'\u21BB'}
        </button>
      </div>

      {/* ─── Controls Bar ───────────────────────────────── */}
      <div style={controlsBarStyle}>
        {/* View toggle */}
        <span style={controlLabelStyle}>VIEW:</span>
        <button
          style={viewMode === 'list' ? controlBtnActive : controlBtn}
          onClick={() => setViewMode('list')}
        >
          LIST
        </button>
        <button
          style={viewMode === 'tree' ? controlBtnActive : controlBtn}
          onClick={() => setViewMode('tree')}
        >
          TREE
        </button>

        <span style={{ flex: 1 }} />

        {/* Filter */}
        <span style={controlLabelStyle}>FILTER:</span>
        <select
          style={selectStyle}
          value={filter}
          onChange={(e) => setFilter(e.target.value as FilterMode)}
        >
          <option value="all">ALL</option>
          <option value="working">WORKING</option>
          <option value="waiting">WAITING</option>
          <option value="analyzing">ANALYZING</option>
          <option value="idle">IDLE</option>
          <option value="shell">SHELL</option>
        </select>

        {/* Sort */}
        <span style={controlLabelStyle}>SORT:</span>
        <select
          style={selectStyle}
          value={sort}
          onChange={(e) => setSort(e.target.value as SortMode)}
        >
          <option value="status">STATUS</option>
          <option value="agent">AGENT</option>
          <option value="created">CREATED</option>
          <option value="name">NAME</option>
        </select>
      </div>

      {/* ─── Content Area ───────────────────────────────── */}
      <div style={contentAreaStyle}>
        {sortedPanes.length === 0 ? (
          <div style={emptyState}>
            <span style={{ color: 'var(--text-ghost)', textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: 'var(--text-xs)' }}>
              {panes.length === 0 ? 'NO PANES — CREATE ONE WITH [NEW PANE]' : 'NO PANES MATCH FILTER'}
            </span>
          </div>
        ) : viewMode === 'tree' ? (
          <WorktreeTree panes={sortedPanes} selectedPaneId={selectedPaneId} />
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${gridColumns}, 1fr)`,
            gap: '1px',
            backgroundColor: 'var(--border-subtle)',
          }}>
            {sortedPanes.map((pane, idx) => (
              <div
                key={pane.id}
                style={{
                  backgroundColor: 'var(--bg-base)',
                  animation: `pane-card-enter 250ms linear ${idx * 80}ms both`,
                }}
              >
                <AgentCard
                  pane={pane}
                  isSelected={pane.id === selectedPaneId}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── Merge Progress Strip (bottom, shown during active merge) ─── */}
      <MergeProgressStrip onOpenModal={() => setShowMergeModal(true)} />

      {/* ─── Merge Workflow Modal ─── */}
      <MergeWorkflowModal
        isOpen={showMergeModal}
        onClose={() => setShowMergeModal(false)}
      />
    </div>
  )
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const outerStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  fontFamily: 'var(--font-mono)',
}

const summaryStripStyle: React.CSSProperties = {
  height: '24px',
  minHeight: '24px',
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  padding: '0 8px',
  backgroundColor: 'var(--bg-surface)',
  borderBottom: '1px solid var(--border-subtle)',
  userSelect: 'none',
  flexShrink: 0,
}

const countStyle: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  fontVariantNumeric: 'tabular-nums',
  whiteSpace: 'nowrap',
}

const refreshBtnStyle: React.CSSProperties = {
  width: '20px',
  height: '20px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '12px',
  fontFamily: 'var(--font-mono)',
  backgroundColor: 'transparent',
  color: 'var(--text-tertiary)',
  border: 'none',
  cursor: 'pointer',
  transition: 'color 50ms linear',
}

const controlsBarStyle: React.CSSProperties = {
  height: '24px',
  minHeight: '24px',
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
  padding: '0 8px',
  backgroundColor: 'var(--bg-base)',
  borderBottom: '1px solid var(--border-subtle)',
  userSelect: 'none',
  flexShrink: 0,
}

const controlLabelStyle: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  color: 'var(--text-ghost)',
  marginLeft: '8px',
}

const controlBtnBase: React.CSSProperties = {
  height: '20px',
  padding: '0 6px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  border: '1px solid var(--border-subtle)',
  cursor: 'pointer',
  transition: 'all 50ms linear',
}

const controlBtn: React.CSSProperties = {
  ...controlBtnBase,
  backgroundColor: 'transparent',
  color: 'var(--text-tertiary)',
}

const controlBtnActive: React.CSSProperties = {
  ...controlBtnBase,
  backgroundColor: 'var(--bg-active)',
  color: 'var(--text-primary)',
  borderColor: 'var(--accent-blue)',
}

const selectStyle: React.CSSProperties = {
  height: '20px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  backgroundColor: 'var(--bg-input)',
  color: 'var(--text-secondary)',
  border: '1px solid var(--border-default)',
  padding: '0 4px',
  cursor: 'pointer',
}

const contentAreaStyle: React.CSSProperties = {
  flex: 1,
  overflow: 'auto',
  backgroundColor: 'var(--bg-base)',
}

const emptyState: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: '100%',
  minHeight: '120px',
}

export { AgentDashboard }
