import type { ReactNode } from 'react'
import { AlertCircle, LoaderCircle, RefreshCw } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import './Workspace.css'

export function OwnerOnly({ children }: { children: ReactNode }) {
  const { organization, organizations } = useAuth()
  const role = organizations.find((o) => o.id === organization?.id)?.role
  return role === 'owner' ? (
    children
  ) : (
    <Panel title="Owner access required">
      <p>Only organization owners can access this section.</p>
    </Panel>
  )
}
export function Panel({
  title,
  description,
  actions,
  children,
}: {
  title?: string
  description?: string
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="sf-panel">
      {(title || actions) && (
        <div className="sf-panel-heading">
          <div>
            {title && <h2>{title}</h2>}
            {description && <p>{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}
export function State({
  loading,
  error,
  reload,
  children,
}: {
  loading: boolean
  error: string
  reload?: () => void
  children: ReactNode
}) {
  if (loading)
    return (
      <div className="sf-state" role="status">
        <LoaderCircle className="sf-spin" size={22} /> Loading…
      </div>
    )
  if (error)
    return (
      <div className="sf-error" role="alert">
        <AlertCircle size={18} />
        <span>{error}</span>
        {reload && (
          <button className="sf-button" onClick={reload}>
            Retry
          </button>
        )}
      </div>
    )
  return <>{children}</>
}
export function Refresh({ onClick }: { onClick: () => void }) {
  return (
    <button className="sf-button" onClick={onClick}>
      <RefreshCw size={15} /> Refresh
    </button>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="sf-state">{children}</div>
}
export function Stats({
  items,
}: {
  items: { label: string; value: ReactNode; note?: string }[]
}) {
  return (
    <div className="sf-stats">
      {items.map((item) => (
        <div className="sf-stat" key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
          {item.note && <small>{item.note}</small>}
        </div>
      ))}
    </div>
  )
}
export function Pager({
  skip,
  count,
  onChange,
  size = 50,
}: {
  skip: number
  count: number
  onChange: (skip: number) => void
  size?: number
}) {
  return (
    <div className="sf-pager">
      <button
        className="sf-button"
        disabled={!skip}
        onClick={() => onChange(Math.max(0, skip - size))}
      >
        Previous
      </button>
      <span>
        {count ? skip + 1 : 0}–{skip + count} records
      </span>
      <button
        className="sf-button"
        disabled={count < size}
        onClick={() => onChange(skip + size)}
      >
        Next
      </button>
    </div>
  )
}
