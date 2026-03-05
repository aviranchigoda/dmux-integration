import React from 'react'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/common/Button'
import type { MergeState, MergePhase, MergeIssue, DmuxPane } from '@/stores/dmux-store'
import { useDmuxStore } from '@/stores/dmux-store'
import { MERGE_PHASE_COLORS } from '@/utils/dmux-thresholds'

// =============================================================================
// MergeWorkflowModal — Phased merge progress visualization
// Progress bar (8px, phase-colored fill), validation steps (✓/◐/—/✕),
// issue blocks with severity mapping, success/failure result display.
// =============================================================================

interface MergeWorkflowModalProps {
  isOpen: boolean
  onClose: () => void
}

// ─── Merge validation steps ─────────────────────────────────────────────────

interface ValidationStep {
  label: string
  phase: MergePhase // step is active during/after this phase
}

const VALIDATION_STEPS: ValidationStep[] = [
  { label: 'Branch has commits to merge', phase: 'validating' },
  { label: 'Main branch is clean', phase: 'validating' },
  { label: 'Checking worktree status', phase: 'checking' },
  { label: 'Merge execution', phase: 'merging' },
  { label: 'Cleanup', phase: 'cleaning' },
]

const PHASE_ORDER: MergePhase[] = ['idle', 'validating', 'checking', 'merging', 'cleaning', 'done', 'error']

function phaseIndex(phase: MergePhase): number {
  return PHASE_ORDER.indexOf(phase)
}

// ─── Issue severity mapping ─────────────────────────────────────────────────

const ISSUE_SEVERITY: Record<MergeIssue, 'info' | 'warning' | 'critical'> = {
  'nothing-to-merge': 'info',
  'main-dirty': 'warning',
  'worktree-uncommitted': 'warning',
  'merge-conflict': 'critical',
}

const ISSUE_LABELS: Record<MergeIssue, string> = {
  'nothing-to-merge': 'NOTHING TO MERGE',
  'main-dirty': 'MAIN BRANCH DIRTY',
  'worktree-uncommitted': 'WORKTREE UNCOMMITTED',
  'merge-conflict': 'MERGE CONFLICT',
}

const ISSUE_DESCRIPTIONS: Record<MergeIssue, string> = {
  'nothing-to-merge': 'The branch has no new commits relative to the base branch.',
  'main-dirty': 'The main branch has uncommitted changes that must be resolved first.',
  'worktree-uncommitted': 'The worktree has uncommitted changes that may be lost during merge.',
  'merge-conflict': 'Conflicting changes detected between the branch and main. Manual resolution required.',
}

const SEVERITY_COLORS: Record<string, string> = {
  info: 'var(--accent-cyan)',
  warning: 'var(--accent-amber)',
  critical: 'var(--accent-red)',
}

const SEVERITY_BG: Record<string, string> = {
  info: 'var(--accent-dim-blue)',
  warning: 'var(--accent-dim-amber)',
  critical: 'var(--accent-dim-red)',
}

// ─── Component ──────────────────────────────────────────────────────────────

