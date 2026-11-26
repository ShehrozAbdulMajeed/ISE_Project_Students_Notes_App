# ADR-003: Durable Independent Reminder Scheduling and Delivery

- **Status:** Accepted
- **Date:** 2026-11-15
- **Decision owners:** Project team
- **Scope:** Reminder creation, scheduling, rescheduling, cancellation, persistence, and push delivery for all eligible deadlines

## Context

The validated PRD requires an independent reminder exactly 24 hours before each eligible deadline. TA Requirement 1 extends this to manual deadlines. TA Requirement 2 requires cancellation of a pending reminder when a deadline is marked completed, while retaining the deadline. Deadline changes require rescheduling. If the calculated reminder time has already passed when a deadline is first created/imported/changed, no catch-up reminder is sent.

The system supports multiple devices and may restart or redeploy while reminders are pending. In-memory timers alone are therefore insufficient. The team selected push-only reminder delivery. The provider and device-registration schema have not yet been selected.

The original draft mentioned both combining simultaneous reminders and independent reminders. The independent-reminder requirement is the governing decision; reminders must not be combined.

## Decision drivers

- One independent reminder per eligible deadline.
- Reminder work survives application restarts.
- Deadline edits, deletion, and completion update reminder state reliably.
- Duplicate processing and duplicate sends are minimized.
- Delivery is requested through push notifications without claiming control over device display.

## Alternatives considered

1. **In-process timers only.**
   - Advantages: simple to prototype.
   - Disadvantages: lost on restart, unsuitable for long delays, weak audit/recovery behavior.
2. **Durable reminder records/jobs in PostgreSQL with backend workers.**
   - Advantages: survives restarts, supports cancellation/rescheduling/status tracking, no additional broker required.
   - Disadvantages: requires worker coordination, locking, idempotency, and failure handling.
3. **External managed scheduler/queue.**
   - Advantages: managed scheduling and potential scaling.
   - Disadvantages: provider dependency and operational complexity not justified for the initial scope.

## Decision

Use a **durable reminder record/job** for each eligible deadline. Store reminder state in PostgreSQL and process it through backend background workers.

The reminder is scheduled for `due_at - 24 hours`, using the applicable deadline time interpretation. Maintain one independent reminder per deadline. Do not combine simultaneous reminders.

The reminder lifecycle includes at least:
- `PENDING` — waiting for its scheduled time;
- `SENT` — the provider accepted the delivery request;
- `FAILED` — delivery request processing failed and requires the approved failure policy;
- `CANCELLED` — no longer eligible for delivery.

The `SENT` state means the push provider accepted the request; it does not prove that the operating system displayed the notification to the user.

When a deadline's due time changes, update its pending reminder. When a deadline is deleted or marked completed, cancel its pending reminder. If the reminder time is already in the past when a deadline is created/imported/changed, do not send a catch-up reminder. Deadlines with no due time and past deadlines receive no new reminder.

Use durable worker processing and idempotency safeguards. Critical reminder state changes must be coordinated with deadline changes using a transactionally safe mechanism (for example, a persisted work/outbox record or an equivalent design). Do not rely solely on a transient in-memory event.

## Rationale

A persistent job model survives backend restarts and supports lifecycle changes. One job per deadline preserves the independent-reminder requirement. A provider adapter isolates push-provider details. Persisted coordination prevents deadline state and reminder state from silently diverging after a process failure.

## Consequences

### Positive
- Pending reminders survive application restarts.
- Every eligible deadline has an independently managed reminder.
- Deadline edits, deletion, and completion can reschedule/cancel work.
- Failure state can be inspected and processed according to a defined policy.

### Negative / risks
- Background workers require safe claiming/locking and idempotent processing.
- Exactly-once delivery cannot be guaranteed merely by database state if the external provider's response is ambiguous.
- Actual display depends on device permissions, connectivity, and operating-system behavior.
- Push delivery across multiple devices requires device registration/subscription management.

## Explicitly unresolved

The following are intentionally not decided by this ADR:
- Exact timezone source and daylight-saving transition behavior for `due_at - 24 hours`.
- Retry count, retry interval, and backoff policy for provider failures.
- Behavior when a deadline is edited after its reminder has already been sent.
- Behavior when a completed deadline is later marked incomplete.
- Push provider and exact device registration/subscription schema.
- Whether a provider supports delivery receipts and how they should be interpreted.

Do not invent these details in implementation. Raise them for team decision before they affect behavior.

## Related documents

- `architecture.md`, Sections 3, 5, 6, 8, and 9.
- `AGENTS.md`, Sections 13 and 14.
- ADR-002 and ADR-004.
