import React from 'react'
import { useDmuxStore } from '@/stores/dmux-store'
import type { HookDefinition, HookExecution } from '@/stores/dmux-store'

// =============================================================================
// HookManagementPanel — HOOKS tab content
// Two sections: Hook Definitions (11 rows) + Recent Executions (last 20)
// Expandable execution rows with stdout/stderr, relative timestamps
// =============================================================================

// ─── Relative time helper ───────────────────────────────────────────────────

function relativeTime(timestamp: number): string {
  const diff = Math.floor((Date.now() - timestamp) / 1000)
  if (diff < 10) return 'just now'
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  return `${(ms / 1000).toFixed(1)}s`
}

// ─── Component ──────────────────────────────────────────────────────────────

const HookManagementPanel: React.FC = () => {
  const hookDefinitions = useDmuxStore((s) => s.hookDefinitions)
  const hookHistory = useDmuxStore((s) => s.hookHistory)
  const [expandedIdx, setExpandedIdx] = React.useState<number | null>(null)

  return (
    <div style={outerStyle}>
      {/* ─── Section 1: Hook Definitions ─── */}
      <div style={{ animation: 'pane-card-enter 250ms linear 0ms both' }}>
        <div style={sectionHeaderStyle}>
          HOOK DEFINITIONS ({hookDefinitions.length})
        </div>

        {hookDefinitions.map((hook, idx) => (
          <HookDefinitionRow key={hook.name} hook={hook} index={idx} />
        ))}

        {hookDefinitions.length === 0 && (
          <div style={emptyRowStyle}>
            <span style={{ color: 'var(--text-ghost)', fontStyle: 'italic' }}>
              No hooks configured
            </span>
          </div>
        )}
      </div>

      {/* ─── Section 2: Recent Executions ─── */}
      <div style={{ animation: 'pane-card-enter 250ms linear 60ms both' }}>
        <div style={sectionHeaderStyle}>
          RECENT EXECUTIONS ({hookHistory.length})
        </div>

        {hookHistory.length === 0 ? (
          <div style={emptyRowStyle}>
            <span style={{ color: 'var(--text-ghost)', fontStyle: 'italic' }}>
              No recent executions
            </span>
          </div>
        ) : (
          hookHistory.slice(0, 20).map((exec, idx) => (
            <ExecutionRow
              key={`${exec.hook}-${exec.timestamp}`}
              exec={exec}
              index={idx}
              isExpanded={expandedIdx === idx}
              onToggle={() => setExpandedIdx(expandedIdx === idx ? null : idx)}
            />
          ))
        )}
      </div>
    </div>
  )
}

// ─── HookDefinitionRow ──────────────────────────────────────────────────────

