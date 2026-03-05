import React from 'react'
import { useDmuxStore } from '@/stores/dmux-store'
import type { AgentId, DmuxSettings } from '@/stores/dmux-store'
import { Input } from '@/components/common/Input'
import { AutopilotToggle } from './AutopilotToggle'
import { AGENT_IDS, AGENT_COLORS } from '@/utils/agent-colors'

// =============================================================================
// AgentSettingsPanel — SETTINGS tab content
// 5 sections: Agent Defaults, Git Configuration, Pane Dimensions,
// Enabled Agents, Tmux Hooks
// Reads from activeProject().settings, writes via updateSettings()
// =============================================================================

const PERMISSION_OPTIONS = [
  { value: 'ask', label: 'ASK' },
  { value: 'auto-accept', label: 'AUTO-ACCEPT' },
  { value: 'auto-reject', label: 'AUTO-REJECT' },
]

const AGENT_OPTIONS = [
  { value: '', label: '(NONE)' },
  ...AGENT_IDS.map((id) => ({ value: id, label: AGENT_COLORS[id].label })),
]

const AgentSettingsPanel: React.FC = () => {
  const settings = useDmuxStore((s) => s.activeProject()?.settings)
  const updateSettings = useDmuxStore((s) => s.updateSettings)

  if (!settings) {
    return (
      <div style={emptyStyle}>
        <span style={{ color: 'var(--text-ghost)', textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: 'var(--text-xs)' }}>
          NO PROJECT LOADED
        </span>
      </div>
    )
  }

  const update = <K extends keyof DmuxSettings>(key: K, value: DmuxSettings[K]) => {
    updateSettings({ [key]: value })
  }

  const toggleAgent = (agentId: AgentId) => {
    const current = settings.enabledAgents
    const next = current.includes(agentId)
      ? current.filter((a) => a !== agentId)
      : [...current, agentId]
    update('enabledAgents', next)
  }

  return (
    <div style={outerStyle}>
      {/* ─── Section 1: Agent Defaults ─── */}
      <div style={{ animation: 'pane-card-enter 250ms linear 0ms both' }}>
        <div style={sectionHeaderStyle}>AGENT DEFAULTS</div>

        <div style={settingRowStyle}>
          <span style={labelStyle}>DEFAULT AGENT</span>
          <select
            style={selectStyle}
            value={settings.defaultAgent}
            onChange={(e) => update('defaultAgent', e.target.value as AgentId | '')}
          >
            {AGENT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <div style={settingRowStyle}>
          <span style={labelStyle}>PERMISSION MODE</span>
          <select
            style={selectStyle}
            value={settings.permissionMode}
            onChange={(e) => update('permissionMode', e.target.value as DmuxSettings['permissionMode'])}
          >
            {PERMISSION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <div style={settingRowStyle}>
          <span style={labelStyle}>AUTOPILOT DEFAULT</span>
          <AutopilotToggle
            enabled={settings.enableAutopilotByDefault}
            onToggle={() => update('enableAutopilotByDefault', !settings.enableAutopilotByDefault)}
          />
        </div>
      </div>

      {/* ─── Section 2: Git Configuration ─── */}
      <div style={{ animation: 'pane-card-enter 250ms linear 60ms both' }}>
        <div style={sectionHeaderStyle}>GIT CONFIGURATION</div>

        <div style={settingRowStyle}>
          <span style={labelStyle}>BASE BRANCH</span>
          <Input
            value={settings.baseBranch}
            onChange={(e) => update('baseBranch', e.target.value)}
            style={inputOverrideStyle}
          />
        </div>

        <div style={settingRowStyle}>
          <span style={labelStyle}>BRANCH PREFIX</span>
          <Input
            value={settings.branchPrefix}
            onChange={(e) => update('branchPrefix', e.target.value)}
            style={inputOverrideStyle}
          />
        </div>
      </div>

      {/* ─── Section 3: Pane Dimensions ─── */}
      <div style={{ animation: 'pane-card-enter 250ms linear 120ms both' }}>
        <div style={sectionHeaderStyle}>PANE DIMENSIONS</div>

        <div style={settingRowStyle}>
          <span style={labelStyle}>MIN WIDTH</span>
          <Input
            type="number"
            value={String(settings.minPaneWidth)}
            onChange={(e) => update('minPaneWidth', parseInt(e.target.value, 10) || 80)}
            suffix="cols"
            style={inputOverrideStyle}
          />
        </div>

        <div style={settingRowStyle}>
          <span style={labelStyle}>MAX WIDTH</span>
          <Input
            type="number"
            value={String(settings.maxPaneWidth)}
            onChange={(e) => update('maxPaneWidth', parseInt(e.target.value, 10) || 200)}
            suffix="cols"
            style={inputOverrideStyle}
          />
        </div>
      </div>

      {/* ─── Section 4: Enabled Agents ─── */}
      <div style={{ animation: 'pane-card-enter 250ms linear 180ms both' }}>
        <div style={sectionHeaderStyle}>
          ENABLED AGENTS ({settings.enabledAgents.length})
        </div>

        <div style={agentGridStyle}>
          {AGENT_IDS.map((agentId) => {
            const colors = AGENT_COLORS[agentId]
            const checked = settings.enabledAgents.includes(agentId)

            return (
              <div
                key={agentId}
                style={agentCheckRow}
                onClick={() => toggleAgent(agentId)}
              >
                <div style={{
                  ...checkboxStyle,
                  backgroundColor: checked ? 'var(--accent-cyan)' : 'transparent',
                  borderColor: checked ? 'var(--accent-cyan)' : 'var(--border-default)',
                }}>
                  {checked && (
                    <span style={{ color: 'var(--bg-void)', fontSize: '9px', lineHeight: '1' }}>{'\u2713'}</span>
                  )}
                </div>
                <span style={{
                  color: checked ? colors.primary : 'var(--text-tertiary)',
                  fontSize: '9px',
                  fontFamily: 'var(--font-mono)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}>
                  {colors.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* ─── Section 5: Tmux Hooks ─── */}
      <div style={{ animation: 'pane-card-enter 250ms linear 240ms both' }}>
        <div style={sectionHeaderStyle}>TMUX HOOKS</div>

        <div style={settingRowStyle}>
          <span style={labelStyle}>USE HOOKS</span>
          <AutopilotToggle
            enabled={settings.useTmuxHooks}
            onToggle={() => update('useTmuxHooks', !settings.useTmuxHooks)}
          />
        </div>
      </div>
    </div>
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
  gap: '4px',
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

const settingRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  height: '28px',
  gap: '8px',
  padding: '0 4px',
}

const labelStyle: React.CSSProperties = {
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  color: 'var(--text-secondary)',
  width: '120px',
  flexShrink: 0,
}

const selectStyle: React.CSSProperties = {
  height: '20px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  backgroundColor: 'var(--bg-input)',
  color: 'var(--text-primary)',
  border: '1px solid var(--border-default)',
  padding: '0 4px',
  outline: 'none',
  cursor: 'pointer',
  minWidth: '120px',
}

const inputOverrideStyle: React.CSSProperties = {
  height: '20px',
  fontSize: '9px',
  width: '120px',
}

const agentGridStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '4px',
  padding: '4px',
}

const agentCheckRow: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
  cursor: 'pointer',
  padding: '2px 6px',
  height: '24px',
  minWidth: '70px',
  userSelect: 'none',
  transition: 'background-color 50ms linear',
}

const checkboxStyle: React.CSSProperties = {
  width: '14px',
  height: '14px',
  border: '1px solid',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  transition: 'all 50ms linear',
}

const emptyStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: '100%',
  minHeight: '120px',
}

export { AgentSettingsPanel }
