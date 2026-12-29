import { useEffect, useState } from 'react'
import { ChevronDown, LogOut, Menu, Search, Settings, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth/AuthContext'

interface AppHeaderProps {
  title: string
  description?: string
  onMenuClick: () => void
}
const destinations = [
  ['Dashboard', '/dashboard'],
  ['Conversations', '/conversations'],
  ['Customers', '/customers'],
  ['AI Insights', '/ai-insights'],
  ['Knowledge Base', '/knowledge-base'],
  ['AI Settings', '/ai-settings'],
  ['Support Widget', '/widget'],
  ['Team Members', '/team'],
  ['Organization', '/organization'],
  ['Usage & Limits', '/usage'],
  ['Audit Logs', '/audit-logs'],
  ['Webhooks', '/webhooks'],
  ['Analytics', '/analytics'],
  ['Data Export', '/data-export'],
]
export default function AppHeader({
  title,
  description,
  onMenuClick,
}: AppHeaderProps) {
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const { logout, user, organization, organizations } = useAuth()
  const role = organizations.find((o) => o.id === organization?.id)?.role
  const navigate = useNavigate()
  const initials =
    user?.full_name
      .split(/\s+/)
      .slice(0, 2)
      .map((v) => v[0])
      .join('')
      .toUpperCase() || 'U'
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen((v) => !v)
      }
      if (event.key === 'Escape') {
        setSearchOpen(false)
        setAccountMenuOpen(false)
      }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [])
  const matches = destinations.filter(
    ([label, path]) =>
      label.toLowerCase().includes(query.toLowerCase()) &&
      (role === 'owner' ||
        !['/audit-logs', '/webhooks', '/data-export'].includes(path)),
  )
  return (
    <header className="app-header">
      <div className="header-heading">
        <button
          type="button"
          className="header-mobile-menu"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <Menu size={21} />
        </button>
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
      </div>
      <div className="header-actions">
        <button
          type="button"
          className="header-search"
          onClick={() => setSearchOpen(true)}
          aria-label="Find workspace page"
        >
          <Search size={18} />
          <span>Find a page</span>
          <kbd>Ctrl K</kbd>
        </button>
        <button
          type="button"
          className="header-icon-button"
          aria-label="Organization settings"
          onClick={() => navigate('/organization')}
        >
          <Settings size={19} />
        </button>
        <div className="header-divider" />
        <div className="header-account">
          <button
            type="button"
            className="header-user"
            aria-expanded={accountMenuOpen}
            aria-haspopup="true"
            onClick={() => setAccountMenuOpen((v) => !v)}
          >
            <span className="header-user-avatar">{initials}</span>
            <span className="header-user-name">
              {user?.full_name ?? 'Account'}
            </span>
            <ChevronDown size={15} />
          </button>
          {accountMenuOpen && (
            <div className="header-account-menu">
              <button
                type="button"
                className="header-account-menu-item"
                onClick={() => {
                  setAccountMenuOpen(false)
                  navigate('/organization')
                }}
              >
                <Settings size={16} /> Workspace
              </button>
              <button
                type="button"
                className="header-account-menu-item"
                onClick={() => {
                  logout()
                  navigate('/login', { replace: true })
                }}
              >
                <LogOut size={16} /> Log out
              </button>
            </div>
          )}
        </div>
      </div>
      {searchOpen && (
        <div className="sf-search-overlay" onClick={() => setSearchOpen(false)}>
          <section
            className="sf-search-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Find a workspace page"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sf-toolbar">
              <input
                autoFocus
                aria-label="Find a page"
                placeholder="Search workspace pages…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button
                className="sf-button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
              >
                <X size={18} />
              </button>
            </div>
            <div className="sf-search-results">
              {matches.length ? (
                matches.map(([label, path]) => (
                  <button
                    key={path}
                    onClick={() => {
                      setSearchOpen(false)
                      setQuery('')
                      navigate(path)
                    }}
                  >
                    {label}
                  </button>
                ))
              ) : (
                <p>No matching pages.</p>
              )}
            </div>
          </section>
        </div>
      )}
    </header>
  )
}
