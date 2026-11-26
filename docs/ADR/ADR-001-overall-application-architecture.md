# ADR-001: Client-Server Architecture and Layered Backend Organization

- **Status:** Accepted
- **Date:** 2026-11-15
- **Decision owners:** Project team
- **Supersedes:** The feature-first directory organization in the original proposed ADR-001
- **Scope:** Overall application structure, deployment boundary, backend organization, and internal communication

## Context

The Student Notes and Deadline Management Application requires centralized multi-device access to files, folder metadata, deadlines, Classroom imports, and reminders. Business rules must be enforced consistently regardless of which device a student uses. The project must remain understandable and manageable for a four-member student team.

The original proposal selected a modular monolith with feature-first top-level directories and layered internals within each feature. In later explicit team discussion, the team selected separate frontend and backend applications communicating through REST, and a conventional layered backend using global layer directories such as `routes/`, `controllers/`, `services/`, `repositories/`, and `models/`. This later decision resolves the earlier directory-organization conflict.

## Decision drivers

- Centralized authoritative data and multi-device access.
- Clear separation between presentation, application rules, persistence, and external providers.
- Easy defect isolation, testing, and maintainability.
- Avoidance of unnecessary distributed deployment and operational complexity.
- Reliable background processing for Classroom synchronization, reminders, and cleanup.

## Alternatives considered

1. **Single full-stack application with tightly coupled UI and server logic.**
   - Advantages: fewer application boundaries and potentially simpler initial setup.
   - Disadvantages: weaker separation of client/server responsibilities and less explicit API boundary.
2. **Separate client and backend applications with a layered backend.**
   - Advantages: clear client-server boundary, centralized authorization/business rules, explicit REST contracts, and conventional global layers.
   - Disadvantages: requires API contracts and coordination between client and backend.
3. **Microservices for files, deadlines, reminders, and integrations.**
   - Advantages: independent deployment and scaling.
   - Disadvantages: distributed transactions, network failure modes, service discovery, deployment/monitoring overhead, and unnecessary complexity for the current scope.

## Decision

Adopt a **client-server architecture** with separate client and backend applications. The client communicates with the backend through authenticated HTTPS REST APIs.

Organize the backend using a **conventional layered structure with global layer directories**, not feature-first top-level directory trees. The logical layers include:

- routes/API;
- controllers;
- application services;
- domain rules/models;
- repositories;
- integration/provider adapters;
- background jobs/workers;
- middleware, validators, configuration, and shared utilities.

Responsibilities remain conceptually distinct (Accounts, Files/Folders/Storage, Deadlines, Reminders, and Classroom Integration), but they are expressed through services, domain objects, interfaces, and tests within the agreed global layers.

Keep the initial backend as one manageable application/deployment. Background workers may run within the same application deployment initially. Do not introduce microservices or an external message broker without a new accepted ADR.

Use direct service/interface calls when the caller needs an immediate result. Use durable internal jobs or persisted events for independent follow-up work. Critical state changes must not depend solely on transient in-memory event delivery.

## Rationale

The client-server boundary supports centralized data and consistent authorization across devices. Conventional global layers make it easier for the team to locate and review code by responsibility and align with the team's explicit preference. A single backend deployment avoids distributed-system complexity while still allowing clear service/domain responsibilities and provider adapters.

## Consequences

### Positive
- One authoritative backend enforces business rules and ownership.
- Client and backend can be developed and tested separately.
- Global layers make dependency direction and code responsibilities visible.
- External services are isolated behind adapters.
- Background work can be durable without introducing a broker or microservices.

### Negative / risks
- REST contracts must remain consistent between client and backend.
- A single backend deployment does not provide independent scaling or failure isolation for each responsibility.
- Global layers can become crowded unless service names, interfaces, and tests preserve responsibility boundaries.
- Durable background work still requires idempotency, locking/claiming, failure tracking, and recovery.

## Constraints and implementation guidance

- Routes call controllers; controllers call application services.
- Controllers do not contain business rules or direct SQL/provider calls.
- Services coordinate domain rules, repositories, and provider interfaces.
- Repositories own database access; adapters own provider-specific calls.
- Do not allow one responsibility to reach into another responsibility's private repository; communicate through an application service/interface.
- The frontend must not access PostgreSQL or privileged S3 APIs directly.
- The exact frontend/backend frameworks, hosting platform, session transport, job scheduler, and push provider are not selected by this ADR unless separately approved.
- No external broker, microservices, or speculative infrastructure without an accepted ADR.
- For critical multi-step operations (for example, completing a deadline and cancelling its reminder), use a transactionally safe/persisted-work approach rather than best-effort in-memory events.

## Related documents

- `architecture.md`, Sections 1, 4, 5, 6, and 9.
- `AGENTS.md`, Sections 3–5 and 15.
