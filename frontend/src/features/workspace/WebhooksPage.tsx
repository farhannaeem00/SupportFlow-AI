import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { Copy, Plus } from 'lucide-react'
import { errorMessage, events, workspaceApi } from './workspaceApi'
import type { Webhook, WebhookInput } from './workspaceApi'
import { Empty, OwnerOnly, Pager, Panel, Refresh, State } from './ui'
import { formatDate, useResource } from './workspaceState'

function Deliveries({ endpoint }: { endpoint: Webhook }) {
  const [skip, setSkip] = useState(0)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const load = useCallback(
    () => workspaceApi.deliveries(endpoint.id, skip, status),
    [endpoint.id, skip, status],
  )
  const resource = useResource(load)
  async function retry(id: string) {
    setBusy(id)
    setError('')
    try {
      await workspaceApi.retry(id)
      resource.reload()
    } catch (err) {
      setError(errorMessage(err, 'Unable to queue retry.'))
    } finally {
      setBusy('')
    }
  }
  return (
    <Panel
      title={'Delivery history · ' + endpoint.name}
      actions={<Refresh onClick={resource.reload} />}
    >
      <div className="sf-toolbar">
        <label className="sf-field">
          Status
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setSkip(0)
            }}
          >
            {[
              '',
              'pending',
              'processing',
              'retrying',
              'delivered',
              'failed',
            ].map((s) => (
              <option value={s} key={s}>
                {s || 'All statuses'}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && (
        <div className="sf-error" role="alert">
          {error}
        </div>
      )}
      <State {...resource}>
        {resource.data && (
          <>
            {resource.data.length ? (
              <div className="sf-table-wrap">
                <table className="sf-table">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th>Status</th>
                      <th>Attempts</th>
                      <th>Response</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resource.data.map((d) => (
                      <tr key={d.id}>
                        <td>
                          {d.event_type}
                          <br />
                          <small>{formatDate(d.created_at)}</small>
                        </td>
                        <td>
                          <span className="sf-pill" data-status={d.status}>
                            {d.status}
                          </span>
                        </td>
                        <td>
                          {d.attempt_count}/{d.max_attempts}
                        </td>
                        <td>
                          {d.response_status ?? '—'}
                          <br />
                          {d.last_error && <small>{d.last_error}</small>}
                          {d.next_attempt_at && (
                            <small>Next: {formatDate(d.next_attempt_at)}</small>
                          )}
                        </td>
                        <td>
                          <details>
                            <summary>Payload & response</summary>
                            <pre className="sf-code">
                              {JSON.stringify(d.payload, null, 2)}
                            </pre>
                            {d.response_body && (
                              <pre className="sf-code">{d.response_body}</pre>
                            )}
                          </details>
                          {d.status === 'failed' && (
                            <button
                              className="sf-button"
                              disabled={!!busy}
                              onClick={() => void retry(d.id)}
                            >
                              {busy === d.id ? 'Queuing…' : 'Retry'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>No matching deliveries.</Empty>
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
  )
}
function WebhookForm({
  initial,
  onSave,
  onCancel,
  busy,
}: {
  initial: Webhook | null
  onSave: (data: WebhookInput) => Promise<void>
  onCancel: () => void
  busy: boolean
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [url, setUrl] = useState(initial?.url ?? '')
  const [subscriptions, setSubscriptions] = useState<string[]>(
    initial?.subscribed_events ?? [],
  )
  return (
    <Panel
      title={initial ? 'Edit endpoint' : 'New endpoint'}
      description="Subscribe an HTTPS destination to workspace events."
    >
      <form
        className="sf-form"
        onSubmit={(e: FormEvent) => {
          e.preventDefault()
          void onSave({
            name: name.trim(),
            url: url.trim(),
            subscribed_events: subscriptions,
          })
        }}
      >
        <label className="sf-field">
          Name
          <input
            required
            minLength={2}
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="sf-field">
          Destination URL
          <input
            required
            type="url"
            maxLength={2048}
            placeholder="https://example.com/webhook"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <small>
            The backend validates the destination and rejects unsafe URLs.
          </small>
        </label>
        <fieldset className="sf-checks">
          <legend>Event subscriptions</legend>
          {events.map((event) => (
            <label key={event}>
              <input
                type="checkbox"
                checked={subscriptions.includes(event)}
                onChange={(e) =>
                  setSubscriptions((current) =>
                    e.target.checked
                      ? [...current, event]
                      : current.filter((v) => v !== event),
                  )
                }
              />
              {event}
            </label>
          ))}
        </fieldset>
        <div className="sf-actions">
          <button
            className="sf-button sf-primary"
            disabled={busy || !subscriptions.length || name.trim().length < 2}
          >
            {busy ? 'Saving…' : 'Save endpoint'}
          </button>
          <button
            type="button"
            className="sf-button"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </button>
        </div>
      </form>
    </Panel>
  )
}
function WebhooksContent() {
  const resource = useResource(workspaceApi.webhooks)
  const [editing, setEditing] = useState<Webhook | null | undefined>(undefined)
  const [selected, setSelected] = useState<Webhook | null>(null)
  const [secret, setSecret] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  async function perform(task: () => Promise<void>) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await task()
      resource.reload()
    } catch (err) {
      setError(errorMessage(err, 'Webhook operation failed.'))
    } finally {
      setBusy(false)
    }
  }
  async function save(input: WebhookInput) {
    await perform(async () => {
      if (editing) {
        const updated = await workspaceApi.updateWebhook(editing.id, input)
        if (selected?.id === updated.id) setSelected(updated)
        setNotice('Endpoint updated.')
      } else {
        const response = await workspaceApi.createWebhook(input)
        setSecret(response.signing_secret)
        setNotice('Endpoint created.')
      }
      setEditing(undefined)
    })
  }
  return (
    <div className="sf-page">
      <Panel
        title="Webhook endpoints"
        description="Manage signed outbound notifications for your integrations."
        actions={
          <div className="sf-actions">
            <Refresh onClick={resource.reload} />
            <button
              className="sf-button sf-primary"
              disabled={busy || !!secret}
              onClick={() => setEditing(null)}
            >
              <Plus size={16} /> New endpoint
            </button>
          </div>
        }
      >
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
        {secret && (
          <div className="sf-secret">
            <strong>Signing secret — shown only once</strong>
            <p>
              Save this securely before dismissing. It will not be displayed
              again.
            </p>
            <code className="sf-code">{secret}</code>
            <div className="sf-actions">
              <button
                className="sf-button"
                onClick={() =>
                  void navigator.clipboard
                    .writeText(secret)
                    .then(() => setNotice('Secret copied.'))
                    .catch(() =>
                      setError(
                        'Copy failed. Select and copy the secret manually.',
                      ),
                    )
                }
              >
                <Copy size={15} /> Copy secret
              </button>
              <button className="sf-button" onClick={() => setSecret('')}>
                Dismiss secret
              </button>
            </div>
          </div>
        )}
        <State {...resource}>
          {resource.data &&
            (resource.data.length ? (
              <div className="sf-table-wrap">
                <table className="sf-table">
                  <thead>
                    <tr>
                      <th>Endpoint</th>
                      <th>Events</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resource.data.map((hook) => (
                      <tr key={hook.id}>
                        <td>
                          <strong>{hook.name}</strong>
                          <br />
                          <small>{hook.url}</small>
                        </td>
                        <td>
                          {hook.subscribed_events.map((event) => (
                            <div key={event}>{event}</div>
                          ))}
                        </td>
                        <td>
                          <span className="sf-pill">
                            {hook.is_active ? 'Active' : 'Paused'}
                          </span>
                        </td>
                        <td>
                          <div className="sf-actions">
                            <button
                              className="sf-button"
                              onClick={() => setSelected(hook)}
                            >
                              Deliveries
                            </button>
                            <button
                              className="sf-button"
                              disabled={busy}
                              onClick={() => setEditing(hook)}
                            >
                              Edit
                            </button>
                            <button
                              className="sf-button"
                              disabled={busy}
                              onClick={() =>
                                void perform(async () => {
                                  await workspaceApi.updateWebhook(hook.id, {
                                    is_active: !hook.is_active,
                                  })
                                })
                              }
                            >
                              {hook.is_active ? 'Pause' : 'Activate'}
                            </button>
                            <button
                              className="sf-button"
                              disabled={busy || !!secret}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    'Rotate signing secret? Update your receiving service with the new secret.',
                                  )
                                )
                                  void perform(async () => {
                                    setSecret(
                                      (await workspaceApi.rotateSecret(hook.id))
                                        .signing_secret,
                                    )
                                  })
                              }}
                            >
                              Rotate secret
                            </button>
                            <button
                              className="sf-button sf-danger"
                              disabled={busy}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    'Delete this endpoint and its delivery history?',
                                  )
                                )
                                  void perform(async () => {
                                    await workspaceApi.deleteWebhook(hook.id)
                                    if (selected?.id === hook.id)
                                      setSelected(null)
                                    if (editing?.id === hook.id)
                                      setEditing(undefined)
                                  })
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>No webhook endpoints yet.</Empty>
            ))}
        </State>
      </Panel>
      {editing !== undefined && (
        <WebhookForm
          key={editing?.id ?? 'new'}
          initial={editing}
          onSave={save}
          onCancel={() => setEditing(undefined)}
          busy={busy}
        />
      )}
      {selected && <Deliveries key={selected.id} endpoint={selected} />}
    </div>
  )
}
export default function WebhooksPage() {
  return (
    <OwnerOnly>
      <WebhooksContent />
    </OwnerOnly>
  )
}
