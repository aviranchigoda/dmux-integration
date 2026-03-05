import React from 'react'
import { useDmuxStore } from '@/stores/dmux-store'
import { PanelShell } from '@/components/layout'
import { Button } from '@/components/common'
import { TmuxSessionPanel } from './TmuxSessionPanel'
import { AgentDashboard } from '@/components/dmux/AgentDashboard'
import { AgentSettingsPanel } from '@/components/dmux/AgentSettingsPanel'
import { HookManagementPanel } from '@/components/dmux/HookManagementPanel'
import { PaneCreationModal } from '@/components/dmux/PaneCreationModal'

// =============================================================================
// AgentSessionPanel — Panel #2, dual-mode container
// Internal tab bar: SESSIONS | AGENTS | SETTINGS | HOOKS
// Preserves TmuxSessionPanel as SESSIONS tab, adds dmux agent management
// =============================================================================

type TabId = 'sessions' | 'agents' | 'settings' | 'hooks'

interface TabDef {
  id: TabId
  label: string
  hotkey: string
}

const TABS: TabDef[] = [
  { id: 'sessions', label: 'SESSIONS', hotkey: 'Ctrl+1' },
  { id: 'agents',   label: 'AGENTS',   hotkey: 'Ctrl+2' },
  { id: 'settings', label: 'SETTINGS', hotkey: 'Ctrl+3' },
  { id: 'hooks',    label: 'HOOKS',    hotkey: 'Ctrl+4' },
]

const TAB_CONTENT: Record<TabId, React.FC> = {
  sessions: TmuxSessionPanel,
  agents: AgentDashboard,
  settings: AgentSettingsPanel,
  hooks: HookManagementPanel,
}

// ─── Main Component ──────────────────────────────────────────────────────────

const AgentSessionPanel: React.FC = () => {
  const [activeTab, setActiveTab] = React.useState<TabId>('sessions')
  const showCreateModal = useDmuxStore((s) => s.showCreateModal)
  const setShowCreateModal = useDmuxStore((s) => s.setShowCreateModal)
  const projects = useDmuxStore((s) => s.projects)
  const activeProjectName = useDmuxStore((s) => s.activeProjectName)
  const selectProject = useDmuxStore((s) => s.selectProject)
  const initialize = useDmuxStore((s) => s.initialize)
  const initialized = useDmuxStore((s) => s.initialized)

  // Initialize store on mount
  React.useEffect(() => {
    if (!initialized) {
      initialize()
    }
  }, [initialized, initialize])

  // Keyboard shortcut handler for tab switching
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey) {
        const num = parseInt(e.key, 10)
        if (num >= 1 && num <= TABS.length) {
          e.preventDefault()
          setActiveTab(TABS[num - 1].id)
        }
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const ContentComponent = TAB_CONTENT[activeTab]

  // If showing the sessions tab, render TmuxSessionPanel directly (it has its own PanelShell)
  if (activeTab === 'sessions') {
    return (
      <div style={outerContainer}>
        <div style={tabBarStyle}>
          {TABS.map((tab) => (
            <button
              key={tab.id}
              style={tab.id === activeTab ? activeTabBtnStyle : tabBtnStyle}
              onClick={() => setActiveTab(tab.id)}
              title={tab.hotkey}
            >
              {tab.label}
            </button>
          ))}
          {projects.length > 1 && (
            <select
              style={projectSelectStyle}
              value={activeProjectName ?? ''}
              onChange={(e) => selectProject(e.target.value)}
            >
              {projects.map((p) => (
                <option key={p.name} value={p.name}>{p.name}</option>
              ))}
            </select>
          )}
        </div>
        <div style={contentArea}>
          <TmuxSessionPanel />
        </div>
      </div>
    )
  }

  // For agent/settings/hooks tabs
  const actions = activeTab === 'agents' ? (
    <Button variant="primary" onClick={() => setShowCreateModal(true)}>
      NEW PANE
    </Button>
  ) : undefined

  return (
    <div style={outerContainer}>
      {/* Internal tab bar */}
      <div style={tabBarStyle}>
        {TABS.map((tab) => (
          <button
            key={tab.id}
            style={tab.id === activeTab ? activeTabBtnStyle : tabBtnStyle}
            onClick={() => setActiveTab(tab.id)}
            title={tab.hotkey}
          >
            {tab.label}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        {projects.length > 1 && (
          <select
            style={projectSelectStyle}
            value={activeProjectName ?? ''}
            onChange={(e) => selectProject(e.target.value)}
          >
            {projects.map((p) => (
              <option key={p.name} value={p.name}>{p.name}</option>
            ))}
          </select>
        )}
        {actions}
      </div>

      {/* Tab content */}
      <div style={contentArea}>
        <ContentComponent />
      </div>

      {/* Pane creation modal */}
      <PaneCreationModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />
    </div>
  )
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const outerContainer: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  fontFamily: 'var(--font-mono)',
}

const tabBarStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  height: '24px',
  minHeight: '24px',
  padding: '0 8px',
  backgroundColor: 'var(--bg-surface)',
  borderBottom: '1px solid var(--border-subtle)',
  gap: '2px',
  userSelect: 'none',
  flexShrink: 0,
}

const tabBtnBase: React.CSSProperties = {
  height: '24px',
  padding: '0 8px',
  fontSize: 'var(--text-xs)',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  border: 'none',
  cursor: 'pointer',
  transition: 'all 50ms linear',
  lineHeight: '24px',
}

const tabBtnStyle: React.CSSProperties = {
  ...tabBtnBase,
  backgroundColor: 'transparent',
  color: 'var(--text-tertiary)',
  borderTop: '2px solid transparent',
}

const activeTabBtnStyle: React.CSSProperties = {
  ...tabBtnBase,
  backgroundColor: 'var(--bg-active)',
  color: 'var(--text-primary)',
  borderTop: '2px solid var(--accent-blue)',
}

const contentArea: React.CSSProperties = {
  flex: 1,
  overflow: 'auto',
  backgroundColor: 'var(--bg-base)',
}

const projectSelectStyle: React.CSSProperties = {
  height: '20px',
  width: '160px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  backgroundColor: 'var(--bg-input)',
  color: 'var(--text-secondary)',
  border: '1px solid var(--border-default)',
  padding: '0 4px',
  marginLeft: 'auto',
}

export { AgentSessionPanel }
