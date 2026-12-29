import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { Download, ExternalLink, FileJson, FileSpreadsheet } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { errorMessage, usageKeys, workspaceApi } from './workspaceApi'
import type { Limits, UsageKey, UsageResponse } from './workspaceApi'
import { Empty, OwnerOnly, Pager, Panel, Refresh, State } from './ui'
import { formatDate, useResource } from './workspaceState'

const labels: Record<UsageKey, string> = {
  team_members: 'Team members',
  knowledge_bases: 'Knowledge bases',
  documents: 'Documents',
  storage_bytes: 'Storage (bytes)',
  monthly_conversations: 'Monthly conversations',
  monthly_ai_operations: 'Monthly AI operations',
}
const number = (n: number) => n.toLocaleString()
export function OrganizationPage() {
  const resource = useResource(workspaceApi.organization)
  const { organizations, selectOrganization } = useAuth()
  const org = resource.data
  return (
    <div className="sf-page">
      <Panel
        title="Workspace details"
        description="Your current organization and membership."
        actions={<Refresh onClick={resource.reload} />}
      >
        <State {...resource}>
          {org && (
            <div className="sf-form">
              <div className="sf-grid">
                <label className="sf-field">
                  Organization name
                  <input value={org.name} readOnly />
                </label>
                <label className="sf-field">
                  Workspace slug
                  <input value={org.slug} readOnly />
                </label>
                <label className="sf-field">
                  Organization ID
                  <input value={org.id} readOnly />
                </label>
                <label className="sf-field">
                  Your role
                  <input value={org.role} readOnly />
                </label>
              </div>
              <label className="sf-field">
                Widget public key
                <input value={org.public_key} readOnly />
              </label>
              <p>
                Organization name and slug are read-only because the API does
                not expose an update endpoint.
              </p>
              <a
                className="sf-link"
                href={'/widget/' + encodeURIComponent(org.public_key)}
                target="_blank"
                rel="noreferrer"
              >
                Open public widget{' '}
                <ExternalLink size={13} style={{ display: 'inline' }} />
              </a>
            </div>
          )}
        </State>
      </Panel>
      <Panel
        title="Switch workspace"
        description="Select an organization you belong to."
      >
        <label className="sf-field">
          Organization
          <select
            value={org?.id ?? ''}
            onChange={(e) => selectOrganization(e.target.value)}
          >
            <option value="" disabled>
              Select workspace
            </option>
            {organizations.map((o) => (
              <option value={o.id} key={o.id}>
                {o.name} · {o.role}
              </option>
            ))}
          </select>
        </label>
      </Panel>
    </div>
  )
}
function UsageEditor({
  response,
  canEdit,
  reload,
}: {
  response: UsageResponse
  canEdit: boolean
  reload: () => void
}) {
  const [values, setValues] = useState<Record<UsageKey, string>>(
    () =>
      Object.fromEntries(
        usageKeys.map((k) => [
          k,
          response.limits[k] === null ? '' : String(response.limits[k]),
        ]),
      ) as Record<UsageKey, string>,
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  async function save(e: FormEvent) {
    e.preventDefault()
    setError('')
    setNotice('')
    const limits = Object.fromEntries(
      usageKeys.map((k) => [
        k,
        values[k].trim() === '' ? null : Number(values[k]),
      ]),
    ) as Limits
    if (
      Object.values(limits).some(
        (v) => v !== null && (!Number.isSafeInteger(v) || v < 0),
      )
    ) {
      setError(
        'Use non-negative whole numbers, or leave a field blank for unlimited.',
      )
      return
    }
    setSaving(true)
    try {
      await workspaceApi.saveLimits(limits)
      setNotice('Limits updated.')
      reload()
    } catch (err) {
      setError(errorMessage(err, 'Unable to update limits.'))
    } finally {
      setSaving(false)
    }
  }
  return (
    <>
      <div className="sf-stats">
        {usageKeys.map((key) => {
          const used = response.usage[key],
            limit = response.limits[key],
            effective =
              used +
              (key === 'monthly_ai_operations'
                ? response.usage.monthly_ai_operations_reserved
                : 0)
          const ratio =
            limit === null
              ? 0
              : limit === 0
                ? effective > 0
                  ? 100
                  : 0
                : (effective / limit) * 100
          return (
            <div className="sf-stat" key={key}>
              <span>{labels[key]}</span>
              <strong>{number(used)}</strong>
              <small>
                {limit === null ? 'Unlimited' : 'of ' + number(limit)}
              </small>
              {limit !== null && (
                <div
                  className="sf-progress"
                  role="meter"
                  aria-label={labels[key]}
                  aria-valuenow={Math.min(100, ratio)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <span
                    style={{ width: Math.min(100, ratio) + '%' }}
                    data-exceeded={effective > limit}
                  />
                </div>
              )}
              {key === 'monthly_ai_operations' && (
                <small>
                  {response.usage.monthly_ai_operations_reserved} reserved
                  operations
                </small>
              )}
            </div>
          )
        })}
      </div>
      {canEdit && (
        <Panel
          title="Configure limits"
          description="Leave a value blank for unlimited. A zero limit prevents new usage."
        >
          <form className="sf-form" onSubmit={save}>
            <div className="sf-grid">
              {usageKeys.map((key) => (
                <label className="sf-field" key={key}>
                  {labels[key]}
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Unlimited"
                    value={values[key]}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, [key]: e.target.value }))
                    }
                  />
                </label>
              ))}
            </div>
            {error && (
              <div role="alert" className="sf-error">
                {error}
              </div>
            )}
            {notice && (
              <div role="status" className="sf-notice">
                {notice}
              </div>
            )}
            <div>
              <button className="sf-button sf-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save limits'}
              </button>
            </div>
          </form>
        </Panel>
      )}
    </>
  )
}
export function UsagePage() {
  const resource = useResource(workspaceApi.usage)
  const { organization, organizations } = useAuth()
  const owner =
    organizations.find((o) => o.id === organization?.id)?.role === 'owner'
  return (
    <div className="sf-page">
      <Panel
        title="Organization usage"
        description={
          resource.data
            ? 'Monthly period starting ' + resource.data.usage.period_start
            : 'Monitor consumption and limits.'
        }
        actions={<Refresh onClick={resource.reload} />}
      >
        <State {...resource}>
          {resource.data && (
            <p>
              Current organization totals and usage for the current monthly
              period.
            </p>
          )}
        </State>
      </Panel>
      {resource.data && (
        <UsageEditor
          response={resource.data}
          canEdit={owner}
          reload={resource.reload}
        />
      )}
    </div>
  )
}
function AuditContent() {
  const [skip, setSkip] = useState(0)
  const [action, setAction] = useState('')
  const [resourceType, setResourceType] = useState('')
  const [filters, setFilters] = useState({ action: '', resourceType: '' })
  const load = useCallback(
    () => workspaceApi.audit(skip, filters.action, filters.resourceType),
    [skip, filters],
  )
  const resource = useResource(load)
  return (
    <div className="sf-page">
      <Panel
        title="Activity history"
        description="Organization security and management events, newest first."
        actions={<Refresh onClick={resource.reload} />}
      >
        <form
          className="sf-toolbar"
          onSubmit={(e) => {
            e.preventDefault()
            setSkip(0)
            setFilters({
              action: action.trim(),
              resourceType: resourceType.trim(),
            })
          }}
        >
          <input
            aria-label="Action"
            placeholder="Exact action"
            maxLength={100}
            value={action}
            onChange={(e) => setAction(e.target.value)}
          />
          <input
            aria-label="Resource type"
            placeholder="Exact resource type"
            maxLength={50}
            value={resourceType}
            onChange={(e) => setResourceType(e.target.value)}
          />
          <button className="sf-button sf-primary">Apply filters</button>
          <button
            type="button"
            className="sf-button"
            onClick={() => {
              setAction('')
              setResourceType('')
              setFilters({ action: '', resourceType: '' })
              setSkip(0)
            }}
          >
            Clear
          </button>
        </form>
        <State {...resource}>
          {resource.data && (
            <>
              {resource.data.length === 0 ? (
                <Empty>No matching audit events.</Empty>
              ) : (
                <div className="sf-table-wrap">
                  <table className="sf-table">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Action</th>
                        <th>Resource</th>
                        <th>Actor</th>
                        <th>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resource.data.map((log) => (
                        <tr key={log.id}>
                          <td>{formatDate(log.created_at)}</td>
                          <td>
                            <span className="sf-pill">{log.action}</span>
                          </td>
                          <td>
                            {log.resource_type}
                            <br />
                            <small>{log.resource_id ?? '—'}</small>
                          </td>
                          <td>{log.actor_id ?? 'System'}</td>
                          <td>
                            {log.details ? (
                              <details>
                                <summary>View details</summary>
                                <pre className="sf-code">
                                  {JSON.stringify(log.details, null, 2)}
                                </pre>
                              </details>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <Pager
                skip={skip}
                count={resource.data.length}
                onChange={setSkip}
              />
            </>
          )}
        </State>
      </Panel>
    </div>
  )
}
export function AuditPage() {
  return (
    <OwnerOnly>
      <AuditContent />
    </OwnerOnly>
  )
}
function ExportContent() {
  const { organization } = useAuth()
  const [busy, setBusy] = useState<'json' | 'csv' | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  async function download(format: 'json' | 'csv') {
    if (!organization || busy) return
    setBusy(format)
    setError('')
    setNotice('')
    try {
      await workspaceApi.exportData(format, organization.slug)
      setNotice('Export prepared; your browser download has been requested.')
    } catch (err) {
      setError(errorMessage(err, 'Unable to download the organization export.'))
    } finally {
      setBusy(null)
    }
  }
  return (
    <div className="sf-page">
      <Panel
        title="Export organization data"
        description="Download an authenticated snapshot of this workspace. Exports include customer records, conversation content and audit events."
      >
        <div className="sf-grid">
          <div className="sf-panel">
            <FileJson size={30} color="var(--sf-primary)" />
            <h3>JSON archive</h3>
            <p>Structured data for backups and integrations.</p>
            <button
              className="sf-button sf-primary"
              disabled={!!busy}
              onClick={() => void download('json')}
            >
              <Download size={16} />
              {busy === 'json' ? 'Preparing…' : 'Download JSON'}
            </button>
          </div>
          <div className="sf-panel">
            <FileSpreadsheet size={30} color="var(--sf-primary)" />
            <h3>CSV archive</h3>
            <p>ZIP containing separate spreadsheet-compatible CSV files.</p>
            <button
              className="sf-button sf-primary"
              disabled={!!busy}
              onClick={() => void download('csv')}
            >
              <Download size={16} />
              {busy === 'csv' ? 'Preparing…' : 'Download CSV ZIP'}
            </button>
          </div>
        </div>
        {error && (
          <div role="alert" className="sf-error">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="sf-notice">
            {notice}
          </div>
        )}
      </Panel>
      <Panel title="Handle exports securely">
        <p>
          Exports contain private customer data. Store them securely and share
          only with authorized people. Document files themselves and integration
          secrets are not part of the export.
        </p>
      </Panel>
    </div>
  )
}
export function ExportPage() {
  return (
    <OwnerOnly>
      <ExportContent />
    </OwnerOnly>
  )
}
