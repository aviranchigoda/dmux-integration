import React from 'react'
import { useDmuxStore } from '@/stores/dmux-store'
import { MERGE_PHASE_COLORS } from '@/utils/dmux-thresholds'

// =============================================================================
// MergeProgressStrip — 20px inline strip at bottom of AgentDashboard
// Shows pane slug, inline 80px progress bar, phase label, percentage, cancel btn
// Follows StatusStrip.tsx pattern: fixed-height, UPPERCASE, tabular-nums
// =============================================================================

interface MergeProgressStripProps {
  onOpenModal: () => void
}

const MergeProgressStrip: React.FC<MergeProgressStripProps> = ({ onOpenModal }) => {
  const mergeState = useDmuxStore((s) => s.mergeState)
  const paneById = useDmuxStore((s) => s.paneById)
  const cancelMerge = useDmuxStore((s) => s.cancelMerge)

  if (mergeState.phase === 'idle') return null

  const pane = mergeState.paneId ? paneById(mergeState.paneId) : null
  const fillColor = MERGE_PHASE_COLORS[mergeState.phase]
  const isDone = mergeState.phase === 'done'
  const isError = mergeState.phase === 'error'
  const isActive = !isDone && !isError

  return (
    <div
      style={stripStyle}
      onClick={onOpenModal}
    >
      {/* Merge label + pane slug */}
      <span style={labelStyle}>MERGE:</span>
      {pane && (
        <span style={slugStyle}>
          {pane.slug} {'\u2192'} main
        </span>
      )}

      {/* Inline progress bar */}
      <div style={progressContainer}>
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          height: '100%',
          width: `${mergeState.progress}%`,
          backgroundColor: fillColor,
          transition: 'width 200ms linear',
        }} />
        {isActive && (
          <div style={{
            position: 'absolute',
            top: 0,
            height: '100%',
            width: '30%',
            background: `linear-gradient(90deg, transparent, ${fillColor}, transparent)`,
            opacity: 0.4,
            animation: 'exec-progress 1.2s linear infinite',
          }} />
        )}
      </div>

      {/* Phase label */}
      <span style={{ ...phaseLabelStyle, color: fillColor }}>
        {mergeState.phase.toUpperCase()}
      </span>

      {/* Percentage */}
      <span style={{ ...percentStyle, color: fillColor }}>
        {mergeState.progress}%
      </span>

      <span style={{ flex: 1 }} />

      {/* Cancel button */}
      {isActive && (
        <button
          style={cancelBtnStyle}
          onClick={(e) => { e.stopPropagation(); cancelMerge() }}
          title="Cancel merge"
        >
          {'\u2715'}
        </button>
      )}

      {/* Done/Error indicator */}
      {isDone && (
        <span style={{ color: 'var(--accent-green)', fontSize: '9px', fontWeight: 600 }}>
          {'\u2713'}
        </span>
      )}
      {isError && (
        <span style={{ color: 'var(--accent-red)', fontSize: '9px', fontWeight: 600 }}>
          {'\u2715'}
        </span>
      )}
    </div>
  )
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const stripStyle: React.CSSProperties = {
  height: '20px',
  minHeight: '20px',
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  padding: '0 8px',
  backgroundColor: 'var(--bg-surface)',
  borderTop: '1px solid var(--border-subtle)',
  userSelect: 'none',
  flexShrink: 0,
  cursor: 'pointer',
  animation: 'alert-banner-slide 150ms linear',
}

const labelStyle: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  color: 'var(--text-ghost)',
  fontWeight: 600,
  flexShrink: 0,
}

const slugStyle: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  color: 'var(--text-secondary)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  maxWidth: '200px',
  flexShrink: 0,
}

const progressContainer: React.CSSProperties = {
  position: 'relative',
  width: '80px',
  height: '4px',
  backgroundColor: 'var(--bg-void)',
  border: '1px solid var(--border-subtle)',
  overflow: 'hidden',
  flexShrink: 0,
}

const phaseLabelStyle: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  fontWeight: 600,
  flexShrink: 0,
}

const percentStyle: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  fontVariantNumeric: 'tabular-nums',
  fontWeight: 600,
  flexShrink: 0,
  width: '28px',
  textAlign: 'right',
}

const cancelBtnStyle: React.CSSProperties = {
  width: '16px',
  height: '16px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  backgroundColor: 'transparent',
  color: 'var(--text-tertiary)',
  border: '1px solid var(--border-subtle)',
  cursor: 'pointer',
  transition: 'all 50ms linear',
  flexShrink: 0,
}

export { MergeProgressStrip }
export type { MergeProgressStripProps }
