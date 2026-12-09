# SupportFlow AI

SupportFlow AI is a multi-organization customer-support platform with a FastAPI backend and a React + TypeScript frontend. It brings customer conversations, AI-assisted support workflows, organization knowledge bases, and a customer-facing chat widget into one application.

> **Project status:** This repository contains the application source code. The repository itself does not provide a hosted demo or managed production deployment. Configure your own database, AI provider, email service, and storage before running it.

## What it includes

- **Organization and team management:** organization membership, role-aware access, and team administration.
- **Customer conversations:** conversation and message management, customer records, and conversation history.
- **AI-assisted support:** Groq-powered conversation analysis, suggested replies, and AI insights.
- **Knowledge bases:** document uploads, processing, embeddings, vector retrieval, and knowledge-grounded answer suggestions.
- **Embeddable support widget:** public widget endpoints, sessions, conversations, and rate limiting.
- **Operational controls:** audit logs, organization AI settings and usage tracking, exports, and webhook management.
- **Security-oriented foundations:** JWT authentication, password-reset flows, request IDs, rate limits, and signed webhook support.

AI-generated responses are suggestions. They should be reviewed by a human support agent before being sent to customers, especially for refunds, account changes, or policy-sensitive requests.

## Technology

| Layer | Technologies |
|---|---|
| Backend API | Python, FastAPI, Pydantic |
| Data access | SQLAlchemy, Alembic |
| Database | PostgreSQL |
| AI provider | Groq API |
| Retrieval | ChromaDB, Sentence Transformers |
| Frontend | React, TypeScript, Vite |
| Authentication | JWT and password hashing |

## Repository structure

```text
.
├── backend/
│   ├── app/
│   │   ├── api/          # Versioned API endpoints
│   │   ├── core/         # Security and logging
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Request and response schemas
│   │   └── services/     # AI, knowledge, webhook and domain services
│   ├── migrations/       # Alembic migrations
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    ├── package.json
    └── package-lock.json
```

## Prerequisites

- Python version compatible with the backend dependencies (Python 3.11+ recommended; verify against your deployment environment).
- Node.js compatible with the frontend toolchain.
- PostgreSQL.
- A Groq API key for AI features.
- Optional SMTP credentials for password-reset email delivery.

## Local setup

### 1. Configure the backend

Open a terminal in the repository root:

```bash
cd backend
python -m venv .venv
```

Activate the environment:

```bash
# Windows PowerShell
.\.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate
```

Install dependencies and create your local environment file:

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

Edit `.env` with your PostgreSQL URL, a unique JWT secret of at least 32 characters, and Groq API key. Never commit the real `.env` file.

Run database migrations:

```bash
alembic upgrade head
```

Start the API from the `backend` directory:

```bash
uvicorn app.main:app --reload
```

API root: http://127.0.0.1:8000  
Interactive API documentation: http://127.0.0.1:8000/docs

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

The frontend development server uses Vite. The backend CORS configuration currently allows the local origins `http://localhost:5173` and `http://127.0.0.1:5173`. Update that allowlist deliberately when deploying the frontend elsewhere; do not use wildcard origins with credentialed requests.

### 3. Optional integrations

- Configure SMTP settings in the backend environment for password-reset email.
- Configure the webhook encryption key before enabling webhook signing-secret encryption.
- Review upload storage, vector-store persistence, backups, and file retention before using real customer documents.

## Development checks

Frontend scripts:

```bash
cd frontend
npm run lint
npm run build
```

Backend tests are located in `backend/tests/`. Run them from the backend directory using the test instructions and fixtures in that folder.

## Security and privacy

- Keep API keys, JWT secrets, SMTP passwords, webhook encryption keys, database credentials, and real customer records out of Git.
- Use synthetic customer data during development.
- Restrict access to uploaded documents, logs, exports, and vector-store files.
- Review Groq's data-handling terms before sending customer conversations or documents to the provider.
- Apply HTTPS, least-privilege database credentials, backups, monitoring, and production rate limits.
- Review webhook destinations and validate deployment network controls.
- See [SECURITY.md](SECURITY.md) for vulnerability reporting and additional guidance.

## Known setup considerations

- The backend requirements file currently contains a broad pinned environment and an editable dependency referencing another repository. Review and simplify the dependency list before using it as a reproducible deployment lockfile.
- The API CORS allowlist is currently defined in backend code for local development.
- This repository has not been independently security-audited or verified through a fresh end-to-end production deployment.

## License

No license file is currently included. Unless a license is added, the repository remains subject to the default copyright rules; do not assume others have permission to reuse the code.
