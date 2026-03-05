import React from 'react'
import type { DmuxPane, AgentStatus } from '@/stores/dmux-store'
import { useDmuxStore } from '@/stores/dmux-store'
import { AgentStatusIndicator } from './AgentStatusIndicator'
import { AutopilotToggle } from './AutopilotToggle'
import { KebabMenu } from './KebabMenu'
import { getAgentColor } from '@/utils/agent-colors'
import {
  AGENT_STATUS_COLORS,
  AGENT_STATUS_LABELS,
  AGENT_CARD_BORDER_ANIMATIONS,
  TEST_STATUS_COLORS,
  DEV_STATUS_COLORS,
} from '@/utils/dmux-thresholds'

// =============================================================================
// AgentCard — Per-pane visualization card
// Modeled on ServerCard.tsx: multi-row conditional layout with flash overlay,
// scan-bar, uptime clock, hover-only action row.
// 6 rows: identity, branch/prompt, activity, options, test/dev, actions
// =============================================================================

interface AgentCardProps {
  pane: DmuxPane
  isSelected: boolean
}

const AgentCard: React.FC<AgentCardProps> = ({ pane, isSelected }) => {
  const [hovered, setHovered] = React.useState(false)
  const [flashKey, setFlashKey] = React.useState(0)
  const prevStatusRef = React.useRef(pane.agentStatus)
  const [uptimeStr, setUptimeStr] = React.useState('')

  const selectPane = useDmuxStore((s) => s.selectPane)
  const toggleAutopilot = useDmuxStore((s) => s.toggleAutopilot)
  const resumeAgent = useDmuxStore((s) => s.resumeAgent)
  const closePane = useDmuxStore((s) => s.closePane)
  const duplicatePane = useDmuxStore((s) => s.duplicatePane)
  const startMerge = useDmuxStore((s) => s.startMerge)

  const agentColor = pane.agent ? getAgentColor(pane.agent) : null
  const statusColor = AGENT_STATUS_COLORS[pane.agentStatus]
  const statusLabel = AGENT_STATUS_LABELS[pane.agentStatus]
  const borderAnim = AGENT_CARD_BORDER_ANIMATIONS[pane.agentStatus]

  const isWorking = pane.agentStatus === 'working'
  const isAnalyzing = pane.agentStatus === 'analyzing'
  const isWaiting = pane.agentStatus === 'waiting'
  const isActive = isWorking || isAnalyzing

  // Uptime clock
  React.useEffect(() => {
    if (!pane.createdAt) { setUptimeStr(''); return }
    const tick = () => {
      const elapsed = Math.floor((Date.now() - pane.createdAt) / 1000)
      const h = Math.floor(elapsed / 3600)
      const m = Math.floor((elapsed % 3600) / 60)
      const s = elapsed % 60
      setUptimeStr(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [pane.createdAt])

  // Flash on status change
  React.useEffect(() => {
    if (prevStatusRef.current !== pane.agentStatus) {
      setFlashKey((k) => k + 1)
      prevStatusRef.current = pane.agentStatus
    }
  }, [pane.agentStatus])

  const borderColor = isSelected
    ? 'var(--accent-blue)'
    : isWorking ? 'var(--accent-green)'
    : isWaiting ? 'var(--accent-amber)'
    : isAnalyzing ? 'var(--accent-cyan)'
    : 'transparent'

  const bgGradient = isWorking
    ? 'linear-gradient(90deg, var(--accent-dim-green) 0%, transparent 40%)'
    : isWaiting ? 'var(--accent-dim-amber)'
    : isAnalyzing ? 'var(--accent-dim-blue)'
    : hovered ? 'var(--bg-hover)' : 'var(--bg-base)'

  const hasTestActivity = pane.testStatus !== 'none'
  const hasDevActivity = pane.devStatus !== 'none'

  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderLeft: `3px solid ${borderColor}`,
        background: bgGradient,
        cursor: 'pointer',
        transition: 'background-color 50ms linear',
        animation: borderAnim,
      }}
      onClick={() => selectPane(pane.id)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Flash overlay on status change */}
      {flashKey > 0 && (
        <div key={flashKey} style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          '--flash-color': isWorking ? 'var(--accent-dim-green)' : isWaiting ? 'var(--accent-dim-amber)' : isAnalyzing ? 'var(--accent-dim-blue)' : 'var(--accent-dim-amber)',
          animation: 'row-state-flash 300ms linear forwards',
        } as React.CSSProperties} />
      )}

      {/* Scan bar during analyzing */}
      {isAnalyzing && (
        <div style={{
          position: 'absolute', bottom: 0, left: 0, height: '2px', width: '40px',
          backgroundColor: 'var(--accent-cyan)',
          animation: 'scan-bar-fast 0.6s linear infinite',
          pointerEvents: 'none',
        }} />
      )}

      {/* Success sweep when working */}
      {isWorking && (
        <div style={{
          position: 'absolute', bottom: 0, left: 0, height: '2px', width: '40px',
          backgroundColor: 'var(--accent-green)',
          animation: 'scan-bar 1.5s linear infinite',
          pointerEvents: 'none',
        }} />
      )}

      {/* ─── Row 1: Identity (always shown) ─── */}
      <div style={row1Style}>
        <AgentStatusIndicator status={pane.agentStatus} />
        <span style={slugStyle}>
          {pane.slug}
        </span>
        {agentColor && (
          <span style={{
            ...badgeStyle,
            color: agentColor.primary,
            borderColor: agentColor.primary,
          }}>
            {agentColor.label}
          </span>
        )}
        <span style={{ ...statusLabelStyle, color: statusColor }}>
          {statusLabel}
        </span>
        {/* Autopilot toggle */}
        <AutopilotToggle
          enabled={pane.autopilot}
          onToggle={() => toggleAutopilot(pane.id)}
        />
        <span style={{ marginLeft: 'auto' }} />
        <span style={{ color: 'var(--accent-green)', opacity: 0.7, fontSize: '9px', fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>
          {uptimeStr || '--:--:--'}
        </span>
        {/* Kebab menu */}
        <KebabMenu pane={pane} />
      </div>

      {/* ─── Row 2: Branch & Prompt (always shown) ─── */}
      <div style={row2Style}>
        <span style={branchStyle}>
          {pane.branchName}
        </span>
        <span style={promptStyle} title={pane.prompt}>
          {pane.prompt}
        </span>
      </div>

      {/* ─── Row 3: Agent Activity (shown when working/analyzing) ─── */}
      {isActive && pane.agentSummary && (
        <div style={row3Style}>
          <span style={{ color: isAnalyzing ? 'var(--accent-cyan)' : 'var(--accent-green)', fontSize: '9px', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>
            {isAnalyzing ? 'ANALYZING' : 'WORKING'}:
          </span>
          <span style={{ color: 'var(--text-secondary)', fontSize: '9px', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
            {pane.agentSummary}
          </span>
        </div>
      )}

      {/* ─── Row 4: Options/Waiting (shown when status=waiting) ─── */}
      {isWaiting && pane.optionsQuestion && (
        <div style={optionsContainerStyle}>
          {/* Potential harm warning */}
          {pane.potentialHarm && (
            <div style={harmWarningStyle}>
              <span style={{ color: 'var(--accent-red)' }}>!</span>
              <span>{pane.potentialHarm}</span>
            </div>
          )}
          {/* Question */}
          <div style={questionStyle}>
            <span style={{ color: 'var(--accent-amber)' }}>?</span>
            <span>{pane.optionsQuestion}</span>
          </div>
          {/* Option buttons */}
          {pane.options.length > 0 && (
            <div style={optionButtonsRow}>
              {pane.options.map((opt, idx) => (
                <button
                  key={idx}
                  style={optionBtn}
                  onClick={(e) => { e.stopPropagation(); resumeAgent(pane.id, opt) }}
                >
                  {idx + 1}: {opt}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── Row 5: Test/Dev Status (shown when test or dev active) ─── */}
      {(hasTestActivity || hasDevActivity) && (
        <div style={row5Style}>
          {hasTestActivity && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ color: 'var(--text-ghost)', fontSize: '9px', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>TEST:</span>
              <span style={{
                color: TEST_STATUS_COLORS[pane.testStatus],
                fontSize: '9px',
                fontFamily: 'var(--font-mono)',
                textTransform: 'uppercase',
                fontWeight: 600,
                animation: pane.testStatus === 'running' ? 'preset-running 800ms linear infinite' : undefined,
              }}>
                [{pane.testStatus.toUpperCase()}]
              </span>
            </span>
          )}
          {hasDevActivity && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ color: 'var(--text-ghost)', fontSize: '9px', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>DEV:</span>
              {pane.devUrl ? (
                <span style={{ color: DEV_STATUS_COLORS[pane.devStatus], fontSize: '9px', fontFamily: 'var(--font-mono)' }}>
                  {pane.devUrl}
                </span>
              ) : (
                <span style={{
                  color: DEV_STATUS_COLORS[pane.devStatus],
                  fontSize: '9px',
                  fontFamily: 'var(--font-mono)',
                  textTransform: 'uppercase',
                }}>
                  [{pane.devStatus.toUpperCase()}]
                </span>
              )}
            </span>
          )}
        </div>
      )}

      {/* ─── Row 6: Actions (shown on hover) ─── */}
      {hovered && (
        <div style={row6Style}>
          <button style={actionBtn('cyan')} onClick={(e) => { e.stopPropagation() }}>
            VIEW
          </button>
          {pane.type === 'worktree' && (
            <button style={actionBtn('green')} onClick={(e) => { e.stopPropagation(); startMerge(pane.id) }}>
              MERGE
            </button>
          )}
          <button style={actionBtn('amber')} onClick={(e) => { e.stopPropagation(); duplicatePane(pane.id) }}>
            DUPLICATE
          </button>
          <button style={actionBtn('red')} onClick={(e) => { e.stopPropagation(); closePane(pane.id) }}>
            CLOSE
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const row1Style: React.CSSProperties = {
  height: '24px', display: 'flex', alignItems: 'center', gap: '6px', padding: '0 8px',
}

const slugStyle: React.CSSProperties = {
  color: 'var(--text-primary)',
  fontSize: 'var(--text-xs)',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  maxWidth: '140px',
}

const badgeStyle: React.CSSProperties = {
  fontSize: '8px',
  fontFamily: 'var(--font-mono)',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  padding: '1px 4px',
  border: '1px solid',
  lineHeight: '1.2',
  flexShrink: 0,
}

const statusLabelStyle: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  flexShrink: 0,
}

const row2Style: React.CSSProperties = {
  height: '20px', display: 'flex', alignItems: 'center', gap: '8px', padding: '0 8px',
  overflow: 'hidden',
}

const branchStyle: React.CSSProperties = {
  color: 'var(--text-secondary)',
  fontSize: 'var(--text-xs)',
  fontFamily: 'var(--font-mono)',
  whiteSpace: 'nowrap',
  flexShrink: 0,
  maxWidth: '180px',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
}

const promptStyle: React.CSSProperties = {
  color: 'var(--text-tertiary)',
  fontSize: 'var(--text-xs)',
  fontFamily: 'var(--font-mono)',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  flex: 1,
}

const row3Style: React.CSSProperties = {
  height: '20px', display: 'flex', alignItems: 'center', gap: '6px', padding: '0 8px',
  overflow: 'hidden',
}

const optionsContainerStyle: React.CSSProperties = {
  padding: '4px 8px',
  borderLeft: '2px solid var(--accent-amber)',
  marginLeft: '8px',
  marginRight: '8px',
  marginBottom: '4px',
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
}

const harmWarningStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: '6px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  color: 'var(--accent-red)',
  padding: '2px 4px',
  backgroundColor: 'var(--accent-dim-red)',
  border: '1px solid var(--accent-red)',
}

const questionStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: '6px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  color: 'var(--text-primary)',
}

const optionButtonsRow: React.CSSProperties = {
  display: 'flex',
  gap: '4px',
  flexWrap: 'wrap',
  marginTop: '2px',
}

const optionBtn: React.CSSProperties = {
  height: '20px',
  padding: '0 6px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  border: '1px solid var(--border-subtle)',
  cursor: 'pointer',
  backgroundColor: 'var(--bg-raised)',
  color: 'var(--accent-amber)',
  transition: 'all 50ms linear',
}

const row5Style: React.CSSProperties = {
  height: '20px', display: 'flex', alignItems: 'center', gap: '12px', padding: '0 8px',
}

const row6Style: React.CSSProperties = {
  height: '24px', display: 'flex', alignItems: 'center', gap: '4px', padding: '0 8px',
  animation: 'badge-fadein 80ms linear forwards',
}

const actionBtn = (tint: 'green' | 'amber' | 'red' | 'cyan'): React.CSSProperties => ({
  height: '20px', padding: '0 6px',
  fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase',
  border: '1px solid var(--border-subtle)', cursor: 'pointer',
  backgroundColor: 'var(--bg-raised)',
  color: `var(--accent-${tint})`,
  transition: 'all 50ms linear',
})

export { AgentCard }
export type { AgentCardProps }
