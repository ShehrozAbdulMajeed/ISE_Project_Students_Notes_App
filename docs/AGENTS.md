# AGENTS.md â€” Student Notes and Deadline Management Application

## Mission
Make focused, secure, testable changes to the Student Notes and Deadline Management Application while preserving the accepted architecture and documented product decisions.

## Source-of-truth order
When documents conflict, use this order:
1. Explicitly accepted ADRs in `docs/ADR/ADR-*.md`.
2. Current implementation and committed database migrations for what exists today.
3. The detailed reconstructed PRD at `docs/ADR/PRD-reconstructed-working-draft.md`, with its provenance caveat.
4. `docs/architecture.md` and `docs/final plan.md`.
5. Earlier working drafts and historical evidence.

Do not claim that a reconstructed PRD is the verbatim original validated PRD.

## Architecture constraints
- Keep the React/TypeScript frontend separate from the Node.js/Express/TypeScript backend.
- Use REST APIs between frontend and backend.
- Use PostgreSQL through Prisma for persistent application data.
- Keep S3 objects private and access them through backend-controlled operations.
- Preserve user ownership checks on every user-specific resource.
- Follow the existing layered backend organization and established repository conventions. Inspect the current source tree before creating directories or moving modules.
- Avoid adding microservices, external message brokers, or new infrastructure without an explicit team decision.

## Security requirements
- Never commit `.env` files, credentials, OAuth tokens, session tokens, private keys, or push subscription secrets.
- Never log raw passwords, session tokens, OAuth tokens, or secret key material.
- Validate all user input on the backend.
- Enforce authenticated user ownership on database and file operations.
- Keep S3 buckets private and do not introduce public object access.
- Treat uploaded files as untrusted. Existing signature checks do not replace malware scanning.
- Use secure cookie/session settings appropriate to the deployment environment.

## Database and API changes
- Use Prisma schema changes and committed migrations for database changes.
- Do not edit an already-applied migration to change its historical meaning; create a new migration.
- Keep manual and Classroom-sourced deadlines distinguishable.
- Preserve the reminder scheduling rules in ADR-003 and the product requirements.
- Make quota reservations and storage usage updates safe against concurrent uploads.
- Return appropriate errors without exposing another user's resource existence or private data.

## Files and storage
- Validate supported file types using content signatures where available, not only filename extensions.
- Preserve private S3 storage and backend-mediated download.
- Maintain quota enforcement and Trash retention behavior.
- Do not claim upload queue/progress, resumable frontend downloads, malware scanning, or shared-file references unless implemented and tested.

## Reminders and integrations
- Respect the 24-hour reminder rule and skip reminders when less than 24 hours remain.
- Respect browser notification permission and handle unavailable/expired subscriptions safely.
- Keep Classroom OAuth state and token handling secure.
- Do not conflate Google Classroom OAuth with Google Sign-In.

## Workflow
1. Inspect relevant code, tests, migrations, and accepted ADRs before changing behavior.
2. Identify affected slices and integration dependencies.
3. Make the smallest coherent change.
4. Add or update automated tests.
5. Run the relevant tests and production build.
6. Review `git diff`, `git diff --check`, and repository status.
7. Update evidence and documentation when behavior or decisions change.
8. Never claim a test passed unless it was actually run and its result recorded.

## Known scope caveat
The PRD is a reconstructed working draft and contains requirements beyond the current implementation. Consult `docs/Final Project Report.md` and `docs/final plan.md` for the honest implemented/partial/not-confirmed breakdown.
