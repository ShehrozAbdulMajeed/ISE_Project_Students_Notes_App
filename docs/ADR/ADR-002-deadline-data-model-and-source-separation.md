# ADR-002: Unified Deadline Model and Source Separation

- **Status:** Accepted
- **Date:** 2026-11-15
- **Decision owners:** Project team
- **Scope:** Google Classroom-imported deadlines, manually created deadlines, completion state, and shared deadline behavior

## Context

The validated PRD includes Google Classroom deadline import. TA Requirement 1 adds manual personal deadline create, edit, and delete using title, course, due date, and due time. Manual deadlines appear alongside imported deadlines, remain unaffected by Classroom synchronization, and receive independent reminders.

TA Requirement 2 adds completion state: users can mark individual deadlines completed or incomplete; completed records remain stored and visually distinguished; completing a deadline cancels its pending reminder.

TA Requirement 3 requires course and due-date-range filtering across both deadline sources, with chronological results. These shared behaviors favor a common deadline model, but synchronization must never overwrite manual records.

## Decision drivers

- One combined deadline list across both sources.
- Consistent filtering, completion, sorting, and reminder behavior.
- Strict isolation of Classroom synchronization from manually owned records.
- Clear ownership and provenance for auditing and safe synchronization.

## Alternatives considered

1. **One unified Deadline table/entity with explicit source provenance.**
   - Advantages: common list/query model and shared completion/reminder behavior.
   - Disadvantages: synchronization must strictly scope writes to Classroom-origin records.
2. **Separate tables for Classroom and manual deadlines.**
   - Advantages: physical separation reduces accidental cross-source writes.
   - Disadvantages: duplicates list, filter, completion, and reminder logic; queries must union both sources.
3. **Unified table without explicit provenance.**
   - Advantages: superficially simple schema.
   - Disadvantages: source ownership becomes implicit and unsafe for synchronization.

## Decision

Use one logical **Deadline** entity/table with an explicit source marker, for example:

- `source_type`: `CLASSROOM` or `MANUAL`;
- internal deadline ID and `user_id`;
- internal `course_id`;
- title;
- nullable `due_at` for Classroom records where no due date/time is supplied; manual deadlines require a due date and time;
- nullable external Classroom assignment identifier for imported records;
- completion state, such as `is_completed` and `completed_at`;
- created/updated timestamps and relevant sync metadata.

Use separate application operations for manual deadline CRUD and Classroom synchronization. Classroom synchronization may create, update, or remove only Classroom-origin records. It must never modify or delete a `MANUAL` record. Manual deadline operations must not call Classroom write operations.

Both source types use the same deadline listing, completion, filtering, chronological ordering, and reminder rules.

A manual course name must not automatically associate with a same-named Classroom course. Course association is explicit. Internal course identifiers are used for filtering; the exact UI and matching workflow may be specified separately.

## Rationale

A unified model avoids duplicated business logic and naturally supports a combined deadline list. Explicit provenance provides the safety boundary for sync. Completion can be represented once and consistently applied to both sources.

## Consequences

### Positive
- Imported and manual deadlines can be listed and filtered together.
- Each deadline can have its own reminder.
- Completion behavior is consistent across sources.
- Source-specific update rules are explicit and testable.

### Negative / risks
- Every sync update/delete must enforce `source_type = CLASSROOM` and the correct integration/owner scope.
- Classroom and manual deadlines have different validation rules.
- Course identity must be stable even when display names are duplicated or changed.
- Reconciliation behavior for Classroom assignments that disappear or become inaccessible needs a precise sync policy.

## Invariants

- Manual create/edit/delete does not invoke Classroom write operations.
- Classroom sync never mutates or deletes manual records.
- Manual deadlines require title, course, due date, and due time.
- Missing Classroom due dates are not invented; such records do not receive reminders.
- A date-only Classroom deadline is interpreted as 11:59 PM under the applicable time context.
- Completed deadlines remain stored and are visually distinguished.
- Completing a deadline cancels its pending reminder.
- Completion does not imply automatic Classroom submission-status processing.
- Both sources are eligible for course/date filtering and chronological retrieval.

## Open details

- Exact course association UX and handling when a linked Classroom course is renamed.
- Exact reconciliation behavior for assignments removed or made unavailable by Classroom.
- Timezone interpretation for date-only Classroom assignments is governed by the reminder/timezone decision and must not be guessed.

## Related documents

- `architecture.md`, Sections 3, 5, 7, and 8.
- `AGENTS.md`, Sections 12 and 13.
- ADR-003 and ADR-004.
