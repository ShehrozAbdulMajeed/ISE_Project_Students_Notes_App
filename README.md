# Student Notes and Deadline Management Application

A student-focused web application for organizing study files, folders, courses, and academic deadlines, with Google Classroom synchronization and browser push reminders.

## Technology
- Frontend: React 19, TypeScript, Vite
- Backend: Node.js, Express 5, TypeScript
- Database: PostgreSQL 17
- ORM: Prisma 6
- File storage: private Amazon S3 bucket
- Integrations: Google Classroom OAuth, Web Push
- Tests: Node test runner and Vitest

## Repository layout
- `frontend/` — React application
- `backend/` — Express API, Prisma schema/migrations, backend tests
- `database/` — database-related resources
- `docs/` — PRD, architecture, ADRs, implementation plan, evidence, and final report
- `.env.example` — environment variable template; contains placeholders, not credentials

## Prerequisites
- Node.js version compatible with the installed Vite/toolchain (use a current supported Node.js LTS release).
- npm.
- Docker Desktop (or Docker Engine with Compose).
- AWS S3 bucket and credentials for file storage.
- Google OAuth client configuration for Classroom integration.
- VAPID key pair for browser push notifications.

## Local setup
1. Clone the repository and open a terminal in the repository root.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start PostgreSQL:
   ```bash
   docker compose up -d
   ```
   The committed Compose configuration creates PostgreSQL 17 with database `student_notes_db`, user `postgres`, and local development password `postgres` on port `5432`. Change these values for any non-local deployment.
4. Copy `.env.example` to `.env` in the location expected by the backend configuration (the backend loads its environment through dotenv). Configure the values listed below. Never commit `.env`.
5. Apply Prisma migrations from the backend workspace:
   ```bash
   cd backend
   npx prisma migrate deploy
   cd ..
   ```
6. Start frontend and backend workspaces:
   ```bash
   npm run dev
   ```

## Environment variables
Configure the variables present in `.env.example`:
- `PORT`, `NODE_ENV`
- `DATABASE_URL`
- `SESSION_SECRET`
- `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `FRONTEND_URL`, `GOOGLE_TOKEN_ENCRYPTION_KEY`
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`

Use strong, unique secrets. Do not paste credentials into issue trackers, chat, screenshots, or source control. Google Classroom, S3, and Web Push features require correctly configured external credentials and callback/origin settings.

## Useful commands
From repository root:

```bash
npm run dev
npm run build
npm test
```

Backend unit tests:

```bash
npm run test:unit --workspace=backend
```

Other backend commands:

```bash
npm run db:seed --workspace=backend
npm run build --workspace=backend
npm run start --workspace=backend
```

Frontend lint:

```bash
npm run lint --workspace=frontend
```

`npm test` runs the backend integration suite configured in `backend/package.json`. Unit tests use the separate command shown above.

## Current implementation notes
The implemented application includes email/password registration and sessions, deadline management, Classroom OAuth/import/scheduled sync, folders and file browsing, private S3 upload/download, per-user quota, Trash/restore/purge, and browser push reminders.

Some requirements in the reconstructed PRD remain incomplete or unverified. Examples include Google Sign-In, production email delivery, password reset, 2FA, account deletion lifecycle, full upload queue/progress/retry, file rename/duplicate handling, shared file references, full offline behavior, and malware scanning. See `docs/Final Project Report.md` and `docs/final plan.md`.

## Security
- Never commit `.env`, credentials, tokens, or private keys.
- Keep the S3 bucket private and use least-privilege IAM permissions.
- Use HTTPS and production-appropriate cookie/security configuration when deployed.
- File signature validation is not malware scanning.
- Change the default local PostgreSQL password before exposing any database beyond localhost.

## Documentation
- `docs/PRD.md` — PRD index and provenance note
- `docs/architecture.md` — implemented architecture summary
- `docs/AGENTS.md` — development and AI-agent guidance
- `docs/final plan.md` — final implementation status
- `docs/Workflow Evidence Log.md` — planning, decisions, integration and test evidence
- `docs/Group Contribution Log.md` — evidence-based contribution summary
- `docs/Final Project Report.md` — final report and CCP analysis
- `docs/ADR/` — five accepted ADRs and original working documents
- `docs/Evidence/` — slice evidence and screenshots
