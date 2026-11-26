# Architecture Context — Student Notes and Deadline Management Application

**Document status:** Working architecture baseline for Deliverable 3  
**Prepared:** 15 November 2026  
**Primary inputs:** Team-validated PRD (including TA additions), team architecture discussions, and ADR-001 through ADR-005  
**Scope:** Architecture context for a fresh AI coding agent to propose an initial project structure. This document does not authorize implementation or settle every open product/technical detail.

---

## 1. System overview

The Student Notes and Deadline Management Application is a centralized application for a student to organize academic files and folders, view deadlines imported from Google Classroom, create personal deadlines, and receive independent deadline reminders.

The system uses a **client-server architecture**:

- A separate client application presents the interface and communicates with the backend through REST APIs.
- A backend application owns business rules, authorization, integrations, file operations, deadline operations, and reminder scheduling.
- PostgreSQL is the authoritative store for application records and metadata.
- Amazon S3 stores the actual file contents.
- Google Classroom is an external source of imported course and assignment data.
- Device push notifications are the delivery channel for deadline reminders.

The backend is organized using a **conventional layered structure with global layer directories**, rather than feature-first top-level directories. Responsibilities such as Files and Folders, Deadlines, Reminders, Accounts, and Classroom Integration remain distinct at the service/domain level, but their code is placed within the agreed global layers.

The initial system should remain a manageable application deployment. Background workers may run as part of the backend application/deployment initially; microservices and a separate message broker are not part of the baseline.

### 1.1 High-level architecture

```mermaid
flowchart TB
    U[Student]
    subgraph Client["Client Application"]
        UI[User Interface]
        CACHE[Limited local cache]
    end

    subgraph Backend["Backend Application"]
        API[REST API / Routes]
        CTRL[Controllers]
        SVC[Application Services]
        DOMAIN[Domain Rules]
        REPO[Repositories]
        WORKER[Background Workers]
        ADAPTERS[External Provider Adapters]
    end

    DB[(PostgreSQL)]
    S3[(Amazon S3)]
    GC[Google Classroom API]
    PUSH[Device Push Notification Service]

    U --> UI
    UI <--> CACHE
    UI <-->|HTTPS REST| API
    API --> CTRL --> SVC --> DOMAIN
    SVC --> REPO
    REPO <--> DB
    SVC --> ADAPTERS
    ADAPTERS <--> S3
    ADAPTERS <--> GC
    WORKER --> SVC
    WORKER --> DB
    WORKER --> ADAPTERS
    ADAPTERS --> PUSH
```

The diagram is logical, not a deployment topology or a final technology specification. The exact client framework, backend framework, hosting arrangement, push provider, and worker scheduling technology remain subject to explicit team approval.

---

## 2. Architectural goals and constraints

The architecture should:

1. Keep user files, folder organization, deadlines, and account data centralized so they can be accessed across devices.
2. Protect each user's records and files through backend-enforced authentication and ownership checks.
3. Support both Google Classroom-imported and manually created deadlines without allowing Classroom synchronization to overwrite manual records.
4. Schedule one durable, independent reminder per eligible deadline.
5. Support filtering and chronological retrieval consistently across both deadline sources.
6. Store file bytes separately from relational metadata while preserving shared folder references and the seven-day Trash lifecycle.
7. Make external provider dependencies replaceable behind interfaces/adapters.
8. Remain understandable, testable, and manageable for a student project.
9. Avoid unnecessary distributed-system complexity, microservices, and external brokers in the initial architecture.

### 2.1 Key constraints

