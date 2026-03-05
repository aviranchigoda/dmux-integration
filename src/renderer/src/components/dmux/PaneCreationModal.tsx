import React from 'react'
import { Modal } from '@/components/common/Modal'
import { Input } from '@/components/common/Input'
import { Button } from '@/components/common/Button'
import { useDmuxStore } from '@/stores/dmux-store'
import type { AgentId, PaneType } from '@/stores/dmux-store'
import { AGENT_IDS, AGENT_COLORS } from '@/utils/agent-colors'

// =============================================================================
// PaneCreationModal — Multi-section form for creating new agent panes
// Agent selection grid, pane type radio, task prompt, project selector
// =============================================================================

interface PaneCreationModalProps {
  isOpen: boolean
  onClose: () => void
}

const PaneCreationModal: React.FC<PaneCreationModalProps> = ({ isOpen, onClose }) => {
  const [selectedAgent, setSelectedAgent] = React.useState<AgentId | null>(null)
  const [paneType, setPaneType] = React.useState<PaneType>('worktree')
  const [prompt, setPrompt] = React.useState('')
  const [loading, setLoading] = React.useState(false)

  const createPane = useDmuxStore((s) => s.createPane)
  const projects = useDmuxStore((s) => s.projects)
  const activeProjectName = useDmuxStore((s) => s.activeProjectName)
  const [selectedProject, setSelectedProject] = React.useState(activeProjectName ?? '')

  // Sync selected project when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setSelectedProject(activeProjectName ?? projects[0]?.name ?? '')
    }
  }, [isOpen, activeProjectName, projects])

  const canCreate = selectedAgent !== null && prompt.trim().length > 0

  const handleCreate = async () => {
    if (!canCreate || !selectedAgent) return
    setLoading(true)
    try {
      await createPane({
        agent: selectedAgent,
        prompt: prompt.trim(),
        type: paneType,
        projectName: selectedProject || undefined,
      })
      // Reset form
      setSelectedAgent(null)
      setPaneType('worktree')
      setPrompt('')
      onClose()
    } finally {
      setLoading(false)
    }
  }

  const footer = (
    <>
      <Button variant="ghost" onClick={onClose}>CANCEL</Button>
      <Button variant="primary" disabled={!canCreate} loading={loading} onClick={handleCreate}>CREATE</Button>
    </>
  )

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="NEW AGENT PANE" footer={footer}>
      {/* ─── Agent Selection ─── */}
      <div style={sectionStyle}>
        <span style={sectionLabelStyle}>AGENT SELECTION</span>
        <div style={agentGridStyle}>
          {AGENT_IDS.map((agentId) => {
            const color = AGENT_COLORS[agentId]
            const isSelected = selectedAgent === agentId
            return (
              <button
                key={agentId}
                style={{
                  ...agentBtnStyle,
                  borderColor: isSelected ? 'var(--accent-cyan)' : 'var(--border-subtle)',
                  backgroundColor: isSelected ? 'var(--accent-dim-blue)' : 'transparent',
                }}
                onClick={() => setSelectedAgent(agentId)}
                title={color.description}
              >
                <span style={{ color: color.primary, fontSize: '8px' }}>{'\u25CF'}</span>
                <span style={{ color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                  {color.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ─── Pane Type ─── */}
      <div style={sectionStyle}>
        <span style={sectionLabelStyle}>PANE TYPE</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <div
            style={{
              ...radioRowStyle,
              borderLeft: paneType === 'worktree' ? '2px solid var(--accent-blue)' : '2px solid transparent',
              backgroundColor: paneType === 'worktree' ? 'var(--bg-active)' : 'transparent',
            }}
            onClick={() => setPaneType('worktree')}
          >
            <span style={{ color: paneType === 'worktree' ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
              WORKTREE
            </span>
            <span style={radioDescStyle}>isolated git branch</span>
          </div>
          <div
            style={{
              ...radioRowStyle,
              borderLeft: paneType === 'shell' ? '2px solid var(--accent-blue)' : '2px solid transparent',
              backgroundColor: paneType === 'shell' ? 'var(--bg-active)' : 'transparent',
            }}
            onClick={() => setPaneType('shell')}
          >
            <span style={{ color: paneType === 'shell' ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
              SHELL
            </span>
            <span style={radioDescStyle}>plain tmux pane</span>
          </div>
        </div>
      </div>

      {/* ─── Task Prompt ─── */}
      <div style={sectionStyle}>
        <Input
          label="TASK PROMPT"
          placeholder="Describe the task for this agent"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          autoFocus
          onKeyDown={(e) => { if (e.key === 'Enter' && canCreate) handleCreate() }}
        />
      </div>

      {/* ─── Project (if multiple) ─── */}
      {projects.length > 1 && (
        <div style={sectionStyle}>
          <span style={sectionLabelStyle}>PROJECT</span>
          <select
            style={projectSelectStyle}
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
          >
            {projects.map((p) => (
              <option key={p.name} value={p.name}>{p.name}</option>
            ))}
          </select>
        </div>
      )}
    </Modal>
  )
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const sectionStyle: React.CSSProperties = {
  marginBottom: '12px',
}

const sectionLabelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 'var(--text-xs)',
  fontFamily: 'var(--font-mono)',
  color: 'var(--text-secondary)',
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  marginBottom: '6px',
}

const agentGridStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '4px',
}

const agentBtnStyle: React.CSSProperties = {
  width: '72px',
  height: '28px',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '4px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  border: '1px solid',
  cursor: 'pointer',
  transition: 'all 50ms linear',
}

const radioRowStyle: React.CSSProperties = {
  height: '24px',
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  padding: '0 8px',
  fontSize: 'var(--text-xs)',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  cursor: 'pointer',
  transition: 'all 50ms linear',
}

const radioDescStyle: React.CSSProperties = {
  color: 'var(--text-ghost)',
  fontSize: '9px',
  fontStyle: 'normal',
  textTransform: 'lowercase',
  letterSpacing: '0',
}

const projectSelectStyle: React.CSSProperties = {
  height: '24px',
  width: '100%',
  fontSize: 'var(--text-base)',
  fontFamily: 'var(--font-mono)',
  backgroundColor: 'var(--bg-input)',
  color: 'var(--text-primary)',
  border: '1px solid var(--border-default)',
  padding: '0 8px',
  outline: 'none',
}

export { PaneCreationModal }
export type { PaneCreationModalProps }
