import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAuth } from '../auth/AuthContext'
import { workspaceApi } from './workspaceApi'
import type { Distribution } from './workspaceApi'
import { Empty, Panel, Refresh, State, Stats } from './ui'
import { formatDate, percent, useResource } from './workspaceState'
import type { Conversation } from '../conversations/types'

function Breakdown({ rows }: { rows: Distribution[] }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0)
  if (!total) return <Empty>No data available yet.</Empty>
  return (
    <div className="sf-breakdown">
      {rows.map((row) => (
        <div key={row.name}>
          <div className="sf-breakdown-row">
            <span>{row.name.replaceAll('_', ' ')}</span>
            <strong>{row.count.toLocaleString()}</strong>
          </div>
          <div className="sf-progress">
            <span style={{ width: (row.count / total) * 100 + '%' }} />
          </div>
        </div>
      ))}
    </div>
  )
}
export function AIInsightsPage() {
  const analytics = useResource(workspaceApi.analytics)
  const queue = useResource(workspaceApi.escalations)
  const a = analytics.data
  return (
    <div className="sf-page">
      <Panel
        title="AI review overview"
        description="Conversation analysis and suggested reply review."
        actions={<Refresh onClick={analytics.reload} />}
      >
        <State {...analytics}>
          {a && (
            <Stats
              items={[
                { label: 'Analyzed conversations', value: a.total_analyzed },
                { label: 'Human escalation flags', value: a.escalated_count },
                {
                  label: 'Average confidence',
                  value: a.total_analyzed ? percent(a.average_confidence) : '—',
                },
                { label: 'Pending suggestions', value: a.pending_suggestions },
                {
                  label: 'Approved suggestions',
                  value: a.approved_suggestions,
                },
                {
                  label: 'Rejected suggestions',
                  value: a.rejected_suggestions,
                },
              ]}
            />
          )}
        </State>
      </Panel>
      <Panel
        title="Escalation queue"
        description="Unresolved conversations requiring human attention. Up to 100 prioritized results."
        actions={<Refresh onClick={queue.reload} />}
      >
        <State {...queue}>
          {queue.data &&
            (queue.data.length ? (
              <div className="sf-table-wrap">
                <table className="sf-table">
                  <thead>
                    <tr>
                      <th>Conversation</th>
                      <th>Priority</th>
                      <th>Sentiment / intent</th>
                      <th>Confidence</th>
                      <th>Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {queue.data.map((item) => (
                      <tr key={item.conversation_id}>
                        <td>
                          <Link
                            className="sf-link"
                            to={
                              '/conversations?id=' +
                              encodeURIComponent(item.conversation_id)
                            }
                          >
                            {item.subject}
                          </Link>
                          <br />
                          <small>{formatDate(item.created_at)}</small>
                        </td>
                        <td>
                          <span className="sf-pill" data-status={item.priority}>
                            {item.priority}
                          </span>
                        </td>
                        <td>
                          {item.sentiment}
                          <br />
                          {item.intent}
                        </td>
                        <td>{percent(item.confidence)}</td>
                        <td>{item.reasoning}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>No conversations currently require escalation.</Empty>
            ))}
        </State>
      </Panel>
      <div className="sf-grid">
        <Panel title="Intent distribution">
          <State {...analytics}>
            {a && <Breakdown rows={a.intent_distribution} />}
          </State>
        </Panel>
        <Panel title="Sentiment distribution">
          <State {...analytics}>
            {a && <Breakdown rows={a.sentiment_distribution} />}
          </State>
        </Panel>
      </div>
    </div>
  )
}
function recentActivity(items: Conversation[]) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - 6 + index)
    const end = new Date(date)
    end.setDate(end.getDate() + 1)
    return {
      day: date.toLocaleDateString(undefined, { weekday: 'short' }),
      conversations: items.filter((i) => {
        const created = new Date(i.created_at)
        return created >= date && created < end
      }).length,
    }
  })
  return days
}
function RecentActivity({ items }: { items: Conversation[] }) {
  const data = recentActivity(items)
  return (
    <>
      <p className="sf-muted">
        New conversations by creation date, based on {items.length} recent{' '}
        {items.length === 1 ? 'record' : 'records'} returned by the API (maximum 100).
      </p>
      <div className="sf-chart">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <CartesianGrid
              vertical={false}
              stroke="#eeeef5"
              strokeDasharray="4 4"
            />
            <XAxis dataKey="day" tickLine={false} />
            <YAxis allowDecimals={false} tickLine={false} />
            <Tooltip />
            <Area
              dataKey="conversations"
              name="Conversations"
              stroke="#6954e8"
              fill="#e8e1ff"
              strokeWidth={2}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </>
  )
}
export function AnalyticsPage() {
  const analytics = useResource(workspaceApi.analytics)
  const recent = useResource(workspaceApi.recent)
  return (
    <div className="sf-page">
      <Panel
        title="AI performance"
        description="Organization-wide analysis statistics."
        actions={<Refresh onClick={analytics.reload} />}
      >
        <State {...analytics}>
          {analytics.data && (
            <Stats
              items={[
                { label: 'Analyzed', value: analytics.data.total_analyzed },
                { label: 'Escalated', value: analytics.data.escalated_count },
                {
                  label: 'Confidence',
                  value: analytics.data.total_analyzed
                    ? percent(analytics.data.average_confidence)
                    : '—',
                },
                {
                  label: 'Reviewed suggestions',
                  value:
                    analytics.data.approved_suggestions +
                    analytics.data.rejected_suggestions,
                },
              ]}
            />
          )}
        </State>
      </Panel>
      <div className="sf-grid">
        <Panel title="Intent distribution">
          <State {...analytics}>
            {analytics.data && (
              <Breakdown rows={analytics.data.intent_distribution} />
            )}
          </State>
        </Panel>
        <Panel title="Sentiment distribution">
          <State {...analytics}>
            {analytics.data && (
              <Breakdown rows={analytics.data.sentiment_distribution} />
            )}
          </State>
        </Panel>
      </div>
      <Panel
        title="Conversation activity"
        actions={<Refresh onClick={recent.reload} />}
      >
        <State {...recent}>
          {recent.data && <RecentActivity items={recent.data} />}
        </State>
      </Panel>
      <Panel
        title="Recent conversation status"
        description="Distribution among up to 100 recent conversations, not lifetime totals."
      >
        <State {...recent}>
          {recent.data && (
            <Breakdown
              rows={['open', 'pending', 'resolved', 'closed'].map((name) => ({
                name,
                count: recent.data!.filter((c) => c.status === name).length,
              }))}
            />
          )}
        </State>
      </Panel>
    </div>
  )
}
export function DashboardOverview() {
  const { user, organization } = useAuth()
  const usage = useResource(workspaceApi.usage)
  const analytics = useResource(workspaceApi.analytics)
  const recent = useResource(workspaceApi.recent)
  const refresh = () => {
    usage.reload()
    analytics.reload()
    recent.reload()
  }
  return (
    <div className="sf-page">
      <div className="dashboard-welcome">
        <div>
          <h2>
            Welcome, {user?.full_name.split(' ')[0] ?? 'there'} <span>✦</span>
          </h2>
          <p>
            Here is the latest activity for{' '}
            {organization?.name ?? 'your workspace'}.
          </p>
        </div>
        <Refresh onClick={refresh} />
      </div>
      <State {...usage}>
        {usage.data && (
          <Stats
            items={[
              {
                label: 'Conversations this month',
                value: usage.data.usage.monthly_conversations,
              },
              {
                label: 'AI operations this month',
                value: usage.data.usage.monthly_ai_operations,
              },
              { label: 'Team members', value: usage.data.usage.team_members },
              {
                label: 'Knowledge documents',
                value: usage.data.usage.documents,
              },
            ]}
          />
        )}
      </State>
      <div className="sf-grid">
        <Panel title="Conversation activity">
          <State {...recent}>
            {recent.data && <RecentActivity items={recent.data} />}
          </State>
        </Panel>
        <Panel
          title="AI performance"
          actions={
            <Link to="/ai-insights" className="sf-link">
              View insights
            </Link>
          }
        >
          <State {...analytics}>
            {analytics.data && (
              <>
                <Stats
                  items={[
                    {
                      label: 'Analyzed conversations',
                      value: analytics.data.total_analyzed,
                    },
                    {
                      label: 'Require human',
                      value: analytics.data.escalated_count,
                    },
                    {
                      label: 'Pending reviews',
                      value: analytics.data.pending_suggestions,
                    },
                    {
                      label: 'Average confidence',
                      value: analytics.data.total_analyzed
                        ? percent(analytics.data.average_confidence)
                        : '—',
                    },
                  ]}
                />
                <p className="sf-muted">
                  AI insights support human agents; approved suggestions do not
                  imply automated resolution.
                </p>
              </>
            )}
          </State>
        </Panel>
      </div>
      <Panel
        title="Recent conversations"
        actions={
          <Link className="sf-link" to="/conversations">
            View all →
          </Link>
        }
      >
        <State {...recent}>
          {recent.data &&
            (recent.data.length ? (
              <div className="sf-table-wrap">
                <table className="sf-table">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Last updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...recent.data]
                      .sort(
                        (a, b) =>
                          Date.parse(b.updated_at) - Date.parse(a.updated_at),
                      )
                      .slice(0, 8)
                      .map((c) => (
                        <tr key={c.id}>
                          <td>
                            <Link
                              className="sf-link"
                              to={
                                '/conversations?id=' + encodeURIComponent(c.id)
                              }
                            >
                              {c.subject}
                            </Link>
                          </td>
                          <td>
                            <span className="sf-pill" data-status={c.priority}>
                              {c.priority}
                            </span>
                          </td>
                          <td>
                            <span className="sf-pill" data-status={c.status}>
                              {c.status}
                            </span>
                          </td>
                          <td>{formatDate(c.updated_at)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>No conversations yet. Start one from the inbox.</Empty>
            ))}
        </State>
      </Panel>
    </div>
  )
}