- PostgreSQL is the selected relational database.
- Amazon S3 is the selected object-storage provider.
- The frontend must not communicate directly with S3. File operations are mediated by the backend.
- Google Sign-In and Google Classroom authorization are separate concerns. A user may use the application without connecting Classroom.
- Classroom synchronization is daily; the baseline does not provide a manual sync action.
- The application does not edit file contents and does not promise preview, OCR, or in-app document editing.
- Offline support is limited to viewing previously downloaded files through the device's file-opening capability. Offline editing and conflict resolution are out of scope.
- The baseline uses push notifications. It does not require a persistent in-app notification history.
- The system must not treat client-supplied user IDs as proof of ownership.
- No technology should be treated as approved solely because it appears in an earlier member proposal. PostgreSQL and Amazon S3 are explicitly selected; other implementation technologies require team confirmation.

---

## 3. Architectural significant requirements and drivers

The table focuses on requirements that materially influence structure, boundaries, persistence, integration, or runtime behavior. It is not intended to classify every functional requirement as an ASR.

| ID | Source requirement / decision | Why significant | Architectural concern |
|---|---|---|---|
| ASR-01 | Validated PRD: Google sign-in and protected user-specific application data; later team decisions define a single internal user identity, multiple device sessions, and server-side ownership enforcement. | Authentication and ownership affect every protected operation and every persisted record. | Central account/session handling; backend authorization; user ownership constraints across repositories and storage operations. |
| ASR-02 | Validated PRD: cloud file storage, multi-device access, supported uploads, upload progress/retry, storage visibility, shared file references, and seven-day Trash. | File bytes, metadata, references, capacity, and deletion span different persistence systems and lifecycles. | Files/Folders services; PostgreSQL metadata; S3 object adapter; cleanup/reconciliation jobs; backend-mediated streaming. |
| ASR-03 | Validated PRD: nested folders, optional folder keyword, and global folder search. | Folder organization and search depend on a consistent relational hierarchy and ownership model. | Folder repository and domain rules; parent-child constraints; indexed user-scoped search; metadata remains in PostgreSQL. |
| ASR-04 | Validated PRD plus TA Requirement 1: import Classroom deadlines and support independent manual deadline create/edit/delete; manual records remain unaffected by Classroom sync. | Two sources share list, filter, completion, and reminder behavior but have different ownership and update rules. | Unified Deadline model with explicit source provenance; separate manual CRUD and Classroom synchronization operations; strict sync scoping. |
| ASR-05 | Validated PRD: daily Classroom synchronization; failures retain existing deadlines; authorization expiry requires reconnection. | External API availability and authorization can affect imported data but must not corrupt existing user data. | Classroom integration adapter; durable integration credentials/state; sync records; controlled reconciliation and failure isolation. |
| ASR-06 | Validated PRD and TA Requirement 1: one independent reminder exactly 24 hours before each eligible deadline; deadline changes reschedule it; missed reminder times do not trigger catch-up notifications. | Reminders may be scheduled far in advance and must survive process restarts and deadline lifecycle changes. | Durable reminder records/jobs, worker processing, idempotency, cancellation/rescheduling, notification adapter. |
| ASR-07 | TA Requirement 2: completion is retained as deadline state, visually distinguished, and cancels a pending reminder. | Completion must affect reminder behavior without deleting the deadline or losing its history. | Completion state in the shared Deadline model; coordinated reminder cancellation; explicit service operation/event handling. |
| ASR-08 | TA Requirement 3: course and due-date-range filters apply to both deadline sources; filtered results are chronological; clear-all restores the full list. | Filtering must have consistent semantics across imported and manual data and should work with pagination. | Server-side deadline query; course identity strategy; date-range semantics; indexes; chronological ordering before pagination. |
| ASR-09 | Team decision: PostgreSQL is authoritative for application records; S3 stores file bytes; S3 access is backend-only. | The application must coordinate two stores without assuming a cross-system atomic transaction. | Repository and storage adapter boundaries; compensating cleanup; persistent cleanup jobs; reconciliation. |
| ASR-10 | Team decision: client-server REST architecture with conventional global backend layer directories; avoid unnecessary microservices. | The system needs clear responsibilities without distributed deployment complexity. | Separate client/backend applications; REST boundary; layered backend; explicit service interfaces and dependency direction. |

