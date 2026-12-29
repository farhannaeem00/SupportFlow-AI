# SupportFlow AI frontend

React + TypeScript + Vite customer-support workspace. The UI uses the existing FastAPI backend, not a mock production API.

## Run

Requires a compatible Node.js version (Node 24 was used for the development checks).

```sh
npm ci
cp .env.example .env
npm run dev
```

For Windows PowerShell, use `Copy-Item .env.example .env`. The API must be running at `VITE_API_BASE_URL`; ensure the frontend origin is allowed by backend CORS. Configure PostgreSQL, migrations, AI provider, SMTP and storage in the backend as appropriate. Never place backend credentials in the frontend environment.

## Checks

```sh
npm run lint
npm run build
npx playwright install chromium
npm run test:smoke
```

The smoke test starts the built frontend preview on port 4175 and intercepts requests to the default local API with synthetic contract fixtures. Set `CHROMIUM_PATH` to an installed compatible Chromium executable if desired. Run the build using the default local API URL for this test. It does not replace testing against a configured FastAPI/PostgreSQL instance.

## Workspace flows

- Dashboard: actual monthly usage, AI statistics and recent-conversation sample (up to 100 records, explicitly labeled).
- Conversations: full paginated retrieval, customer lookup, assignment, status, priority, messages, AI analysis, knowledge citations, review, draft insertion and activity.
- Customers: create, edit, search and owner-only deletion.
- Knowledge: bases, documents, processing status, retrieval test.
- Team, AI settings and public widget: existing integrated pages.
- AI Insights: review counts and prioritized escalation queue, linked to the inbox.
- Organization: current context and verified workspace selection. Name/slug are read-only because there is no update API.
- Usage: actual metrics and owner-only limit edits (blank = unlimited).
- Audit: owner-only filters, paginated records and expandable details.
- Webhooks: owner-only endpoint CRUD, subscriptions, enable/pause, one-time signing secret rotation, delivery filters and failed delivery retries.
- Analytics: real AI distributions and a recent-conversation sample; no fabricated resolution rates or response-time statistics.
- Export: owner-only JSON and CSV ZIP downloads.

The two backend response additions in this change are backward compatible: `GET /team/members` now includes `user_id` alongside membership `id`, and AI insight responses expose the persisted review status/reviewer/time. No database migration is needed for these existing fields.

The server remains the authorization authority. Client-side role visibility is convenience, not an authorization boundary. Use HTTPS in deployment and configure SPA fallback routing to `index.html`.
