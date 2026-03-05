import React from 'react'
import type { DmuxPane } from '@/stores/dmux-store'
import { useDmuxStore } from '@/stores/dmux-store'

// =============================================================================
// KebabMenu — Dropdown actions menu triggered by ⋮
// Absolute-positioned below trigger, hub-entrance/exit animations
// Outside-click dismiss, keyboard shortcut labels
// =============================================================================

interface KebabMenuProps {
  pane: DmuxPane
}

interface MenuItem {
  label: string
  shortcut: string
  color?: string
  dividerBefore?: boolean
  action: () => void
  visible?: boolean
}

const KebabMenu: React.FC<KebabMenuProps> = ({ pane }) => {
  const [open, setOpen] = React.useState(false)
  const menuRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)

  const startMerge = useDmuxStore((s) => s.startMerge)
  const duplicatePane = useDmuxStore((s) => s.duplicatePane)
  const closePane = useDmuxStore((s) => s.closePane)
  const toggleAutopilot = useDmuxStore((s) => s.toggleAutopilot)

  // Outside click handler
  React.useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (
        menuRef.current && !menuRef.current.contains(e.target as Node) &&
        triggerRef.current && !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  // Escape to close
  React.useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open])

  const items: MenuItem[] = [
    { label: 'VIEW', shortcut: 'Alt+V', action: () => { /* TODO: jump to tmux pane */ } },
    { label: 'MERGE', shortcut: 'Alt+M', action: () => startMerge(pane.id), visible: pane.type === 'worktree' },
    { label: 'RENAME', shortcut: 'Alt+R', action: () => { /* TODO: rename modal */ } },
    { label: 'DUPLICATE', shortcut: 'Alt+D', action: () => duplicatePane(pane.id) },
    { label: 'COPY PATH', shortcut: 'Alt+C', action: () => { if (pane.worktreePath) navigator.clipboard.writeText(pane.worktreePath) }, visible: pane.worktreePath !== null },
    { label: 'TOGGLE AUTOPILOT', shortcut: 'Alt+A', action: () => toggleAutopilot(pane.id) },
    { label: 'CLOSE', shortcut: 'Ctrl+Alt+W', color: 'var(--accent-red)', dividerBefore: true, action: () => closePane(pane.id) },
  ]

  const visibleItems = items.filter((item) => item.visible !== false)

  return (
    <div style={containerStyle}>
      <button
        ref={triggerRef}
        style={triggerStyle}
        onClick={(e) => { e.stopPropagation(); setOpen(!open) }}
        title="Actions"
      >
        {'\u22EE'}
      </button>

      {open && (
        <div
          ref={menuRef}
          style={menuStyle}
          onClick={(e) => e.stopPropagation()}
        >
          {visibleItems.map((item, idx) => (
            <React.Fragment key={item.label}>
              {item.dividerBefore && (
                <div style={dividerStyle} />
              )}
              <MenuRow
                label={item.label}
                shortcut={item.shortcut}
                color={item.color}
                onClick={() => { item.action(); setOpen(false) }}
              />
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── MenuRow ─────────────────────────────────────────────────────────────────

interface MenuRowProps {
  label: string
  shortcut: string
  color?: string
  onClick: () => void
}

const MenuRow: React.FC<MenuRowProps> = ({ label, shortcut, color, onClick }) => {
  const [hovered, setHovered] = React.useState(false)

  return (
    <div
      style={{
        ...menuRowStyle,
        backgroundColor: hovered ? 'var(--bg-hover)' : 'transparent',
        color: color || 'var(--text-primary)',
      }}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <span>{label}</span>
      <span style={shortcutStyle}>{shortcut}</span>
    </div>
  )
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const containerStyle: React.CSSProperties = {
  position: 'relative',
  display: 'inline-flex',
}

const triggerStyle: React.CSSProperties = {
  width: '20px',
  height: '20px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '14px',
  fontFamily: 'var(--font-mono)',
  backgroundColor: 'transparent',
  color: 'var(--text-tertiary)',
  border: 'none',
  cursor: 'pointer',
  lineHeight: '1',
}

const menuStyle: React.CSSProperties = {
  position: 'absolute',
  top: '100%',
  right: 0,
  zIndex: 100,
  minWidth: '200px',
  backgroundColor: 'var(--bg-raised)',
  border: '1px solid var(--border-strong)',
  padding: '2px 0',
  animation: 'hub-entrance 200ms linear',
}

const menuRowStyle: React.CSSProperties = {
  height: '24px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '0 8px',
  fontSize: '9px',
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  cursor: 'pointer',
  transition: 'background-color 50ms linear',
}

const shortcutStyle: React.CSSProperties = {
  color: 'var(--text-ghost)',
  fontSize: '8px',
  fontFamily: 'var(--font-mono)',
  marginLeft: '16px',
}

const dividerStyle: React.CSSProperties = {
  height: '1px',
  backgroundColor: 'var(--border-default)',
  margin: '2px 8px',
}

export { KebabMenu }
export type { KebabMenuProps }