---

## 4. Selected architectural style and rationale

### 4.1 Client-server architecture

The client and backend are separate applications. The client handles presentation and user interaction; the backend owns authoritative business rules, data access, authorization, integrations, and background processing.

REST APIs form the client-server boundary. The client must not directly access PostgreSQL, S3, or Google Classroom APIs using privileged application credentials.

**Rationale:** Centralized data and multi-device access require a server-side authority. Keeping business rules on the backend also makes ownership, sync, reminder, and file lifecycle behavior consistent across clients.

### 4.2 Layered backend organization

The backend uses global layer directories, with dependencies flowing inward:

1. **Routes / API layer:** Defines REST endpoints, request parsing, and route-level middleware.
2. **Controllers:** Translate HTTP requests into application-service calls and shape responses. Controllers should not contain business rules or direct database/provider logic.
3. **Services / application layer:** Coordinates use cases and transactions across domain rules, repositories, and provider interfaces.
4. **Domain layer / models:** Holds core entities, invariants, and business rules independent of HTTP and provider SDKs.
5. **Repositories:** Encapsulate PostgreSQL queries and persistence operations.
6. **Adapters / integrations:** Encapsulate S3, Google Classroom, and push-notification provider interactions.
7. **Workers / jobs:** Execute durable scheduled work such as daily Classroom sync, reminder delivery, and Trash cleanup.
8. **Middleware / configuration / shared utilities:** Provide authentication, authorization support, validation, error handling, configuration, and cross-cutting concerns.

Illustrative global directory structure:

```text
backend/
  routes/
  controllers/
  services/
  domain/
  models/
  repositories/
  adapters/
    storage/
    classroom/
    notifications/
  workers/
  jobs/
  middleware/
  config/
  shared/
```

This is an architectural illustration, not a mandate for exact filenames or framework conventions. The team selected global layer directories rather than top-level feature folders. Feature responsibility should still be clear in service names, domain objects, interfaces, and tests.

### 4.3 Internal communication

Use direct service/interface calls when a caller needs the result immediately. Use persisted internal events or durable jobs for independent follow-up work.

For example, marking a deadline completed must update the deadline and cancel its pending reminder reliably. That critical behavior must not depend only on a transient in-memory event that could be lost on process failure. Use a transactionally safe approach (such as a persisted job/outbox record or an equivalent reliable mechanism) where a cross-operation failure would otherwise leave inconsistent state.

No external message broker is required in the initial baseline.

---

## 5. Components, responsibilities, and boundaries

| Component | Main responsibilities | Owns / coordinates | Must not do |
|---|---|---|---|
| Client application | Screens, forms, local interaction state, upload/download progress display, filters, completion display, limited offline access to previously downloaded files. | Presentation state and permitted local cache. | Bypass backend authorization; access PostgreSQL or privileged S3 APIs directly; implement authoritative business rules. |
| REST/API layer | Expose authenticated endpoints; validate request shape; invoke controllers. | HTTP contract and middleware chain. | Contain domain logic or issue direct SQL/S3/Classroom calls. |
| Account and session services | Registration/sign-in, Google sign-in association, email verification/recovery, optional TOTP, session creation/revocation, account deletion lifecycle. | Users, authentication methods, sessions, two-factor configuration, recovery codes, pending email changes. | Treat matching email alone as proof that two sign-in methods belong to the same account. |
| Files and Folders services | Upload/download orchestration, folder hierarchy, folder keywords/search, file references, move/rename rules, Trash and restore behavior, storage usage. | File/folder metadata and references in PostgreSQL; coordinates S3 object operations through adapter. | Store file bytes in PostgreSQL; call S3 directly from controllers; delete an object while another reference remains. |
| Storage adapter (`FileStorageProvider`) | Encapsulate S3 object operations, streaming, capacity/provider responses, and provider-specific errors. | S3 object operations and object identifiers. | Own folder hierarchy, file-reference rules, or user-facing authorization decisions. |
| Deadlines service | Manual deadline CRUD, unified deadline listing, completion state, course/date filtering, chronological retrieval. | Deadline records and source/provenance rules. | Allow Classroom sync to mutate manual deadlines. |
| Classroom integration service/adapter | OAuth authorization lifecycle, daily import/sync, mapping Classroom courses and assignments, recording sync outcomes. | Classroom integration state, sync records, imported course/assignment identifiers. | Modify manual deadlines or discard existing imported data merely because a sync attempt failed. |
| Reminders service | Create, reschedule, cancel, and track one reminder per eligible deadline. | Durable reminder state and scheduling rules. | Keep long-lived jobs only in process memory; combine separate deadline reminders. |
| Background workers | Process due reminder jobs, daily Classroom sync, and scheduled Trash cleanup. | Durable job claiming, retries, idempotent execution, and operational status. | Bypass the owning service's business rules. |
| Notification adapter | Request delivery through the selected device push provider and normalize provider responses/errors. | Provider-specific push integration. | Claim that a device visibly displayed a notification when only a delivery request was accepted. |

