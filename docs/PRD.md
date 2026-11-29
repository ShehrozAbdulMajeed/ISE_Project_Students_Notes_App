# Product Requirements Document (PRD)
## Student Notes and Deadline Management Application

**Document status:** Reconstructed submission index / working baseline
**Project:** SE_3A_Delivarable_2 and Deliverable 4 implementation
**Important provenance statement:** The detailed source currently preserved in this repository is `docs/ADR/PRD-reconstructed-working-draft.md`. That source explicitly identifies itself as a reconstructed working draft, not a verbatim copy of the original validated PRD. This file does not upgrade its status or claim that every requirement was validated. Retain the source document and its provenance note.

## 1. Purpose
The application helps students organize academic notes, files, folders, courses, and deadlines in one place. It supports manual deadlines and Google Classroom assignment import, with reminders and cloud-backed file storage.

## 2. Primary user
The documented initial target is a student managing university coursework, notes, and due dates. The original requirements were scoped using an interviewed third-semester student. The application is intended for individual student accounts; each user's private records must be isolated.

## 3. Functional scope represented in the reconstructed PRD
- Account registration and authentication, sessions, email verification, and related account lifecycle requirements.
- Cloud file storage for PDF, DOCX, TXT, PPTX, JPG/JPEG, and PNG.
- Nested folders, manual folder creation, optional keywords, and search.
- Google Classroom connection and assignment synchronization/import.
- Manual deadline creation and management.
- Deadline filtering, completion state, source distinction, and chronological presentation.
- Reminders scheduled 24 hours before a deadline, with defined handling for deadlines less than 24 hours away or without a due date.
- Storage overview, a 500 MiB per-user quota, a low-storage warning below 15%, and prevention of uploads that exceed quota.
- Trash, restoration, seven-day retention, and permanent deletion behavior.
- Offline access expectations for previously downloaded files, without offline editing.

## 4. Key business rules captured in the source
- A date-only deadline is treated as due at 11:59 PM.
- A deadline with no due date does not receive a reminder.
- If less than 24 hours remain when a deadline is created or synchronized, the 24-hour reminder is skipped rather than sent late.
- Classroom assignments are synchronized daily; the implementation schedules the daily sync at 2:00 AM Pakistan time.
- Per-user storage quota is 500 MiB. Uploads that would exceed the quota are blocked.
- Trash retention is seven days, after which eligible items are purged.
- Private file objects are stored in S3 and accessed through backend-controlled operations.

## 5. Acceptance and implementation status
This PRD describes the intended scope, not a claim that every requirement is implemented. See `Final Project Report.md` and `final plan.md` for the implementation status and known gaps. In particular, advanced account lifecycle features, Google sign-in, production email delivery, upload queue/progress, shared file references, and some offline capabilities are not confirmed as implemented.

## 6. Source and traceability
- Detailed reconstructed requirements: `ADR/PRD-reconstructed-working-draft.md`
- Accepted architecture decisions: `ADR/ADR-001` through `ADR/ADR-005`
- Slice-level evidence: `Evidence/`
- Implementation and test summary: `Final Project Report.md`

**Submission note:** If the original validated PRD is recovered, replace or supplement this index with that original and preserve the reconstruction as supporting history. Do not silently relabel a reconstruction as the original.
