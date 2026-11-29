# Member 2 Final Verification & Mapping Check

## 1. Slice ID Mapping (Group Diagram vs. Published Branch/Commit Names)

Per the group architecture diagram, `S06` is Edit, `S07` is Delete, and `S08` is Complete / Incomplete. Because the published branches and commits used the reverse numbering for `S07` and `S08` (and history is not rewritten after pushing), use the mapping below when reviewing PRs, commits, and test files:

| Group Diagram Slice | Feature & Endpoint | Published Branch Name | Commit / Test File | Evidence File |
| :--- | :--- | :--- | :--- | :--- |
| **S04** | View Deadlines (`GET /api/deadlines`) | `member-2/s04-view-deadlines` | `backend/tests/s04-view-deadlines.test.ts` | `docs/Evidence/S04.md` |
| **S05** | Create Manual Deadline (`POST /api/deadlines`) | `member-2/s05-create-deadline` | `backend/tests/s05-create-deadline.test.ts` | `docs/Evidence/S05.md` |
| **S17** | Schedule Reminders (24h before due) | `member-2/s17-schedule-reminders` | `7afc4ef3` / `backend/tests/s17-schedule-reminders.test.ts` | `docs/Evidence/S17.md` |
| **S06** | Edit Deadline (`PATCH /api/deadlines/:id`) | `member-2/s06-edit-deadline` | `45c3d6b` / `backend/tests/s06-edit-deadline.test.ts` | `docs/Evidence/S06.md` |
| **S07** | Delete Deadline (`DELETE /api/deadlines/:id`) | `member-2/s08-delete-deadline` *(old numbering)* | `ba5d22a` / `backend/tests/s08-delete-deadline.test.ts` | `docs/Evidence/S07.md` |
| **S08** | Complete / Incomplete (`PATCH /api/deadlines/:id/complete`) | `member-2/s07-mark-complete` *(old numbering)* | `2651bb7` / `backend/tests/s07-mark-complete.test.ts` | `docs/Evidence/S08.md` |

## 2. Recorded Group Assumption (`S08`)
- **Assumption:** re-opening a deadline recreates a pending reminder only if `due_at` is more than 24h away. Not yet confirmed by the group.
- Documented in `docs/Evidence/S08.md` and `docs/Evidence/member-2/decisions.md`, and posted to the group chat for confirmation.

## 3. `Reminder` Schema Origin (`S17`)
- Confirmed via `git log -p -S "model Reminder"`: the `Reminder` table and `ReminderStatus` enum were added by Member 2 in commit `7afc4ef3` (`S17: add reminder schema and migration`, migration `20261128053848_add_reminders_table`) on `member-2/s17-schedule-reminders`, which is included in all subsequent stacked branches up to `member-2/s08-delete-deadline`.