### 5.1 Dependency rules

- Routes depend on controllers.
- Controllers depend on application services.
- Services depend on domain rules, repository interfaces, and provider interfaces.
- Repositories encapsulate database access.
- Provider adapters encapsulate external SDK/API details.
- Domain rules must not depend on HTTP frameworks, PostgreSQL drivers, S3 SDKs, or Google API SDKs.
- Workers invoke application services and repositories through defined interfaces; they should not duplicate business logic.
- The client communicates with the backend through documented REST endpoints only.

---

## 6. Interfaces and principal interactions

### 6.1 Client-to-backend interface

The client uses authenticated HTTPS REST APIs. The API surface should be organized around application use cases, for example:

- account and session operations;
- folder and file operations;
- storage overview;
- deadline CRUD/list/completion/filter operations;
- Classroom connection status;
- account/session management.

Exact endpoint paths, payload schemas, status codes, pagination format, and API versioning are implementation design details and are not fixed by this architecture context.

### 6.2 Backend-to-PostgreSQL interface

Repositories provide persistence operations for application records. PostgreSQL is authoritative for user identity, sessions, folder hierarchy, file metadata/references, Trash state, deadlines, reminders, courses, Classroom integration metadata, sync records, and cleanup-job tracking.

Cross-user relationships must be prevented through ownership checks and suitable database constraints. The backend must derive the acting user from the authenticated session, not trust a user ID supplied by the client.

### 6.3 Backend-to-S3 interface

The Files and Folders services call a `FileStorageProvider` abstraction. The initial provider implementation is Amazon S3.

- Uploads are streamed through the backend; the entire file should not need to be held in application memory.
- After successful object upload, the backend records metadata in PostgreSQL.
- If S3 upload succeeds but metadata persistence fails, the backend attempts compensating object cleanup and retains enough operational information to reconcile failures.
- Downloads are backend-mediated and ownership-checked.
- Resumable downloads using HTTP Range are part of the agreed design direction; the backend verifies object identity/version where applicable and supports correct partial-content behavior.
- Resumable uploads are not approved in the baseline.
- S3 operations must not be performed inside a PostgreSQL transaction.
- Object deletion is asynchronous/retriable. The database must not report permanent deletion as complete until S3 deletion is confirmed.

### 6.4 Backend-to-Classroom interface

The Classroom adapter encapsulates OAuth tokens and Google Classroom API calls. The integration service performs daily synchronization and maps external courses/assignments to internal records.

A failed sync must preserve the last known imported deadlines. An expired authorization requires the user to reconnect. Classroom synchronization is restricted to records whose provenance is `CLASSROOM`.

