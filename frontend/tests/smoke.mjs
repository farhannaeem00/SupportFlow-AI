// Synthetic contract-level browser tests; no real customer data or provider credentials.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'

const base = 'http://127.0.0.1:4175'
const api = 'http://localhost:8000/api/v1'
const now = '2026-12-29T08:00:00Z'
const user = {
  id: 'user-1',
  full_name: 'Alex Test',
  email: 'alex@example.test',
  is_active: true,
}
const org = {
  id: 'org-1',
  name: 'Test Workspace',
  slug: 'test-workspace',
  public_key: 'test-key',
  role: 'owner',
}
const org2 = {
  id: 'org-2',
  name: 'Agent Workspace',
  slug: 'agent-workspace',
  public_key: 'agent-key',
  role: 'agent',
}
const customer = {
  id: 'customer-1',
  organization_id: org.id,
  full_name: 'Sample Customer',
  email: 'customer@example.test',
  phone: null,
  company: null,
  is_active: true,
  created_at: now,
  updated_at: now,
}
const conversation = {
  id: 'conversation-1',
  organization_id: org.id,
  customer_id: customer.id,
  assigned_to_id: null,
  subject: 'Test conversation',
  status: 'open',
  priority: 'high',
  channel: 'web_widget',
  created_at: now,
  updated_at: now,
}
const usage = {
  team_members: 2,
  knowledge_bases: 1,
  documents: 3,
  storage_bytes: 1000,
  monthly_conversations: 7,
  monthly_ai_operations: 4,
  monthly_ai_operations_reserved: 0,
  period_start: '2026-12-01',
}
let limits = {
  team_members: 10,
  knowledge_bases: null,
  documents: 20,
  storage_bytes: 5000,
  monthly_conversations: 50,
  monthly_ai_operations: 20,
}
let insight = {
  id: 'ai-1',
  conversation_id: conversation.id,
  intent: 'account',
  sentiment: 'neutral',
  priority: 'normal',
  confidence: 0.91,
  requires_human: true,
  reasoning: 'Review account details.',
  suggested_reply: 'A reviewed reply.',
  suggested_reply_sources: [
    { document_id: 'doc-1', filename: 'guide.txt', chunk_index: 0 },
  ],
  analyzed_at: now,
  suggestion_status: 'pending',
  reviewed_by_id: null,
  reviewed_at: null,
}
let hooks = []
let assigned
const requests = []
const server = spawn(
  process.execPath,
  [
    'node_modules/vite/bin/vite.js',
    'preview',
    '--host',
    '127.0.0.1',
    '--port',
    '4175',
    '--strictPort',
  ],
  { stdio: 'ignore' },
)
let browser
try {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(base)).ok) break
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}),
    args: ['--no-sandbox'],
  })
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  })
  await context.addInitScript(
    ({ user, org, org2 }) => {
      if (!localStorage.getItem('supportflow_token')) {
        localStorage.setItem('supportflow_token', 'synthetic-token')
        localStorage.setItem('supportflow_organization_id', org.id)
        localStorage.setItem(
          'supportflow_organizations',
          JSON.stringify([org, org2]),
        )
      }
    },
    { user, org, org2 },
  )
  await context.route(api + '/**', async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname.slice('/api/v1'.length),
      method = req.method(),
      tenant = req.headers()['x-organization-id']
    if (method === 'OPTIONS')
      return route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': '*',
          'access-control-allow-methods': '*',
        },
      })
    requests.push({ path, method, tenant })
    const body = () => req.postDataJSON()
    let data
    if (path === '/auth/me') data = user
    else if (path === '/organizations/current')
      data = tenant === org2.id ? org2 : org
    else if (path === '/organizations/current/usage') data = { usage, limits }
    else if (path === '/organizations/current/usage-limits') {
      limits = Object.fromEntries(
        Object.entries(body()).map(([k, v]) => [k.slice(4), v]),
      )
      data = limits
    } else if (path === '/conversations/ai/analytics')
      data = {
        total_analyzed: 4,
        escalated_count: 1,
        average_confidence: 0.91,
        pending_suggestions: 1,
        approved_suggestions: 2,
        rejected_suggestions: 1,
        intent_distribution: [{ name: 'account', count: 4 }],
        sentiment_distribution: [{ name: 'neutral', count: 4 }],
      }
    else if (path === '/conversations/ai/escalations')
      data = [
        {
          conversation_id: conversation.id,
          subject: conversation.subject,
          status: 'open',
          priority: 'high',
          assigned_to_id: null,
          intent: 'account',
          sentiment: 'neutral',
          confidence: 0.91,
          reasoning: 'Review account details.',
          created_at: now,
        },
      ]
    else if (path === '/conversations') data = [conversation]
    else if (path === '/customers') data = [customer]
    else if (path === '/team/members')
      data = [
        {
          id: 'membership-1',
          user_id: user.id,
          full_name: user.full_name,
          email: user.email,
          role: 'owner',
          is_active: true,
        },
      ]
    else if (path === '/conversations/' + conversation.id + '/messages')
      data =
        method === 'GET'
          ? []
          : {
              id: 'msg-1',
              conversation_id: conversation.id,
              sender_type: 'agent',
              content: body().content,
              message_type: 'text',
              created_at: now,
            }
    else if (path === '/conversations/' + conversation.id + '/assignment') {
      assigned = body().assigned_to_id
      data = { ...conversation, assigned_to_id: assigned }
    } else if (path === '/conversations/' + conversation.id + '/ai/insights')
      data = insight
    else if (path === '/conversations/' + conversation.id + '/ai/analyze')
      data = insight
    else if (path === '/conversations/' + conversation.id + '/ai/review') {
      insight = {
        ...insight,
        suggestion_status: body().decision,
        reviewed_by_id: user.id,
        reviewed_at: now,
      }
      data = insight
    } else if (path === '/audit-logs')
      data = [
        {
          id: 'log-1',
          organization_id: org.id,
          actor_id: user.id,
          action: 'conversation_created',
          resource_type: 'conversation',
          resource_id: conversation.id,
          details: { synthetic: true },
          created_at: now,
        },
      ]
    else if (path === '/webhooks' && method === 'GET') data = hooks
    else if (path === '/webhooks' && method === 'POST') {
      const endpoint = {
        ...body(),
        id: 'hook-1',
        is_active: true,
        created_at: now,
        updated_at: now,
      }
      hooks = [endpoint]
      data = { endpoint, signing_secret: 'synthetic-secret-only' }
    } else if (path === '/webhooks/hook-1/deliveries') data = []
    else if (path === '/exports/json') data = { organization: org, data: {} }
    else if (path === '/knowledge-bases') data = []
    else if (path === '/ai-settings') data = { ai_enabled: true, suggestions_enabled: true, confidence_threshold: 0.6, escalation_priority_level: 3, max_context_messages: 20 }
    else if (path === '/widget/test-key') data = {organization_name:org.name}
    else if (path === '/widget/test-key/sessions') data = {session_token:'synthetic-widget-token',expires_at:'2099-12-31T00:00:00Z'}
    else
      return route.fulfill({
        status: 404,
        json: { detail: 'Unknown synthetic route: ' + path },
        headers: { 'access-control-allow-origin': '*' },
      })
    await route.fulfill({
      json: data,
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
      },
    })
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (err) => errors.push(String(err)))
  const see = async (text) => {
    await page
      .getByText(text, { exact: true })
      .first()
      .waitFor({ timeout: 10000 })
  }
  await page.goto(base + '/dashboard')
  await see('Conversations this month')
  await see('Test conversation')
  if(process.env.SMOKE_SCREENSHOTS) await page.screenshot({path:'/tmp/supportflow-desktop.png',fullPage:true})
  await page.goto(base + '/customers')
  await see('Sample Customer')
  await page.goto(base + '/knowledge-base')
  await see('Your knowledge bases')
  await page.goto(base + '/team')
  await see('Alex Test')
  await page.goto(base + '/ai-settings')
  await page.getByRole('heading',{name:'AI Settings',exact:true}).first().waitFor()
  await page.goto(base + '/widget')
  await page.getByRole('button',{name:'Preview widget'}).waitFor()
  await page.goto(base + '/widget/test-key')
  await see('Test Workspace')
  await page.goto(base + '/ai-insights')
  await see('Escalation queue')
  await see('Test conversation')
  await page
    .getByRole('link', { name: 'Test conversation', exact: true })
    .click()
  await see('Test conversation')
  await page.getByLabel('Assigned to').selectOption(user.id)
  await page.waitForFunction(() => document.querySelector('select') !== null)
  for (let i = 0; i < 20 && !assigned; i++)
    await new Promise((r) => setTimeout(r, 50))
  assert.equal(assigned, user.id)
  await page.getByRole('button', { name: /AI assistant & activity/ }).click()
  await see('Suggested reply')
  await page.getByRole('button', { name: 'Approve', exact: true }).click()
  await see('Suggestion approved.')
  await page.getByRole('button', { name: 'Use approved draft' }).click()
  assert.equal(
    await page.getByPlaceholder('Write your reply...').inputValue(),
    'A reviewed reply.',
  )
  await page.goto(base + '/organization')
  await page.getByLabel('Organization name').waitFor()
  assert.equal(
    await page.getByLabel('Organization name').inputValue(),
    org.name,
  )
  await page.goto(base + '/usage')
  await see('Configure limits')
  await page
    .getByRole('spinbutton', { name: 'Team members', exact: true })
    .fill('15')
  await page.getByRole('button', { name: 'Save limits' }).click()
  for (let i = 0; i < 20 && limits.team_members !== 15; i++)
    await new Promise((r) => setTimeout(r, 50))
  assert.equal(limits.team_members, 15)
  await page.goto(base + '/audit-logs')
  await see('conversation_created')
  await page.goto(base + '/webhooks')
  await see('No webhook endpoints yet.')
  await page.getByRole('button', { name: 'New endpoint' }).click()
  await page.getByLabel('Name', { exact: true }).fill('Test endpoint')
  await page.getByLabel('Destination URL').fill('https://example.com/webhook')
  await page.getByLabel('conversation.created', { exact: true }).check()
  await page.getByRole('button', { name: 'Save endpoint' }).click()
  await see('Signing secret — shown only once')
  await see('synthetic-secret-only')
  await page.getByRole('button', { name: 'Dismiss secret' }).click()
  await page.getByRole('button', { name: 'Deliveries', exact: true }).click()
  await see('No matching deliveries.')
  await page.goto(base + '/analytics')
  await see('AI performance')
  await see('Recent conversation status')
  await page.goto(base + '/data-export')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download JSON' }).click()
  assert.equal(
    (await download).suggestedFilename(),
    'supportflow-test-workspace-export.json',
  )
  await page.getByLabel('Switch organization').selectOption(org2.id)
  await see('Owner access required')
  assert.ok(
    requests.some(
      (r) => r.path === '/organizations/current' && r.tenant === org2.id,
    ),
  )
  assert.equal(
    await page.getByRole('link', { name: 'Audit Logs', exact: true }).count(),
    0,
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(base + '/dashboard')
  await see('Conversations this month')
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 2,
    ),
    'mobile dashboard overflows',
  )
  if(process.env.SMOKE_SCREENSHOTS) await page.screenshot({path:'/tmp/supportflow-mobile.png',fullPage:true})
  assert.deepEqual(errors, [])
  console.log(
    'PASS: dashboard, customers, knowledge, team, AI settings, widget, AI escalation/deep link, assignment, AI review/draft, organization, limits, audit, webhook creation/deliveries, analytics, export, tenant switch, owner gating, mobile overflow and no uncaught browser errors.',
  )
} finally {
  await browser?.close()
  server.kill()
}
