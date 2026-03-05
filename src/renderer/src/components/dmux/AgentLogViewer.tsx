import React from 'react'
import { Modal } from '@/components/common/Modal'
import { Input } from '@/components/common/Input'
import type { DmuxPane } from '@/stores/dmux-store'

// =============================================================================
// AgentLogViewer — Per-agent log stream modal
// Filter input, level select, auto-scroll toggle, line-reveal animation
// Level colors: INFO=green, WARN=amber, ERROR=red, DEBUG=ghost
// =============================================================================

interface AgentLogViewerProps {
  isOpen: boolean
  onClose: () => void
  pane: DmuxPane | null
}

type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG' | 'STATUS'

interface LogEntry {
  timestamp: string
  level: LogLevel
  message: string
}

const LEVEL_COLORS: Record<LogLevel, string> = {
  INFO: 'var(--accent-green)',
  WARN: 'var(--accent-amber)',
  ERROR: 'var(--accent-red)',
  DEBUG: 'var(--text-ghost)',
  STATUS: 'var(--accent-cyan)',
}

type FilterLevel = 'ALL' | LogLevel

const AgentLogViewer: React.FC<AgentLogViewerProps> = ({ isOpen, onClose, pane }) => {
  const [filterText, setFilterText] = React.useState('')
  const [filterLevel, setFilterLevel] = React.useState<FilterLevel>('ALL')
  const [autoScroll, setAutoScroll] = React.useState(true)
  const scrollRef = React.useRef<HTMLDivElement>(null)

  // TODO: These would come from IPC/store. For now, generate sample entries from pane state.
  const logEntries = React.useMemo<LogEntry[]>(() => {
    if (!pane) return []
    const entries: LogEntry[] = []
    const now = new Date()
    const fmt = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`

    entries.push({ timestamp: fmt(new Date(pane.createdAt)), level: 'INFO', message: `Agent started on branch ${pane.branchName}` })

    if (pane.agentStatus === 'analyzing' || pane.agentStatus === 'working') {
      entries.push({ timestamp: fmt(new Date(pane.createdAt + 5000)), level: 'INFO', message: 'Analyzing codebase structure...' })
    }
    if (pane.agentStatus === 'working') {
      entries.push({ timestamp: fmt(new Date(pane.createdAt + 12000)), level: 'STATUS', message: `[STATUS: WORKING] ${pane.agentSummary || pane.prompt}` })
    }
    if (pane.agentStatus === 'waiting' && pane.optionsQuestion) {
      entries.push({ timestamp: fmt(now), level: 'WARN', message: `[OPTIONS] ${pane.optionsQuestion}` })
    }
    return entries
  }, [pane])

  // Filter entries
  const filteredEntries = React.useMemo(() => {
    return logEntries.filter((entry) => {
      if (filterLevel !== 'ALL' && entry.level !== filterLevel) return false
      if (filterText && !entry.message.toLowerCase().includes(filterText.toLowerCase())) return false
      return true
    })
  }, [logEntries, filterLevel, filterText])

  // Auto-scroll
  React.useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [filteredEntries, autoScroll])

  if (!pane) return null

  const title = `AGENT LOG: ${pane.agent || 'none'}/${pane.slug}`

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      {/* Controls bar */}
      <div style={controlsBarStyle}>
        <Input
          placeholder="Filter..."
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          style={{ flex: 1, fontSize: '9px', height: '20px' }}
        />
        <select
          style={levelSelectStyle}
          value={filterLevel}
          onChange={(e) => setFilterLevel(e.target.value as FilterLevel)}
        >
          <option value="ALL">ALL</option>
          <option value="INFO">INFO</option>
          <option value="WARN">WARN</option>
          <option value="ERROR">ERROR</option>
          <option value="DEBUG">DEBUG</option>
          <option value="STATUS">STATUS</option>
        </select>
        <button
          style={{
            ...autoScrollBtnStyle,
            color: autoScroll ? 'var(--accent-green)' : 'var(--text-ghost)',
            borderColor: autoScroll ? 'var(--accent-green)' : 'var(--border-subtle)',
          }}
          onClick={() => setAutoScroll(!autoScroll)}
        >
          AUTO-SCROLL: {autoScroll ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* Log stream */}
      <div ref={scrollRef} style={logContainerStyle}>
        {filteredEntries.length === 0 ? (
          <div style={emptyStyle}>
            <span style={{ color: 'var(--text-ghost)', textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: 'var(--text-xs)' }}>
              NO LOG ENTRIES
            </span>
          </div>
        ) : (
          filteredEntries.map((entry, idx) => (
            <div
              key={idx}
              style={{
                ...logLineStyle,
                animation: `line-reveal 60ms linear ${idx * 60}ms both`,
              }}
            >
              <span style={timestampStyle}>{entry.timestamp}</span>
              <span style={{ ...levelStyle, color: LEVEL_COLORS[entry.level] }}>
                {entry.level.padEnd(6)}
              </span>
              <span style={{
                color: entry.level === 'STATUS' ? 'var(--accent-cyan)' : 'var(--text-primary)',
                flex: 1,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                {entry.message}
              </span>
            </div>
          ))
        )}
      </div>
    </Modal>
  )
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const controlsBarStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
  marginBottom: '8px',
}

const levelSelectStyle: React.CSSProperties = {
  height: '20px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  backgroundColor: 'var(--bg-input)',
  color: 'var(--text-secondary)',
  border: '1px solid var(--border-default)',
  padding: '0 4px',
  outline: 'none',
}

const autoScrollBtnStyle: React.CSSProperties = {
  height: '20px',
  padding: '0 6px',
  fontSize: '8px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  border: '1px solid',
  cursor: 'pointer',
  backgroundColor: 'transparent',
  whiteSpace: 'nowrap',
  transition: 'all 50ms linear',
}

const logContainerStyle: React.CSSProperties = {
  maxHeight: '300px',
  overflow: 'auto',
  backgroundColor: 'var(--bg-void)',
  border: '1px solid var(--border-subtle)',
  padding: '4px',
}

const logLineStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  height: '20px',
  padding: '0 4px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
}

const timestampStyle: React.CSSProperties = {
  color: 'var(--text-ghost)',
  fontVariantNumeric: 'tabular-nums',
  flexShrink: 0,
  width: '56px',
}

const levelStyle: React.CSSProperties = {
  fontWeight: 600,
  flexShrink: 0,
  width: '48px',
  textTransform: 'uppercase',
}

const emptyStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: '80px',
}

export { AgentLogViewer }
export type { AgentLogViewerProps }
