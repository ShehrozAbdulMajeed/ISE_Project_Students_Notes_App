# ADR-004: Server-Side Deadline Filtering and Chronological Retrieval

- **Status:** Accepted
- **Date:** 2026-11-15
- **Decision owners:** Project team
- **Scope:** Deadline listing, course filtering, due-date-range filtering, clear-all behavior, and completion display

## Context

TA Requirement 3 requires users to filter imported and manually created deadlines by course and due-date range. The displayed results must contain only matching deadlines and be chronological. Clearing all filters restores the complete deadline list.

TA Requirement 2 requires completed deadlines to remain stored and be visually distinguished. Completion is therefore a state on a deadline, not a filter that implicitly deletes or hides the record.

The feature must behave consistently across Classroom and manual sources. Filtering should remain correct as the data grows and if pagination is introduced.

## Decision drivers

- Consistent filtering across both deadline sources.
- Chronological results for filtered views.
- One authoritative interpretation of filter predicates.
- Efficient retrieval and compatibility with pagination.
- Retention and visibility of completion state.

## Alternatives considered

1. **Client-side filtering after fetching all records.**
   - Advantages: simple for a small dataset and responsive after initial fetch.
   - Disadvantages: unnecessary data transfer, poor pagination behavior, and risk of inconsistent filtering.
2. **Server-side filtering and sorting through the Deadlines service/repository.**
   - Advantages: one authoritative query behavior, applies before pagination, and can use database indexes.
   - Disadvantages: requires defined query parameters and careful query/index design.
3. **Dedicated search/index service.**
   - Advantages: supports complex large-scale search.
   - Disadvantages: unnecessary infrastructure for simple course/date predicates.

## Decision

Implement **server-side course and due-date-range filtering** in the Deadlines application service/repository. Apply the same predicates to both `CLASSROOM` and `MANUAL` deadlines.

When filters are active:
- return only matching deadlines;
- sort by due date/time ascending (soonest first);
- include completion state in each returned record so the client can distinguish completed and pending items;
- apply filtering and ordering before pagination, if pagination is used.

Provide a clear-all operation/action that removes every active filter and retrieves the complete deadline list under the normal list behavior.

The architecture does not prescribe course-grouped filtered results. Filtered results must be chronological as required by the TA. Do not add a separate course-grouped mode unless the team explicitly approves it and ensures it does not override this requirement.

## Rationale

Server-side filtering provides consistent behavior and avoids requiring the client to download every deadline. Sorting before pagination ensures pages represent one coherent chronological result. Including completion state preserves the ability to distinguish completed deadlines without deleting them.

## Consequences

### Positive
- Manual and Classroom deadlines are filtered consistently.
- Filtered results have predictable chronological order.
- Clear-all restores the full list.
- Completion remains independent of source and filtering.

### Negative / risks
- Course identity and display-name matching must be stable.
- Date-range interpretation must be consistent across client and backend.
- Query indexes should be chosen based on actual query patterns.
- Pagination must preserve the same ordering across pages.

## Explicitly unresolved

- Whether selected date-range endpoints are inclusive.
- Which timezone defines a user-selected date range.
- Whether the course filter permits one course or multiple courses.
- Whether completed deadlines are included by default in the unfiltered list (records must remain available; default presentation is a separate product detail).
- Tie-breaking when two deadlines have the same due timestamp.

Do not silently choose these semantics if they affect user-visible behavior. Record the team's decision and update the PRD/ADR if needed.

## Related documents

- `architecture.md`, Sections 3, 5, 7, and 8.
- `AGENTS.md`, Sections 12 and 13.
- ADR-002 and ADR-003.