const MergeWorkflowModal: React.FC<MergeWorkflowModalProps> = ({ isOpen, onClose }) => {
  const mergeState = useDmuxStore((s) => s.mergeState)
  const cancelMerge = useDmuxStore((s) => s.cancelMerge)
  const paneById = useDmuxStore((s) => s.paneById)

  const pane = mergeState.paneId ? paneById(mergeState.paneId) : null
  const isDone = mergeState.phase === 'done'
  const isError = mergeState.phase === 'error'
  const isActive = !isDone && !isError && mergeState.phase !== 'idle'

  const handleCancel = () => {
    cancelMerge()
    onClose()
  }

  const handleClose = () => {
    if (isDone || isError) {
      cancelMerge()
    }
    onClose()
  }

  const title = pane
    ? `MERGE: ${pane.slug} \u2192 main`
    : 'MERGE WORKFLOW'

  const footer = (
    <div style={{ display: 'flex', gap: '4px', width: '100%', justifyContent: 'flex-end' }}>
      {isDone && (
        <Button variant="primary" onClick={handleClose}>
          DONE
        </Button>
      )}
      {isError && (
        <Button variant="destructive" onClick={handleClose}>
          DISMISS
        </Button>
      )}
      {isActive && (
        <Button variant="destructive" onClick={handleCancel}>
          CANCEL MERGE
        </Button>
      )}
    </div>
  )

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} footer={footer}>
      {/* ─── Progress Bar ──────────────────────────────── */}
      <ProgressBar phase={mergeState.phase} progress={mergeState.progress} />

      {/* ─── Phase Label ───────────────────────────────── */}
      <div style={phaseLabelRow}>
        <span style={{ ...phaseLabelStyle, color: MERGE_PHASE_COLORS[mergeState.phase] }}>
          {mergeState.phase === 'idle' ? 'READY' : mergeState.phase.toUpperCase()}
        </span>
        {mergeState.detail && (
          <span style={phaseDetailStyle}>
            {mergeState.detail}
          </span>
        )}
        <span style={{ marginLeft: 'auto' }} />
        <span style={{ ...phaseLabelStyle, color: MERGE_PHASE_COLORS[mergeState.phase], fontVariantNumeric: 'tabular-nums' }}>
          {mergeState.progress}%
        </span>
      </div>

      {/* ─── Validation Steps ──────────────────────────── */}
      <div style={sectionStyle}>
        <div style={sectionHeaderStyle}>VALIDATION STEPS</div>
        {VALIDATION_STEPS.map((step, idx) => (
          <StepRow
            key={idx}
            step={step}
            currentPhase={mergeState.phase}
            index={idx}
          />
        ))}
      </div>

      {/* ─── Issues ────────────────────────────────────── */}
      {mergeState.issues.length > 0 && (
        <div style={sectionStyle}>
          <div style={sectionHeaderStyle}>ISSUES</div>
          {mergeState.issues.map((issue, idx) => (
            <IssueBlock key={issue} issue={issue} index={idx} />
          ))}
        </div>
      )}

      {/* ─── Error Detail ──────────────────────────────── */}
      {isError && mergeState.error && (
        <div style={{
          ...issueBlockStyle,
          borderLeftColor: 'var(--accent-red)',
          backgroundColor: 'var(--accent-dim-red)',
          animation: 'merge-conflict-shake 300ms linear',
          marginTop: '8px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ color: 'var(--accent-red)', fontSize: '9px', fontWeight: 600 }}>{'\u2715'} ERROR</span>
          </div>
          <span style={{ color: 'var(--text-primary)', fontSize: '9px', fontFamily: 'var(--font-mono)' }}>
            {mergeState.error}
          </span>
        </div>
      )}

      {/* ─── Success Result ────────────────────────────── */}
      {isDone && (
        <div style={{
          ...successResultStyle,
          animation: 'merge-success-stamp 200ms linear forwards',
        }}>
          <span style={{ color: 'var(--accent-green)', fontWeight: 600 }}>{'\u2713'} MERGE COMPLETE</span>
          {pane && (
            <span style={{ color: 'var(--text-secondary)', fontSize: '9px', fontFamily: 'var(--font-mono)' }}>
              {pane.slug} {'\u2192'} main
            </span>
          )}
        </div>
      )}
    </Modal>
  )
}

// ─── ProgressBar ────────────────────────────────────────────────────────────

const ProgressBar: React.FC<{ phase: MergePhase; progress: number }> = ({ phase, progress }) => {
  const isActive = phase !== 'idle' && phase !== 'done' && phase !== 'error'
  const fillColor = MERGE_PHASE_COLORS[phase]

  return (
    <div style={progressBarContainer}>
      {/* Static fill */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        height: '100%',
        width: `${progress}%`,
        backgroundColor: fillColor,
        transition: 'width 200ms linear, background-color 200ms linear',
      }} />

      {/* Animated shimmer during active phases */}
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
  )
}

// ─── StepRow ────────────────────────────────────────────────────────────────

