import React from 'react'
import type { AgentStatus } from '@/stores/dmux-store'
import {
  AGENT_STATUS_COLORS,
  AGENT_STATUS_SYMBOLS,
  AGENT_STATUS_LABELS,
  AGENT_STATUS_ANIMATIONS,
} from '@/utils/dmux-thresholds'

// =============================================================================
// AgentStatusIndicator — Status dot with animation per agent state
// Extends StatusIndicator pattern with agent-specific statuses:
//   idle (○ breathing), analyzing (◐ cursor-blink),
//   working (● heartbeat), waiting (◆ critical-flash)
// =============================================================================

interface AgentStatusIndicatorProps {
  status: AgentStatus
  showLabel?: boolean
  size?: 'sm' | 'md'
}

const AgentStatusIndicator: React.FC<AgentStatusIndicatorProps> = ({
  status,
  showLabel = false,
  size = 'sm',
}) => {
  const color = AGENT_STATUS_COLORS[status]
  const symbol = AGENT_STATUS_SYMBOLS[status]
  const label = AGENT_STATUS_LABELS[status]
  const animation = AGENT_STATUS_ANIMATIONS[status]

  const fontSize = size === 'sm' ? 'var(--text-xs)' : 'var(--text-sm)'
  const symbolSize = size === 'sm' ? '8px' : '10px'
  const dotSize = size === 'sm' ? 8 : 10

  const wrapperStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontFamily: 'var(--font-mono)',
    fontSize,
    lineHeight: '1',
    whiteSpace: 'nowrap',
    userSelect: 'none',
  }

  const symbolContainerStyle: React.CSSProperties = {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: `${dotSize + 12}px`,
    height: `${dotSize + 12}px`,
    flexShrink: 0,
  }

  const symbolStyle: React.CSSProperties = {
    color,
    fontSize: symbolSize,
    lineHeight: '1',
    animation,
  }

  const labelStyle: React.CSSProperties = {
    color,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  }

  return (
    <span style={wrapperStyle}>
      <span style={symbolContainerStyle}>
        <span style={symbolStyle}>{symbol}</span>
      </span>
      {showLabel && <span style={labelStyle}>{label}</span>}
    </span>
  )
}

export { AgentStatusIndicator }
export type { AgentStatusIndicatorProps }