### 6.5 Backend-to-push interface

The Reminders service/worker requests a push notification through a provider adapter. The provider is not selected in this architecture baseline. Device permission and operating-system behavior remain outside the application's guarantee.

---

## 7. Data ownership and storage responsibilities

### 7.1 PostgreSQL

PostgreSQL stores authoritative application data and metadata. The following are conceptual entities, not a finalized physical schema:

| Entity / record group | Responsibility |
|---|---|
| Users | Internal user identity, verified email, account status, deletion lifecycle. |
| AuthMethods | Email/password and Google sign-in methods associated with one internal user. |
| UserSessions | Independent server-managed sessions for devices, expiry, and revocation. |
| UserTwoFactor / RecoveryCodes | Optional authenticator-app TOTP configuration and one-time recovery-code hashes. |
| PendingEmailChanges | Pending email replacement and verification state. |
| Folders | User-owned nested folder hierarchy and optional keyword. |
| Files | One metadata record per underlying stored file, including owner and object identity. |
| FileReferences | Associations between a file and one or more folders; removal of one reference does not necessarily delete the file. |
| StorageUsage | Per-user storage accounting/usage information. |
| StorageCleanupJobs | Durable tracking of pending, failed, and completed object deletion/cleanup work. |
| Courses | Internal course identity used by deadlines and filtering; may represent Classroom-linked or manually entered courses. |
| Deadlines | Unified imported/manual deadline records, source provenance, due time, completion state, and ownership. |
| Reminders | Durable independent reminder state and scheduled time for a deadline. |
| ClassroomIntegrations | User's Classroom authorization and connection state; credentials/tokens must be protected. |
| ClassroomSyncRecords | History/status of daily synchronization attempts and their outcomes. |

A separate persistent in-app Notifications table is not required by the current push-only decision. Device push registration/subscription persistence may be needed for multi-device delivery, but its schema and lifecycle have not yet been approved.

### 7.2 Amazon S3

S3 stores the actual file bytes. PostgreSQL stores metadata and stable object identifiers/keys; folder structure and file references are not delegated to S3's folder-like key prefixes.

S3 objects must not be publicly accessible by default. The backend authorizes each operation and mediates access.

### 7.3 Unified deadline model

A single logical Deadline entity/table supports both sources. It includes explicit provenance, such as:

- `source_type`: `CLASSROOM` or `MANUAL`;
- an external Classroom identifier for imported records (nullable for manual records);
- internal user and course identifiers;
- title and due date/time;
- completion state and timestamps.

Manual CRUD and Classroom synchronization are separate operations. Classroom sync may create, update, or remove only Classroom-origin records. Both sources participate in the same list, filtering, completion, and reminder behavior.

### 7.4 Ownership and integrity

- Every user-owned record must be scoped to its owning internal user.
- The backend obtains the user identity from the authenticated session.
- A file reference and its file/folder must belong to the same user.
- A deadline and its course must belong to the same user.
- A reminder and its deadline must belong to the same user.
- Folder hierarchy must prevent cycles and cross-user parent relationships.
- Stable internal file IDs/object keys are used for references; expiring download URLs must not be treated as permanent file identity.

---

## 8. Key workflows and consistency boundaries

### 8.1 Upload

1. Client sends an upload request to the backend.
2. Backend authenticates the user, checks ownership/quota/format constraints, and streams the content to S3.
3. After S3 confirms the upload, backend stores file metadata and folder reference in PostgreSQL.
4. If metadata persistence fails, backend attempts compensating S3 cleanup and records/reconciles any cleanup failure.
5. Client receives success or a meaningful failure response and displays progress/result.

A duplicate upload filename receives the PRD's numbered suffix behavior. Do not silently overwrite an existing file.

### 8.2 Delete, Trash, and cleanup

