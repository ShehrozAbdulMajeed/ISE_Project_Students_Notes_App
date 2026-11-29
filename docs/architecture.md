# Architecture â€” Student Notes and Deadline Management Application

**Status:** Final implementation architecture summary for Deliverable 4
**Architecture decision records:** ADR-001 through ADR-005 are marked Accepted in the repository.
**Source context:** `ADR/architecture (1).md` is the earlier working architecture context. This summary reconciles it with the implemented repository and the accepted ADR set.

## 1. System overview
The application is a client-server web application with a React/TypeScript frontend, a Node.js/Express/TypeScript backend, PostgreSQL persistence through Prisma, and private Amazon S3 object storage. The backend exposes REST APIs and owns authorization, validation, persistence, storage operations, deadline logic, and scheduled work.

## 2. Technology stack
| Concern | Implemented technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Backend | Node.js, Express 5, TypeScript |
| Database | PostgreSQL 17 |
| ORM / migrations | Prisma 6 |
| File object storage | Amazon S3, private bucket |
| Classroom integration | Google OAuth / Google Classroom APIs |
| Reminder delivery | Web Push (`web-push`) |
| Scheduled jobs | `node-cron` |
| Tests | Node test runner and Vitest |
| Repository | Git / GitHub |

## 3. High-level architecture
```text
Browser (React + TypeScript)
        |
        | HTTPS / REST / session cookie
        v
Express API (Node.js + TypeScript)
        |
        +--> Authentication and authorization
        +--> Deadline and course services
        +--> Folder and file services
        +--> Storage quota and reservation logic
        +--> Classroom OAuth / synchronization
        +--> Reminder scheduling and Web Push
        |
        +--> Prisma ORM --> PostgreSQL
        |
        +--> AWS SDK --> Private Amazon S3 bucket
```

## 4. Architectural responsibilities
### Frontend
- Presents authentication, deadlines, courses, folders, files, storage overview, and notification-permission workflows.
- Calls backend REST endpoints.
- Does not directly access the private S3 bucket using public object URLs.
- Requests browser notification permission and registers push subscriptions where supported.

### Backend
- Enforces user ownership and authorization.
- Validates incoming requests and file content signatures.
- Stores application metadata and relationships in PostgreSQL.
- Coordinates file upload/download with S3.
- Enforces quota using persisted storage usage and reservation records.
- Manages Classroom OAuth state, tokens, and assignment synchronization.
- Schedules reminders and sends browser push notifications.
- Runs scheduled cleanup for expired Trash items and recurring synchronization.

### PostgreSQL and Prisma
- Persist users, sessions, courses, deadlines, reminders, folders, files, storage usage/reservations, Trash state, Classroom integration state, and push subscriptions.
- Schema changes are represented by committed Prisma migrations.

### Amazon S3
- Stores file bytes in a private bucket.
- Access is mediated by backend operations and IAM permissions.
- The configured deployment used the `ap-southeast-2` region and S3 Block Public Access / server-side encryption settings.

## 5. Security and data ownership
- Passwords are hashed using bcrypt (cost factor 12).
- Session tokens are opaque; the database stores SHA-256 hashes rather than raw session tokens.
- Sessions use a two-hour sliding inactivity lifetime.
- User-owned records are scoped to the authenticated user.
- S3 objects are private and backend-mediated.
- Google OAuth tokens are encrypted using the configured token-encryption key.
- File validation checks recognized file signatures for supported formats. This is not a malware-scanning service.
- Browser push requires user permission; the application does not silently grant notification permission.

## 6. Accepted architecture decisions
The following repository ADRs are marked **Accepted**:
1. `ADR-001-overall-application-architecture.md` â€” overall application architecture and separation of frontend/backend with a layered backend.
2. `ADR-002-deadline-data-model-and-source-separation.md` â€” deadline data model and separation of manual versus Classroom-sourced deadlines.
3. `ADR-003-independent-reminder-scheduling-and-delivery.md` â€” independent reminder scheduling and delivery.
4. `ADR-004-deadline-filtering-and-chronological-retrieval.md` â€” deadline filtering and chronological retrieval.
5. `ADR-005-cloud-file-storage-and-provider-integration.md` â€” cloud file storage and provider integration.

The accepted ADR files remain the authoritative detailed records. This summary does not replace them.

## 7. Important implementation boundaries
- The backend supports HTTP Range requests for downloads; frontend resumable-download behavior is not confirmed.
- Upload is currently one file at a time; a full queued upload manager with progress/retry behavior is not confirmed.
- The system has a storage quota and reservation mechanism; it is not a general-purpose storage synchronization engine.
- Browser push is implemented and was manually verified in a live browser session.
- Email verification currently relies on a development link logger; a production email delivery provider is not configured.
- Google Classroom integration is distinct from Google Sign-In. Google Sign-In is not confirmed as implemented.

## 8. Reconciliation note
The earlier working architecture and AGENTS drafts contain unresolved or aspirational statements and some directory naming differences. The actual repository uses the implemented frontend/backend workspace structure and current source tree. For implementation truth, use the code, migrations, accepted ADRs, and final report together. Do not interpret unimplemented PRD items as completed features.
