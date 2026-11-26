# AGENTS.md — Student Notes and Deadline Management Application

## 1. Mission and source of truth

You are assisting with the implementation of the Student Notes and Deadline Management Application.

Before changing code, read:
1. `PRD.md` — functional requirements, business rules, edge cases, and acceptance criteria.
2. `architecture.md` — the agreed system architecture, components, boundaries, interfaces, and data responsibilities.
3. All applicable files in `ADR/` — accepted architectural decisions and their consequences.

The PRD defines product behavior. `architecture.md` and accepted ADRs define the architecture. This file gives operational instructions for preserving that architecture.

If documents conflict:
- Do not silently choose one interpretation.
- Identify the exact conflicting statements and their source files.
- Prefer a later explicitly accepted ADR for an architectural decision, unless it conflicts with a validated product requirement.
- A product requirement may only be changed through human review and PRD/TA validation.
- Ask the human team to resolve material ambiguity before implementing destructive or architecture-changing behavior.

**Document status:** This file is the team-approved architectural instruction baseline described in the project discussion. It must be checked against the final accepted ADRs and `architecture.md` before being treated as the final submission version.

## 2. Product intent

The application lets an individual student organize academic files and manage academic deadlines. It supports cloud-backed files and folders, Google Classroom imports, manual personal deadlines, completion tracking, course/date filtering, and independent push reminders.

Do not turn the application into a document editor, collaboration platform, general LMS, or calendar product unless the team changes the PRD.

## 3. Established architectural direction

The following directions were explicitly agreed by the team in project discussions:

- Use a client-server architecture.
- Keep frontend and backend as separate applications.
- Frontend communicates with backend through REST APIs.
- Organize the backend using conventional global layers, not feature-based folder trees.
- Use PostgreSQL for application records and metadata.
- Use Amazon S3 for actual file bytes.
- The backend is the only application component that communicates with S3.
- Keep the architecture manageable; do not introduce microservices or an external message broker without an accepted ADR.
- Use direct service/interface calls when an immediate result is required.
- Use internal events for independent follow-up work when appropriate, but critical state changes must not depend on unreliable in-memory event delivery.
- Keep authoritative application state on the server. Client cache is not authoritative.

React, Node.js/Express, a particular deployment platform, a specific session-cookie/token implementation, a particular job scheduler, and a particular push provider must not be treated as approved solely because they appeared in earlier proposals. Use them only if the final accepted architecture/ADRs explicitly select them.

## 4. Backend organization

Use conventional global layer directories. Adapt exact filenames to the repository, but preserve the separation of responsibilities:

```text
backend/
  routes/
  controllers/
  services/
  repositories/
  models/
  middleware/
  validators/
  integrations/
  jobs/
  events/
  config/
  utils/
```

Responsibilities:
- `routes/`: declare HTTP routes and attach middleware/controllers.
- `controllers/`: translate HTTP requests/responses; do not contain business rules or SQL.
- `services/`: implement application use cases and business rules.
- `repositories/`: own database queries and persistence operations.
- `models/`: define persistence/domain structures as appropriate to the chosen stack.
- `middleware/`: authentication, authorization, request context, and cross-cutting HTTP concerns.
- `validators/`: validate request input and domain constraints.
- `integrations/`: isolate Google Classroom, Google OAuth, S3, and push-provider communication behind adapters.
- `jobs/`: scheduled and durable background work.
- `events/`: internal event definitions/handlers where useful.
- `config/`: validated environment and application configuration.
- `utils/`: small shared utilities; do not use it as a dumping ground.

Keep frontend and backend separate. Do not introduce a feature-folder backend layout in place of the agreed global layers without an accepted ADR.

## 5. Dependency and communication rules

- HTTP routes call controllers; controllers call services; services call repositories and integration interfaces.
- Controllers must not access the database directly.
- Repositories must not contain HTTP concerns.
- Do not allow one module to reach into another module's private repository. Communicate through its service/interface.
- Keep external services behind adapters so provider-specific details do not spread through business logic.
- Use direct calls for operations that need an immediate result.
- Use internal events/jobs for independent follow-up work when suitable.
- Do not rely on a process-local event alone for a critical operation such as cancelling a reminder after completion. Use a reliable transaction/outbox/persisted-work approach where needed.
- Do not add Kafka, RabbitMQ, Redis streams, or another external broker without a human-approved ADR.