const StepRow: React.FC<{ step: ValidationStep; currentPhase: MergePhase; index: number }> = ({ step, currentPhase, index }) => {
  const stepPhaseIdx = phaseIndex(step.phase)
  const currentIdx = phaseIndex(currentPhase)
  const isError = currentPhase === 'error'

  let symbol: string
  let symbolColor: string
  let symbolAnimation: string | undefined

  if (isError && currentIdx >= stepPhaseIdx) {
    // Error at or past this step
    if (currentIdx === stepPhaseIdx) {
      symbol = '\u2715' // ✕
      symbolColor = 'var(--accent-red)'
      symbolAnimation = 'error-shake 200ms linear'
    } else {
      symbol = '\u2713' // ✓
      symbolColor = 'var(--accent-green)'
    }
  } else if (currentPhase === 'done' || currentIdx > stepPhaseIdx) {
    // Completed
    symbol = '\u2713' // ✓
    symbolColor = 'var(--accent-green)'
  } else if (currentIdx === stepPhaseIdx) {
    // In-progress
    symbol = '\u25D0' // ◐
    symbolColor = 'var(--accent-amber)'
    symbolAnimation = 'cursor-blink 530ms step-end infinite'
  } else {
    // Pending
    symbol = '\u2014' // —
    symbolColor = 'var(--text-ghost)'
  }

  return (
    <div style={{
      ...stepRowStyle,
      animation: `line-reveal 60ms linear ${index * 60}ms both`,
    }}>
      <span style={{
        color: symbolColor,
        fontWeight: 600,
        width: '14px',
        textAlign: 'center',
        flexShrink: 0,
        animation: symbolAnimation,
      }}>
        {symbol}
      </span>
      <span style={{
        color: currentIdx >= stepPhaseIdx ? 'var(--text-primary)' : 'var(--text-ghost)',
        flex: 1,
      }}>
        {step.label}
      </span>
    </div>
  )
}

// ─── IssueBlock ─────────────────────────────────────────────────────────────

const IssueBlock: React.FC<{ issue: MergeIssue; index: number }> = ({ issue, index }) => {
  const severity = ISSUE_SEVERITY[issue]
  const color = SEVERITY_COLORS[severity]
  const bg = SEVERITY_BG[severity]

  return (
    <div style={{
      ...issueBlockStyle,
      borderLeftColor: color,
      backgroundColor: bg,
      animation: `pane-card-enter 250ms linear ${index * 60}ms both`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <span style={{ color, fontSize: '9px', fontWeight: 600 }}>
          {severity === 'critical' ? '!' : severity === 'warning' ? '\u26A0' : '\u2139'}
        </span>
        <span style={{ color, fontSize: '9px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {ISSUE_LABELS[issue]}
        </span>
      </div>
      <span style={{ color: 'var(--text-secondary)', fontSize: '9px', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
        {ISSUE_DESCRIPTIONS[issue]}
      </span>
    </div>
  )
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const progressBarContainer: React.CSSProperties = {
  position: 'relative',
  height: '8px',
  width: '100%',
  backgroundColor: 'var(--bg-void)',
  border: '1px solid var(--border-subtle)',
  overflow: 'hidden',
  marginBottom: '8px',
}

const phaseLabelRow: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  height: '20px',
  marginBottom: '8px',
}

const phaseLabelStyle: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  fontWeight: 600,
}

const phaseDetailStyle: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  color: 'var(--text-secondary)',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  flex: 1,
}

const sectionStyle: React.CSSProperties = {
  marginBottom: '8px',
}

const sectionHeaderStyle: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  color: 'var(--text-ghost)',
  height: '20px',
  lineHeight: '20px',
  borderBottom: '1px solid var(--border-subtle)',
  marginBottom: '4px',
}

const stepRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  height: '24px',
  padding: '0 4px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
}

const issueBlockStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '2px',
  padding: '6px 8px',
  borderLeft: '2px solid',
  marginBottom: '4px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
}

const successResultStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
  padding: '8px',
  borderLeft: '3px solid var(--accent-green)',
  backgroundColor: 'var(--accent-dim-green)',
  marginTop: '8px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
}

export { MergeWorkflowModal }
export type { MergeWorkflowModalProps }
