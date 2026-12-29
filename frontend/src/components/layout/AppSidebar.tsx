
import {
  Activity,
  BarChart3,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Code2,
  Download,
  LayoutDashboard,
  MessageSquare,
  Users,
  Webhook,
  X,
  Building2,
  Sparkles,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../features/auth/AuthContext'

interface AppSidebarProps {
  collapsed: boolean
  mobileOpen: boolean
  onToggle: () => void
  onClose: () => void
}

const navigationGroups = [
  {
    label: 'WORKSPACE',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { label: 'Conversations', path: '/conversations', icon: MessageSquare },
      { label: 'Customers', path: '/customers', icon: Users },
      { label: 'AI Insights', path: '/ai-insights', icon: Sparkles },
    ],
  },
  {
    label: 'KNOWLEDGE & AI',
    items: [
      { label: 'Knowledge Base', path: '/knowledge-base', icon: BookOpen },
      { label: 'AI Settings', path: '/ai-settings', icon: Bot },
      { label: 'Support Widget', path: '/widget', icon: Code2 },
    ],
  },
  {
    label: 'MANAGEMENT',
    items: [
      { label: 'Team Members', path: '/team', icon: Users },
      { label: 'Organization', path: '/organization', icon: Building2 },
      { label: 'Usage & Limits', path: '/usage', icon: Activity },
      { label: 'Audit Logs', path: '/audit-logs', icon: ClipboardList },
      { label: 'Webhooks', path: '/webhooks', icon: Webhook },
      { label: 'Analytics', path: '/analytics', icon: BarChart3 },
      { label: 'Data Export', path: '/data-export', icon: Download },
    ],
  },
]

export default function AppSidebar({
  collapsed,
  mobileOpen,
  onToggle,
  onClose,
}: AppSidebarProps) {
  const { user, organization, organizations, selectOrganization } = useAuth()
  const role = organizations.find(item => item.id === organization?.id)?.role
  const initials = user?.full_name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'U'
  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className="sidebar-backdrop"
          onClick={onClose}
        />
      )}

      <aside
        className={[
          'app-sidebar',
          collapsed ? 'app-sidebar--collapsed' : '',
          mobileOpen ? 'app-sidebar--mobile-open' : '',
        ].join(' ')}
      >
        <div className="sidebar-brand">
          <div className="brand-mark">
            <Bot size={23} strokeWidth={2.2} />
          </div>

          {!collapsed && (
            <div className="brand-copy">
              <span className="brand-name">SupportFlow</span>
              <span className="brand-label">AI WORKSPACE</span>
            </div>
          )}

          <button
            type="button"
            className="sidebar-mobile-close"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-organization">
          <div className="organization-avatar">{organization?.name[0]?.toUpperCase() ?? 'S'}</div>
          {!collapsed && (
            <div className="organization-copy">
              <select aria-label="Switch organization" className="sidebar-org-select" value={organization?.id ?? ''} onChange={event => { selectOrganization(event.target.value); onClose() }}>
                <option value="" disabled>Select workspace</option>
                {organizations.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              <span className="organization-plan">{role ?? 'Workspace'}</span>
            </div>
          )}
        </div>

        <nav className="sidebar-navigation">
          {navigationGroups.map((group) => (
            <section className="navigation-group" key={group.label}>
              {!collapsed && (
                <p className="navigation-group-label">{group.label}</p>
              )}

              {group.items.filter(item => role === "owner" || !["/audit-logs", "/webhooks", "/data-export"].includes(item.path)).map((item) => {
                const Icon = item.icon

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/dashboard'}
                    title={collapsed ? item.label : undefined}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`
                    }
                  >
                    <Icon size={19} strokeWidth={1.8} />
                    {!collapsed && <span>{item.label}</span>}
                  </NavLink>
                )
              })}
            </section>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-profile">
            <div className="profile-avatar">{initials}</div>
            {!collapsed && (
              <div className="profile-copy">
                <strong>{user?.full_name ?? "Account"}</strong>
                <span>{role ?? "Member"}</span>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          className="sidebar-collapse-button"
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
        </button>
      </aside>
    </>
  )
}