1. Removing a folder reference does not delete the underlying file if other references remain.
2. When the last reference is removed, the file enters the seven-day Trash lifecycle.
3. A durable cleanup job tracks eventual permanent deletion.
4. After the retention period, a worker requests S3 object deletion.
5. Only after deletion is confirmed should the corresponding database metadata be permanently removed.
6. If S3 is unavailable, retain cleanup tracking and retry according to the eventual approved retry policy.

Do not put S3 deletion inside the database transaction that changes folder/reference state.

### 8.3 Deadline create/update/completion

- Manual deadline create/edit/delete is handled by the Deadlines service and does not invoke Classroom write operations.
- Classroom sync is restricted to Classroom-origin records.
- Creating or changing an eligible deadline creates or reschedules its independent reminder.
- Marking a deadline completed retains the deadline record and cancels its pending reminder.
- Deleting a deadline cancels its pending reminder.
- If the calculated reminder time is already past when the deadline is created/imported/changed, no catch-up reminder is sent.

### 8.4 Daily Classroom synchronization

1. A durable scheduled worker initiates the daily sync for connected users.
2. The integration adapter retrieves the relevant Classroom data.
3. The service reconciles only Classroom-origin deadline/course records.
4. Successful changes update the unified deadline model and associated reminders.
5. Failed synchronization records the failure and preserves the last known deadlines.
6. Expired authorization is surfaced as a reconnect requirement.

### 8.5 Filtering and retrieval

The Deadlines service applies optional course and due-date-range predicates to both sources. When filters are active, the result is chronological (soonest due first). Clearing all filters restores the complete deadline list. Completion state is included so the client can visually distinguish completed records.

---

## 9. Background processing and reliability

The initial architecture uses background workers within the backend application/deployment. Work that must survive restarts is represented durably in PostgreSQL rather than only in process memory.

Required categories of background work:

- daily Google Classroom synchronization;
- due reminder processing and delivery requests;
- seven-day Trash expiration and S3 cleanup;
- retry/reconciliation of failed provider operations where approved.

Workers must use safe job claiming/locking and idempotent processing to reduce duplicate effects. A worker restart must not silently lose pending reminder or cleanup work.

Critical state transitions must be reliable. For example, deadline completion and cancellation of a pending reminder must not be implemented as a best-effort in-memory event with no durable recovery path.

---

## 10. Security and privacy boundaries

- Authenticate requests before accessing protected resources.
- Enforce authorization and user ownership in backend services/repositories for every read or mutation.
- Never rely on client-provided user IDs, folder IDs, file IDs, or deadline IDs without verifying ownership and relationship constraints.
- Keep S3 objects private and mediate file access through the backend.
- Protect Classroom OAuth credentials/tokens at rest.
- Store password hashes, not plaintext passwords.
- Protect TOTP secrets with encryption and store recovery codes as hashes.
- Use secure session handling; the exact cookie/token implementation remains an implementation decision pending explicit approval.
- Re-authentication is required for sensitive account/authentication changes according to the agreed account rules.
- Account deletion is a delayed lifecycle: re-authenticate, revoke sessions, retain recoverable data for 15 days, permit cancellation during that period, then permanently delete account data and associated S3 files through reliable cleanup processing.
- Do not expose provider credentials or privileged storage operations to the client.

---

## 11. Explicitly unresolved decisions

The architecture must not invent answers to these points. They should be resolved in an ADR, requirements update, or implementation contract before the relevant behavior is finalized.

### 11.1 Deadline and reminder semantics

- Timezone used to interpret deadlines and calculate `due_at - 24 hours`, including daylight-saving transitions.
- Exact retry count and retry interval for failed reminder delivery.
- Behavior when a deadline is edited after its reminder has already been sent.
- Whether a date-range filter is inclusive at both ends and which timezone defines the selected dates.
- Whether the course filter supports one course or multiple courses.
- Course identity/matching between manually entered course names and Classroom-linked courses.
- Whether completed deadlines are included by default in the deadline list.
- Exact behavior for Classroom assignments removed or made unavailable during sync, beyond the established failure-preservation rule.