const HookDefinitionRow: React.FC<{ hook: HookDefinition; index: number }> = ({ hook, index }) => {
  const [hovered, setHovered] = React.useState(false)

  return (
    <div
      style={{
        ...defRowStyle,
        backgroundColor: hovered ? 'var(--bg-hover)' : 'transparent',
        animation: `line-reveal 60ms linear ${index * 80}ms both`,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <span style={hookNameStyle}>{hook.name}</span>
      {hook.path ? (
        <span style={hookPathStyle}>{hook.path}</span>
      ) : (
        <span style={notConfiguredStyle}>(not configured)</span>
      )}
      <span style={{ flex: 1 }} />
      {hook.path ? (
        <>
          <button style={smallBtnStyle} title="Edit hook script">
            EDIT
          </button>
          <button style={smallBtnStyle} title="Test hook execution">
            TEST
          </button>
        </>
      ) : (
        <button style={smallBtnStyle} title="Add hook script">
          ADD
        </button>
      )}
    </div>
  )
}

// ─── ExecutionRow ───────────────────────────────────────────────────────────

interface ExecutionRowProps {
  exec: HookExecution
  index: number
  isExpanded: boolean
  onToggle: () => void
}

const ExecutionRow: React.FC<ExecutionRowProps> = ({ exec, index, isExpanded, onToggle }) => {
  const [hovered, setHovered] = React.useState(false)
  const success = exec.exitCode === 0

  return (
    <>
      <div
        style={{
          ...execRowStyle,
          backgroundColor: hovered ? 'var(--bg-hover)' : 'transparent',
          borderLeft: success ? undefined : '2px solid var(--accent-red)',
          animation: `line-reveal 60ms linear ${index * 80}ms both`,
        }}
        onClick={onToggle}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {/* Status symbol */}
        <span style={{
          color: success ? 'var(--accent-green)' : 'var(--accent-red)',
          fontWeight: 600,
          width: '14px',
          textAlign: 'center',
          flexShrink: 0,
        }}>
          {success ? '\u2713' : '\u2715'}
        </span>

        {/* Hook name */}
        <span style={execHookNameStyle}>{exec.hook}</span>

        {/* Duration */}
        <span style={durationStyle}>{formatDuration(exec.durationMs)}</span>

        {/* Exit code */}
        <span style={{
          ...exitCodeStyle,
          color: success ? 'var(--text-ghost)' : 'var(--accent-red)',
        }}>
          exit:{exec.exitCode}
        </span>

        {/* Relative time */}
        <span style={relTimeStyle}>{relativeTime(exec.timestamp)}</span>

        {/* Expand arrow */}
        <span style={{
          color: 'var(--text-ghost)',
          fontSize: '8px',
          width: '12px',
          textAlign: 'center',
          flexShrink: 0,
        }}>
          {isExpanded ? '\u25BC' : '\u25B6'}
        </span>
      </div>

      {/* Expanded stdout/stderr */}
      {isExpanded && (
        <div style={expandedBlockStyle}>
          {exec.stdout && (
            <div style={outputSection}>
              <div style={outputLabelStyle}>STDOUT</div>
              <pre style={outputPreStyle}>{exec.stdout}</pre>
            </div>
          )}
          {exec.stderr && (
            <div style={outputSection}>
              <div style={{ ...outputLabelStyle, color: 'var(--accent-red)' }}>STDERR</div>
              <pre style={{ ...outputPreStyle, color: 'var(--accent-red)' }}>{exec.stderr}</pre>
            </div>
          )}
          {!exec.stdout && !exec.stderr && (
            <span style={{ color: 'var(--text-ghost)', fontStyle: 'italic', fontSize: '9px' }}>
              No output
            </span>
          )}
        </div>
      )}
    </>
  )
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const outerStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  overflow: 'auto',
  padding: '8px',
  fontFamily: 'var(--font-mono)',
}

const sectionHeaderStyle: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  color: 'var(--text-ghost)',
  height: '24px',
  lineHeight: '24px',
  borderBottom: '1px solid var(--border-subtle)',
  marginBottom: '4px',
  marginTop: '8px',
}

const defRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  height: '24px',
  gap: '8px',
  padding: '0 4px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  transition: 'background-color 50ms linear',
}

const hookNameStyle: React.CSSProperties = {
  color: 'var(--text-primary)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  width: '160px',
  flexShrink: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}

const hookPathStyle: React.CSSProperties = {
  color: 'var(--text-tertiary)',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  maxWidth: '200px',
}

const notConfiguredStyle: React.CSSProperties = {
  color: 'var(--text-ghost)',
  fontStyle: 'italic',
}

const smallBtnStyle: React.CSSProperties = {
  height: '18px',
  padding: '0 6px',
  fontSize: '8px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  border: '1px solid var(--border-subtle)',
  cursor: 'pointer',
  backgroundColor: 'var(--bg-raised)',
  color: 'var(--text-tertiary)',
  transition: 'all 50ms linear',
  marginLeft: '2px',
}

const execRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  height: '24px',
  gap: '8px',
  padding: '0 4px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  cursor: 'pointer',
  transition: 'background-color 50ms linear',
}

const execHookNameStyle: React.CSSProperties = {
  color: 'var(--text-primary)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  width: '140px',
  flexShrink: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}

const durationStyle: React.CSSProperties = {
  color: 'var(--text-secondary)',
  fontVariantNumeric: 'tabular-nums',
  width: '48px',
  textAlign: 'right',
  flexShrink: 0,
}

const exitCodeStyle: React.CSSProperties = {
  fontVariantNumeric: 'tabular-nums',
  width: '48px',
  textAlign: 'right',
  flexShrink: 0,
}

const relTimeStyle: React.CSSProperties = {
  color: 'var(--text-ghost)',
  fontVariantNumeric: 'tabular-nums',
  width: '56px',
  textAlign: 'right',
  flexShrink: 0,
}

const expandedBlockStyle: React.CSSProperties = {
  padding: '4px 8px 8px 22px',
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
  borderLeft: '1px solid var(--border-subtle)',
  marginLeft: '7px',
  animation: 'section-row-fadein 80ms linear forwards',
}

const outputSection: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '2px',
}

const outputLabelStyle: React.CSSProperties = {
  fontSize: '8px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  color: 'var(--text-ghost)',
}

const outputPreStyle: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  color: 'var(--text-secondary)',
  backgroundColor: 'var(--bg-void)',
  border: '1px solid var(--border-subtle)',
  padding: '4px',
  margin: 0,
  maxHeight: '120px',
  overflow: 'auto',
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-all',
}

const emptyRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  height: '40px',
  padding: '0 4px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
}

export { HookManagementPanel }
