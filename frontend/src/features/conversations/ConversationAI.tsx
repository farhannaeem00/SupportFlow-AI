import { useCallback, useState } from 'react'
import axios from 'axios'
import { Sparkles } from 'lucide-react'
import { errorMessage, workspaceApi } from '../workspace/workspaceApi'
import type { Insight } from '../workspace/workspaceApi'
import { State } from '../workspace/ui'
import { formatDate, percent, useResource } from '../workspace/workspaceState'
import api from '../../lib/api'

interface Event {
  id: string
  event_type: string
  old_value: string | null
  new_value: string | null
  created_at: string
}
export default function ConversationAI({
  id,
  onDraft,
  closed,
}: {
  id: string
  onDraft: (text: string) => void
  closed: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  return (
    <section className="sf-conversation-ai">
      <button
        className="sf-button"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
      >
        <Sparkles size={16} /> AI assistant & activity {expanded ? '−' : '+'}
      </button>
      {expanded && <AIContent id={id} onDraft={onDraft} closed={closed} />}
    </section>
  )
}
function AIContent({
  id,
  onDraft,
  closed,
}: {
  id: string
  onDraft: (text: string) => void
  closed: boolean
}) {
  const load = useCallback(async () => {
    try {
      return await workspaceApi.insight(id)
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) return null
      throw err
    }
  }, [id])
  const resource = useResource(load)
  const [generated, setGenerated] = useState<Insight | null>(null)
  const [localDecision, setDecision] = useState<
    'approved' | 'rejected' | 'reviewed' | null
  >(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [activity, setActivity] = useState(false)
  const insight = generated ?? resource.data
  const decision =
    localDecision ??
    (insight?.suggestion_status !== 'pending'
      ? insight?.suggestion_status
      : null)
  async function analyze() {
    setBusy(true)
    setError('')
    try {
      setGenerated(await workspaceApi.analyze(id))
      setDecision(null)
    } catch (err) {
      setError(
        errorMessage(
          err,
          'Analysis failed. Check AI configuration and try again.',
        ),
      )
    } finally {
      setBusy(false)
    }
  }
  async function review(value: 'approved' | 'rejected') {
    setBusy(true)
    setError('')
    try {
      await workspaceApi.review(id, value)
      setDecision(value)
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409)
        setDecision('reviewed')
      setError(errorMessage(err, 'Unable to review suggestion.'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="sf-form sf-ai-content">
      <div className="sf-actions">
        <button
          className="sf-button sf-primary"
          disabled={busy || resource.loading}
          onClick={() => void analyze()}
        >
          {busy
            ? 'Working…'
            : insight
              ? 'Reanalyze conversation'
              : 'Analyze conversation'}
        </button>
        <button className="sf-button" onClick={() => setActivity((v) => !v)}>
          {activity ? 'Hide activity' : 'Show activity'}
        </button>
      </div>
      {error && (
        <div className="sf-error" role="alert">
          {error}
        </div>
      )}
      <State
        loading={resource.loading && !generated}
        error={generated ? '' : resource.error}
        reload={resource.reload}
      >
        {insight ? (
          <>
            <div className="sf-toolbar">
              <span className="sf-pill">{insight.intent}</span>
              <span className="sf-pill">{insight.sentiment}</span>
              <span className="sf-pill" data-status={insight.priority}>
                {insight.priority}
              </span>
              <span className="sf-pill">
                {percent(insight.confidence)} confidence
              </span>
              {insight.requires_human && (
                <span className="sf-pill" data-status="urgent">
                  Human review needed
                </span>
              )}
            </div>
            <p>{insight.reasoning}</p>
            <small className="sf-muted">
              Analyzed {formatDate(insight.analyzed_at)}
            </small>
            {insight.suggested_reply && (
              <>
                <h3>Suggested reply</h3>
                <pre className="sf-code">{insight.suggested_reply}</pre>
                {insight.suggested_reply_sources?.length > 0 && (
                  <details>
                    <summary>
                      Knowledge sources (
                      {insight.suggested_reply_sources.length})
                    </summary>
                    <ul>
                      {insight.suggested_reply_sources.map((source, i) => (
                        <li
                          key={
                            source.document_id +
                            '-' +
                            source.chunk_index +
                            '-' +
                            i
                          }
                        >
                          {source.filename} · chunk {source.chunk_index}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                <p className="sf-muted">
                  Check facts and policy before sending. Approval records a
                  review; it does not send a reply.
                </p>
                {decision && (
                  <div role="status" className="sf-notice">
                    {decision === 'reviewed'
                      ? 'This suggestion was already reviewed; reanalyze to generate a new suggestion.'
                      : 'Suggestion ' + decision + '.'}
                  </div>
                )}
                <div className="sf-actions">
                  <button
                    className="sf-button"
                    disabled={busy || !!decision}
                    onClick={() => void review('approved')}
                  >
                    Approve
                  </button>
                  <button
                    className="sf-button sf-danger"
                    disabled={busy || !!decision}
                    onClick={() => void review('rejected')}
                  >
                    Reject
                  </button>
                  <button
                    className="sf-button sf-primary"
                    disabled={busy || decision !== 'approved' || closed}
                    onClick={() => onDraft(insight.suggested_reply!)}
                  >
                    Use approved draft
                  </button>
                </div>
              </>
            )}
          </>
        ) : (
          <p className="sf-muted">
            No analysis yet. Analyze the conversation to create AI insights.
          </p>
        )}
      </State>
      {activity && <Activity id={id} />}
    </div>
  )
}
function Activity({ id }: { id: string }) {
  const load = useCallback(
    () =>
      api
        .get<
          Event[]
        >('/conversations/' + id + '/events', { params: { skip: 0, limit: 100 } })
        .then((r) => r.data),
    [id],
  )
  const resource = useResource(load)
  return (
    <State {...resource}>
      {resource.data && (
        <>
          <h3>Conversation activity (up to 100 events)</h3>
          {resource.data.length ? (
            <ul className="sf-activity-list">
              {resource.data.map((event) => (
                <li key={event.id}>
                  <strong>{event.event_type.replaceAll('_', ' ')}</strong>{' '}
                  {event.old_value && event.old_value + ' → '}
                  {event.new_value ?? ''}
                  <br />
                  <small>{formatDate(event.created_at)}</small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="sf-muted">No activity yet.</p>
          )}
        </>
      )}
    </State>
  )
}