## 6. Data ownership and authorization

- `Users.id` is the internal application identity. Never use email as the primary identity key.
- Derive the current user identity from the authenticated server-side session. Never trust a client-supplied `user_id` as proof of ownership.
- Enforce ownership on every read, update, delete, download, restore, and integration operation.
- Related records must not cross user boundaries. Enforce this in service logic and, where appropriate, database constraints/composite foreign keys.
- Never expose credentials, password hashes, OAuth tokens, TOTP secrets, session tokens, or unrestricted S3 access to the frontend.
- Check ownership before generating any temporary download access or streaming an object.
- Keep client-side caching non-authoritative.

## 7. Authentication and account security

Preserve these product decisions:

- Support both email/password and Google Sign-In.
- Store password hashes, never plaintext passwords.
- Verify email/password registrations before granting protected access.
- Google Classroom authorization is separate from Google Sign-In; users may use the application without Classroom.
- A Google identity whose email matches an existing account must not silently create a duplicate or merge accounts. Require proof of ownership of the existing account before linking.
- Require re-authentication before changing authentication methods, email, 2FA, or requesting account deletion.
- A user must retain at least one usable authentication method.
- Support optional TOTP authenticator-app 2FA and one-time recovery codes. Encrypt TOTP secrets; hash recovery codes.
- Password-reset links must be single-use and time-limited. Invalidate existing sessions after a successful password reset.
- Each device has its own server-managed session. Logging out one device must not terminate other devices.
- Support listing active devices and remote session revocation.
- Session inactivity expiry is two hours since meaningful user activity; background polling alone does not reset it.
- During offline operation, previously cached information may remain viewable for up to 15 minutes; do not fetch/cache new server-dependent data offline, then lock and require authentication after reconnection.
- Do not assume JWT in localStorage. The exact browser session credential/cookie mechanism must follow an accepted ADR.

## 8. Account deletion lifecycle

- Account deletion requires re-authentication and TOTP if enabled.
- On request, set the account to pending deletion and revoke all active sessions immediately.
- Retain account data for the 15-day recovery period.
- Allow the user to cancel deletion during that period.
- Restoration does not itself trigger Classroom sync. The user may need to reconnect and synchronize again.
- After 15 days, permanently delete account data and schedule deletion of associated S3 objects.
- Cleanup jobs must survive ordinary user-record deletion. Do not cascade-delete cleanup records before S3 deletion is confirmed.
- Do not report cloud deletion as complete until S3 confirms it.

## 9. PostgreSQL and S3 responsibilities

PostgreSQL owns application metadata and relationships, including:
- user/account records and authentication references;
- session and 2FA records;
- folder hierarchy and optional folder keywords;
- file metadata and ownership;
- file-to-folder references;
- Trash state and retention timestamps;
- courses and deadlines;
- reminders and their delivery/scheduling state;
- Classroom integration and sync records;
- storage usage/accounting;
- durable cleanup work.

Amazon S3 stores the actual file bytes.

Rules:
- The frontend must never communicate directly with S3.
- Use a backend storage adapter.
- Use stable internal file IDs and stable object keys in database relationships; do not use expiring URLs as persistent file references.
- Stream uploads/downloads through the backend; do not load entire files into memory.
- Support resumable downloads through HTTP Range and verify object version/ETag consistency.
- Resumable uploads have not been approved; do not implement them as an assumed requirement.
- If S3 upload succeeds but the metadata transaction fails, attempt compensating object cleanup and record/reconcile failures.
- If an upload is interrupted, report failure and allow retry.
- If S3 is unavailable, report the error and preserve valid metadata.
- Track deletion in durable cleanup work with status/attempt/error/next-attempt information or an equivalent accepted design.
- Never call S3 while holding a PostgreSQL transaction open.
- For a folder deletion, update folder/reference/Trash state transactionally; perform delayed object deletion outside that transaction.
- A failed S3 delete must retain its cleanup work for retry.

