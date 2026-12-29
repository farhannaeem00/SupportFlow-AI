import api from '../../lib/api'
import axios from 'axios'
import type { Conversation } from '../conversations/types'

export interface OrganizationContext {
  id: string
  name: string
  slug: string
  public_key: string
  role: string
}
export const usageKeys = [
  'team_members',
  'knowledge_bases',
  'documents',
  'storage_bytes',
  'monthly_conversations',
  'monthly_ai_operations',
] as const
export type UsageKey = (typeof usageKeys)[number]
export type Usage = Record<UsageKey, number> & {
  period_start: string
  monthly_ai_operations_reserved: number
}
export type Limits = Record<UsageKey, number | null>
export interface UsageResponse {
  usage: Usage
  limits: Limits
}
export interface Distribution {
  name: string
  count: number
}
export interface AIAnalytics {
  total_analyzed: number
  escalated_count: number
  average_confidence: number
  pending_suggestions: number
  approved_suggestions: number
  rejected_suggestions: number
  intent_distribution: Distribution[]
  sentiment_distribution: Distribution[]
}
export interface Escalation {
  conversation_id: string
  subject: string
  status: string
  priority: string
  assigned_to_id: string | null
  intent: string
  sentiment: string
  confidence: number
  reasoning: string
  created_at: string
}
export interface Insight {
  id: string
  conversation_id: string
  intent: string
  sentiment: string
  priority: string
  confidence: number
  requires_human: boolean
  reasoning: string
  suggested_reply: string | null
  suggested_reply_sources: {
    document_id: string
    filename: string
    chunk_index: number
  }[]
  analyzed_at: string
  suggestion_status: 'pending' | 'approved' | 'rejected'
  reviewed_by_id: string | null
  reviewed_at: string | null
}
export interface AuditLog {
  id: string
  organization_id: string
  actor_id: string | null
  action: string
  resource_type: string
  resource_id: string | null
  details: Record<string, unknown> | null
  created_at: string
}
export const events = [
  'conversation.created',
  'message.created',
  'conversation.assigned',
  'conversation.status_changed',
  'conversation.priority_changed',
] as const
export interface Webhook {
  id: string
  name: string
  url: string
  is_active: boolean
  subscribed_events: string[]
  created_at: string
  updated_at: string
}
export type WebhookInput = Pick<Webhook, 'name' | 'url' | 'subscribed_events'>
export interface Delivery {
  id: string
  event_type: string
  status: string
  attempt_count: number
  max_attempts: number
  response_status: number | null
  last_error: string | null
  created_at: string
  next_attempt_at: string | null
  delivered_at: string | null
  payload: Record<string, unknown>
  response_body: string | null
}
export const workspaceApi = {
  organization: () =>
    api.get<OrganizationContext>('/organizations/current').then((r) => r.data),
  usage: () =>
    api.get<UsageResponse>('/organizations/current/usage').then((r) => r.data),
  saveLimits: (limits: Limits) =>
    api
      .patch<Limits>(
        '/organizations/current/usage-limits',
        Object.fromEntries(usageKeys.map((key) => ['max_' + key, limits[key]])),
      )
      .then((r) => r.data),
  analytics: () =>
    api.get<AIAnalytics>('/conversations/ai/analytics').then((r) => r.data),
  escalations: () =>
    api.get<Escalation[]>('/conversations/ai/escalations').then((r) => r.data),
  recent: () =>
    api
      .get<
        Conversation[]
      >('/conversations', { params: { skip: 0, limit: 100 } })
      .then((r) => r.data),
  insight: (id: string) =>
    api
      .get<Insight>('/conversations/' + id + '/ai/insights')
      .then((r) => r.data),
  analyze: (id: string) =>
    api
      .post<Insight>('/conversations/' + id + '/ai/analyze', undefined, {
        timeout: 120000,
      })
      .then((r) => r.data),
  review: (id: string, decision: 'approved' | 'rejected') =>
    api
      .patch('/conversations/' + id + '/ai/review', { decision })
      .then((r) => r.data),
  audit: (skip: number, action: string, resource_type: string) =>
    api
      .get<
        AuditLog[]
      >('/audit-logs', { params: { skip, limit: 50, action: action || undefined, resource_type: resource_type || undefined } })
      .then((r) => r.data),
  webhooks: () => api.get<Webhook[]>('/webhooks').then((r) => r.data),
  createWebhook: (input: WebhookInput) =>
    api
      .post<{ endpoint: Webhook; signing_secret: string }>('/webhooks', input)
      .then((r) => r.data),
  updateWebhook: (
    id: string,
    input: Partial<WebhookInput & { is_active: boolean }>,
  ) => api.patch<Webhook>('/webhooks/' + id, input).then((r) => r.data),
  deleteWebhook: (id: string) => api.delete('/webhooks/' + id),
  rotateSecret: (id: string) =>
    api
      .post<{
        endpoint_id: string
        signing_secret: string
      }>('/webhooks/' + id + '/rotate-secret')
      .then((r) => r.data),
  deliveries: (id: string, skip: number, status: string) =>
    api
      .get<
        Delivery[]
      >('/webhooks/' + id + '/deliveries', { params: { skip, limit: 50, status: status || undefined } })
      .then((r) => r.data),
  retry: (id: string) => api.post('/webhooks/deliveries/' + id + '/retry'),
  async exportData(format: 'json' | 'csv', slug: string) {
    const { data } = await api.get<Blob>('/exports/' + format, {
      responseType: 'blob',
      timeout: 120000,
    })
    const url = URL.createObjectURL(data)
    const link = document.createElement('a')
    link.href = url
    link.download =
      'supportflow-' +
      slug.replace(/[^a-zA-Z0-9_-]/g, '-') +
      '-export.' +
      (format === 'csv' ? 'zip' : 'json')
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  },
}
export function errorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
) {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail))
      return (
        detail
          .map((item: { msg?: string }) => item.msg)
          .filter(Boolean)
          .join('; ') || fallback
      )
    if (typeof detail?.message === 'string') return detail.message
    if (error.response?.status === 403)
      return 'You do not have permission to perform this action.'
    if (error.response?.status === 429)
      return 'Rate limit reached. Please wait and try again.'
  }
  return fallback
}
