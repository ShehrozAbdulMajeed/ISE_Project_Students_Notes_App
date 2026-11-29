# Workflow Evidence Log

**Project:** Student Notes and Deadline Management Application
**Status date:** 29 November 2026
**Purpose:** Consolidate available evidence of planning, AI assistance, human decisions, implementation iterations, integration, and evaluation.

## 1. Evidence policy
This log records only evidence present in the repository, Git history, or reported test/manual verification. AI conversation summaries and planning artefacts document assistance and reasoning; they are not proof that a person independently performed a task. Missing prompts, screenshots, or test logs are identified as gaps rather than reconstructed as if contemporaneous.

## 2. Planning and context
- The team maintained a PRD reconstruction at `docs/ADR/PRD-reconstructed-working-draft.md`. It explicitly states that it is a reconstructed working draft, not the verbatim original validated PRD.
- The architecture context and AGENTS draft were created for architecture/AI-agent guidance and contain open decisions and some aspirational requirements. This submission includes reconciled summaries while preserving originals.
- Five ADRs are present under `docs/ADR/ADR-*.md`; repository inspection recorded all five as Accepted.
- The original `docs/plan.md` records Member 1's planned authentication and Classroom slices. Git history contains commit `c3398c1` dated 27 November 2026 for the plan. The original plan is retained as historical evidence; `final plan.md` records the final outcome.

## 3. Member 2 planning and AI-assisted work
Available evidence:
- `Evidence/member-2/planning.md` records an AI planning/review prompt using Google Gemini and the assigned deadline/reminder slices.
- `Evidence/member-2/decisions.md` records the reminder table agreement and coordination.
- `Evidence/member-2/work-log.md` records environment setup, planning, implementation, and testing activity.
- `Evidence/member-2/final-check.md` records the S06/S07/S08 numbering mismatch and evidence mapping.
- Slice records `Evidence/S04.md` through `Evidence/S08.md` and `Evidence/S17.md` provide acceptance criteria, implementation notes, assumptions, and test claims.
- Screenshots are preserved under `Evidence/member-2/` for S04 and S05.

## 4. Implementation and integration timeline from Git
The following commits provide traceable repository evidence. Author names are Git metadata, not a complete measure of effort.

| Date | Commit | Recorded activity |
|---|---|---|
| 26 Nov 2026 | `236fd8c` | Course and deadline Prisma models |
| 27 Nov 2026 | `7afc4ef` | Reminder schema and migration |
| 28 Nov 2026 | `b6efd20` | S04 view deadlines vertical slice |
| 28 Nov 2026 | `d77a110` | S04 backend entrypoint / frontend finalization |
| 28 Nov 2026 | `7d0418b` | S05 create deadline endpoint and validation |
| 28 Nov 2026 | `014eab5` | S05 create deadline form |
| 28 Nov 2026 | `00fba71` | S05 create deadline tests |
| 28 Nov 2026 | `22fcdad` | Reminder service, repository, transactional creation |
| 28 Nov 2026 | `45c3d6b` | S06 edit deadline API, UI, reminder rescheduling and tests |
| 28 Nov 2026 | `2651bb7` | S08 complete/incomplete implementation (published branch name used historical numbering) |
| 28 Nov 2026 | `ba5d22a` | S07 delete deadline implementation (published branch name used historical numbering) |
| 28 Nov 2026 | `032e8ff` | Folder creation and search |
| 28 Nov 2026 | `d979a00` | Folder and file browsing (S13) |
| 28 Nov 2026 | `63c1b19` | File upload/download functionality |
| 28 Nov 2026 | `90f080d` | Google Classroom OAuth connection |
| 29 Nov 2026 | `c3019b7` | Classroom assignment import and daily sync |
| 29 Nov 2026 | `cd798e9` | Merge Member 3 folder, file, and deadline filtering features |
| 29 Nov 2026 | `9911ee1` | S3 file storage and per-user storage quota integration |
| 29 Nov 2026 | `1c495ca` | Final file management, storage, and push-notification integration |

## 5. Human decisions and integration iterations
- The team agreed on a shared Reminder model so the push-notification slice could reuse the existing reminder table rather than creating a duplicate.
- Member 2's final-check document explains the S07/S08 numbering mismatch between the group diagram and historical branch/commit names. The final plan uses group-diagram slice IDs.
- Member 4's broad branch was not merged wholesale; selected file upload/download and S3 work was integrated to avoid overwriting unrelated existing work.
- Member 3's folder/file browsing work was merged through the recorded integration commit.
- Deadline and reminder tests required adjustment for the integrated session-authentication behavior; commit `add78a8` records that correction.
- The final implementation was committed and pushed on `integration/deliverable-4` in commit `1c495ca`.

## 6. Evaluation evidence
Reported final verification on 29 November 2026:
- Frontend production build and backend TypeScript build succeeded using `npm run build`.
- Backend unit tests: 6 test files, 49/49 passed using `npm run test:unit --workspace=backend`.
- Backend integration tests: 34/34 passed using `npm test`.
- `git diff --check` found no whitespace errors; line-ending warnings were benign.
- Live browser push test: notification appeared after the user enabled browser notifications and completed subscription setup.

Historical slice evidence includes earlier test counts. Those counts are retained as contemporaneous slice-level claims and are not substituted for the final integrated test totals.

## 7. Evidence gaps and limitations
- Detailed AI prompt/response transcripts are not preserved for every member or every slice.
- Current repository evidence is strongest for Member 2's S04â€“S08/S17 work.
- Some other members' work is traceable through Git commits and merge history but has less accompanying planning/screenshot evidence.
- There is no preserved screenshot set for every feature.
- Manual push verification is reported in the project work session; a separate screenshot or automated end-to-end test artifact was not listed in the evidence inventory.
- Do not infer that a missing artefact never existed; state only that it is not present in the current repository inventory.