## 10. Files, folders, references, and Trash

- Support the PRD formats: PDF, DOCX, TXT, PPTX, JPG, JPEG, PNG.
- Do not implement document-content editing.
- Users manually create folders and nested folders and place files.
- Do not automatically create note folders from Classroom courses.
- Each folder belongs to one user and may have one parent or be at root.
- Folder names may repeat.
- A folder may have one optional manually assigned keyword; keywords are unique per user case-insensitively.
- Folder search is global, partial, case-insensitive, and searches folder name and keyword. Blank query returns all eligible folders.
- A physical file may have multiple folder references. Removing one reference must not delete the physical file if other references remain.
- Removing the last reference moves the file to Trash.
- Moving a file changes its reference/folder association, not the S3 object.
- Resolve duplicate filenames with suffixes; never overwrite existing content.
- Preserve the PRD's rename collision rule: the newly renamed file keeps its chosen name and the previously existing file receives the next available suffix.
- Block folder move, rename, and deletion operations while any upload is active or queued.
- Trash retention is seven days. Support restore to main storage, not automatic restoration of old folder references.
- Permanent deletion is irreversible and requires explicit confirmation if performed early.
- Do not silently invent restore-collision behavior; ask for the agreed rule if needed.

## 11. Upload queue, quota, and transfer behavior

- Upload one file at a time in a sequential queue.
- Show progress and success while retaining the current screen.
- On failure, show an error and manual retry; continue with the next queued file. Failed files can be retried after the queue.
- Do not add active-upload cancellation unless the PRD changes.
- Warn and confirm if the user leaves during active/queued uploads; exact interruption behavior must follow the final PRD.
- Show total, used, and remaining storage.
- Warn below 15% remaining.
- Block uploads when capacity is insufficient.
- Provider-reported usage/capacity is authoritative where available; maintain application-side usage/reservations for enforcement and display.
- Account for concurrent uploads so simultaneous operations do not knowingly exceed quota.
- Refresh usage after the provider confirms capacity has been freed.

## 12. Courses, Classroom, and deadlines

- Keep Classroom integration separate from application sign-in.
- Use the official Google Classroom API through a backend integration adapter.
- Automatic Classroom sync is daily. Do not add six-hour sync or manual sync unless the PRD and accepted ADRs are explicitly changed.
- A failed sync must preserve existing imported deadlines.
- If Classroom authorization expires/revokes, preserve notes/deadlines and ask the user to reconnect.
- Account switching requires application re-authentication and 2FA if enabled. Do not replace the old connection until new authorization succeeds.
- Retain existing imported deadlines until the first successful sync with the new Classroom account.
- Manual course names must not automatically associate with same-named Classroom courses; association is explicit.
- Do not delete a course while deadlines remain assigned. Require reassignment or Unassigned first.
- Use a unified deadline concept with a source marker `MANUAL` or `CLASSROOM`, unless a later accepted ADR changes this.
- Classroom sync may modify only Classroom-sourced deadlines. It must never alter manual deadlines.
- Manual deadlines require title, course, due date, and due time.
- Classroom deadlines may have a null due time/date if Classroom supplies none; never invent a missing due date.
- A date-only Classroom deadline is treated as 11:59 PM in the applicable time context.
- Users can mark manual and Classroom deadlines completed/incomplete.
- Completed deadlines remain stored and are visually distinguished.
- Completing a deadline cancels its pending reminder.
- Filtering applies to both sources by course and due-date range; results are chronological. Clearing filters restores the full list.
- Do not automatically mark assignments complete based on Classroom submission status.

## 13. Reminders and push notifications

