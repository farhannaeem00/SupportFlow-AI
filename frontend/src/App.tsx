import { lazy, Suspense, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'

import AppSidebar from './components/layout/AppSidebar'
import AppHeader from './components/layout/AppHeader'
import ProtectedRoute from './components/auth/ProtectedRoute'

import LoginPage from './features/auth/LoginPage'
import RegisterPage from './features/auth/RegisterPage'
import ForgotPasswordPage from './features/auth/ForgotPasswordPage'
import ResetPasswordPage from './features/auth/ResetPasswordPage'

import { useAuth } from './features/auth/AuthContext'
import './App.css'
import './features/workspace/Workspace.css'

const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage'))
const ConversationsPage = lazy(
  () => import('./features/conversations/ConversationsPage'),
)
const CustomersPage = lazy(() => import('./features/customers/CustomersPage'))
const WidgetPage = lazy(() => import('./features/widget/WidgetPage'))
const WidgetSettingsPage = lazy(
  () => import('./features/widget/WidgetSettingsPage'),
)
const KnowledgeBasePage = lazy(
  () => import('./features/knowledge-base/KnowledgeBasePage'),
)
const TeamPage = lazy(() => import('./features/team/TeamPage'))
const AISettingsPage = lazy(
  () => import('./features/ai-settings/AISettingsPage'),
)
const AIInsightsPage = lazy(() =>
  import('./features/workspace/AnalyticsPages').then((m) => ({
    default: m.AIInsightsPage,
  })),
)
const AnalyticsPage = lazy(() =>
  import('./features/workspace/AnalyticsPages').then((m) => ({
    default: m.AnalyticsPage,
  })),
)
const OrganizationPage = lazy(() =>
  import('./features/workspace/OperationsPages').then((m) => ({
    default: m.OrganizationPage,
  })),
)
const UsagePage = lazy(() =>
  import('./features/workspace/OperationsPages').then((m) => ({
    default: m.UsagePage,
  })),
)
const AuditPage = lazy(() =>
  import('./features/workspace/OperationsPages').then((m) => ({
    default: m.AuditPage,
  })),
)
const ExportPage = lazy(() =>
  import('./features/workspace/OperationsPages').then((m) => ({
    default: m.ExportPage,
  })),
)
const WebhooksPage = lazy(() => import('./features/workspace/WebhooksPage'))

const pageDetails: Record<string, { title: string; description: string }> = {
  '/dashboard': {
    title: 'Dashboard',
    description: 'Monitor your customer support workspace.',
  },
  '/conversations': {
    title: 'Conversations',
    description: 'Manage and respond to customer conversations.',
  },
  '/customers': {
    title: 'Customers',
    description: 'View and manage your customer relationships.',
  },
  '/ai-insights': {
    title: 'AI Insights',
    description: 'Explore AI-powered conversation insights.',
  },
  '/knowledge-base': {
    title: 'Knowledge Base',
    description: 'Manage your support knowledge and documents.',
  },
  '/ai-settings': {
    title: 'AI Settings',
    description: 'Configure your AI assistant.',
  },
  '/widget': {
    title: 'Support Widget',
    description: 'Manage your website support widget.',
  },
  '/team': {
    title: 'Team Members',
    description: 'Manage your organization team.',
  },
  '/organization': {
    title: 'Organization',
    description: 'Manage your organization settings.',
  },
  '/usage': {
    title: 'Usage & Limits',
    description: 'Monitor resource usage and organization limits.',
  },
  '/audit-logs': {
    title: 'Audit Logs',
    description: 'Review organization activity and security events.',
  },
  '/webhooks': {
    title: 'Webhooks',
    description: 'Manage external integrations and webhook deliveries.',
  },
  '/analytics': {
    title: 'Analytics',
    description: 'Understand your customer support performance.',
  },
  '/data-export': {
    title: 'Data Export',
    description: 'Export your organization data.',
  },
}

function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const location = useLocation()
  const { organization } = useAuth()

  const currentPage =
    pageDetails[location.pathname] ?? pageDetails['/dashboard']

  return (
    <div className="app-shell">
      <AppSidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggle={() => setCollapsed((previous) => !previous)}
        onClose={() => setMobileOpen(false)}
      />

      <div className="app-main">
        <AppHeader
          title={currentPage.title}
          description={currentPage.description}
          onMenuClick={() => setMobileOpen(true)}
        />

        <main className="app-content">
          <Suspense
            fallback={
              <div className="sf-state" role="status">
                Loading workspace…
              </div>
            }
          >
            {!organization ? (
              <section className="sf-panel">
                <h2>No active workspace</h2>
                <p>
                  Select an organization from the sidebar, or sign in again if
                  your membership has changed.
                </p>
              </section>
            ) : (
              <Routes>
                <Route path="/dashboard" element={<DashboardPage />} />

                <Route path="/conversations" element={<ConversationsPage />} />

                <Route path="/customers" element={<CustomersPage />} />

                <Route path="/knowledge-base" element={<KnowledgeBasePage />} />

                <Route path="/widget" element={<WidgetSettingsPage />} />

                <Route path="/team" element={<TeamPage />} />

                <Route path="/ai-settings" element={<AISettingsPage />} />

                <Route path="/ai-insights" element={<AIInsightsPage />} />
                <Route path="/organization" element={<OrganizationPage />} />
                <Route path="/usage" element={<UsagePage />} />
                <Route path="/audit-logs" element={<AuditPage />} />
                <Route path="/webhooks" element={<WebhooksPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/data-export" element={<ExportPage />} />

                <Route
                  path="*"
                  element={<Navigate to="/dashboard" replace />}
                />
              </Routes>
            )}
          </Suspense>
        </main>
      </div>
    </div>
  )
}

export default function App() {
  const { organization } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route path="/register" element={<RegisterPage />} />

      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Public customer-facing widget: no dashboard login required */}
      <Route
        path="/widget/:publicKey"
        element={
          <Suspense
            fallback={
              <div className="sf-state" role="status">
                Loading widget…
              </div>
            }
          >
            <WidgetPage />
          </Suspense>
        }
      />

      {/* Protected dashboard routes */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AppLayout key={organization?.id ?? 'no-organization'} />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}