### 11.2 File and storage semantics

- Move-collision behavior remains open in the PRD; do not implement an earlier replacement proposal without formal reconciliation.
- Exact provider-capacity refresh strategy and how provider-reported capacity is reconciled with local usage accounting.
- Retry/backoff limits for failed S3 cleanup.
- Whether Trash counts against the displayed quota, if not already explicitly settled in the validated PRD.
- Push registration/device subscription model for delivering reminders to multiple devices.

### 11.3 Implementation and deployment choices

- Frontend and backend frameworks/languages beyond the explicitly approved decisions.
- Session transport details (for example, cookie/session-token mechanism).
- Hosting/deployment topology and scheduling technology.
- Push-notification provider.
- API versioning, pagination contract, logging/monitoring stack, and operational alert thresholds.

---

## 12. ADR references and reconciliation

The five supplied ADRs are currently marked **Proposed** in their source files. Their proposals should be considered alongside later explicit team decisions recorded in this architecture context. The team should update ADR statuses and text when it formally accepts or supersedes them.

| ADR | Topic | Architecture treatment |
|---|---|---|
| ADR-001 | Overall application architecture | The source proposes a modular monolith with feature-first organization and layered internals. The later explicit team decision selects client-server separation and conventional global backend layer directories. This document follows the later global-layer decision while retaining clear service/domain responsibility boundaries. The team should revise ADR-001 to remove the directory-structure conflict and record the accepted style precisely. |
| ADR-002 | Deadline data model and source separation | Adopt the proposed unified Deadline model with explicit `CLASSROOM`/`MANUAL` provenance and separate source-specific operations. Classroom sync must never mutate manual records. Course identity mapping remains open. |
| ADR-003 | Reminder scheduling and delivery | Adopt durable independent reminder jobs, one per eligible deadline, with rescheduling/cancellation and no catch-up delivery. Retry policy, timezone/DST, and post-send edit behavior remain open. Do not combine simultaneous reminders. |
| ADR-004 | Deadline filtering and chronological retrieval | Adopt server-side course/date filtering across both sources and chronological filtered results. Completion state remains available in returned records. Date boundaries, timezone, multi-course selection, and default completed visibility remain open. |
| ADR-005 | Cloud file storage and provider integration | Adopt object storage for bytes and relational storage for metadata/references/Trash, with a provider adapter. The selected provider is Amazon S3 and access is backend-only. Preserve shared-reference and seven-day Trash behavior; move-collision behavior remains open. |

---

## 13. Guidance for the AI coding agent

Use this document together with the validated PRD, approved `AGENTS.md`, and all five ADR files.

For the Deliverable 3 validation exercise:

1. Propose an initial project structure only.
2. Reflect the client-server boundary and conventional global backend layer directories.
3. Show where REST routes/controllers, services, domain rules, repositories, provider adapters, workers, middleware, and configuration belong.
4. Show clear responsibility boundaries for Accounts, Files/Folders/Storage, Deadlines, Reminders, and Classroom Integration without turning them into top-level feature-directory architecture.
5. Keep PostgreSQL and Amazon S3 responsibilities separate and make S3 access backend-only.
6. Include durable persistence for reminder jobs and storage cleanup work.
7. Do not add microservices, an external broker, or unapproved infrastructure.
8. Do not choose unapproved frameworks, providers, or implementation dependencies as though the team had selected them.
9. Do not silently resolve the open decisions listed in Section 11.
10. Identify any inconsistency between this document, the PRD, `AGENTS.md`, and ADRs rather than guessing which one to follow.
11. Do not implement the product or generate complete feature code during the initial structure proposal.

The human team will evaluate the proposed structure against the ASRs, dependency rules, responsibility boundaries, approved decisions, complexity, and unresolved requirements before accepting or refining it.