- Use push-only reminder delivery under the current agreed direction.
- Do not add email or in-app notification history.
- Do not create a persistent notification-history table unless an accepted ADR changes the decision.
- Each eligible deadline receives its own reminder exactly 24 hours before due time.
- Do not combine simultaneous reminders.
- If a deadline is first discovered/changed less than 24 hours before due time, do not send a catch-up reminder.
- Reschedule a pending reminder when due time changes.
- Cancel a pending reminder when the deadline is deleted or completed.
- Deadlines with no due time receive no reminder; past deadlines receive no new reminder.
- Do not invent a retry count/backoff policy, timezone/DST policy, or behavior for a completed-then-incomplete deadline. These remain open until the team accepts a decision.
- Persist device push registrations as required by the selected push architecture; the exact entity/schema/provider remains to be decided. Do not claim a `PushSubscriptions` table is already approved.

## 14. Background jobs and durable work

Use background processing for work that must occur independently of a user's active request, such as:
- daily Classroom synchronization;
- due reminder dispatch;
- seven-day Trash purge;
- 15-day account-deletion finalization;
- retry/reconciliation of failed S3 cleanup.

The exact scheduler/hosting service is not approved by this file alone. Do not introduce EventBridge, Lambda, a queue broker, or a specific cloud deployment service without accepted ADR coverage.

Durable work must be persisted so a process restart does not silently lose a required deletion or reminder. Make jobs idempotent where possible and prevent duplicate processing/sends.

## 15. Technology and dependency discipline

- Use only technologies explicitly selected in accepted `architecture.md`/ADRs.
- PostgreSQL and Amazon S3 are agreed choices.
- Do not assume React, Node/Express, AWS hosting products, JWT, Socket.IO, SES, EventBridge, Lambda, or a particular push provider are approved unless the final architecture records that decision.
- Do not introduce a framework, database, cloud service, external dependency, architectural style, or deployment component without explaining the need and asking for human approval through an ADR or explicit team decision.
- Prefer the simplest design that satisfies the PRD and ASRs.
- Do not introduce microservices or external brokers for speculative scalability.

## 16. Testing expectations

Add tests for business rules and boundaries, not only happy-path screens.

At minimum, cover:
- cross-user authorization and object ownership;
- account linking and 2FA enforcement;
- session expiry and remote revocation;
- account deletion recovery and finalization;
- Classroom sync isolation from manual deadlines;
- failed sync preserving imported records;
- deadline completion cancelling reminder;
- deadline changes rescheduling reminders;
- no reminder for missing due time or less-than-24-hour catch-up;
- course/date filters returning chronological results;
- file reference deletion versus last-reference Trash behavior;
- folder deletion with shared files;
- duplicate filename and rename collision rules;
- quota enforcement with concurrent uploads;
- upload success followed by metadata failure;
- interrupted streaming and Range download behavior;
- S3 deletion failure retaining cleanup work;
- 7-day Trash purge and 15-day account deletion cleanup.

Do not claim that tests prove an external provider's delivery guarantee unless that behavior is actually verified.

## 17. Handling ambiguity and changing requirements

When a requirement or architecture detail is unclear:
1. Identify the exact ambiguity and the affected PRD/architecture/ADR statements.
2. Explain the practical impact and plausible alternatives.
3. Ask the team for a decision before implementing irreversible behavior or introducing new architecture.
4. Record accepted architectural changes in an ADR and update `architecture.md`/this file as needed.
5. Update the PRD only when product behavior changes and obtain required TA validation.

Do not:
- silently change requirements;
- mark proposals as accepted;
- invent retry policies, timezone rules, deletion reconciliation, or delivery guarantees;
- add unapproved technology;
- overwrite user data or cloud objects without the defined safeguards;
- weaken authorization or ownership checks for convenience.

## 18. Required agent behavior

Before implementation:
- inspect the existing repository and documents;
- summarize the relevant requirements and accepted decisions;
- identify conflicts or missing decisions;
- propose a small plan consistent with the architecture.

During implementation:
- preserve the agreed layer boundaries;
- keep changes focused;
- add/update tests;
- report any necessary architectural change rather than making it silently.

After implementation:
- summarize changed files and behavior;
- identify tests run and their outcomes;
- disclose assumptions, unresolved issues, and deviations;
- never claim a feature or test is complete when it is not.

**Final rule:** The AI coding agent implements the team's architecture; it does not independently redefine the product or architecture.
