# Member 2: Group Decisions

## 1. Reminder Table Agreement (Member 4 — S18)

The reminder table structure was agreed upon with Member 4 and implemented in `backend/prisma/schema.prisma` (commit `7afc4ef3`, migration `20261128053848_add_reminders_table` on `member-2/s17-schedule-reminders`).

Fields:
- `id`
- `deadline_id`
- `user_id`
- `scheduled_at`
- `status` (PENDING / SENT / CANCELLED)
- `created_at`
- `updated_at`

Member 4 will process reminders where `status = PENDING` and `scheduled_at <= now`, send the push notification, and update the reminder to `SENT`.

### Reminder Rules
- When a deadline is completed (`S08`) or deleted (`S07`), its reminder becomes `CANCELLED`.
- When the deadline due time changes (`S06`), its pending reminder is rescheduled.
- If less than 24 hours remain when a deadline is created or changed, no catch-up reminder is sent.
- Cancelled reminders have status `CANCELLED`.
- Duplicate notification sending must be prevented when multiple processes check reminders simultaneously.

## 2. Open Decisions & Assumptions (`AGENTS.md`)

1. **Timezone for 24 hours before due:** Pakistan Standard Time (PKT / Asia/Karachi) / UTC ISO timestamps stored in PostgreSQL.
2. **Completed -> incomplete again (`S08`):** Assumption: re-opening a deadline recreates a pending reminder only if `due_at` is more than 24h away. Not yet confirmed by the group.
3. **Completed deadlines shown by default (`S04`, `S08`, `S09–S11`):** Yes, completed deadlines remain visible with strikethrough styling and a `Completed` badge (confirmed with Member 3).

## 3. Auth Status (Member 1)

Login/session merged to main: Pending confirmation (coordinated with Member 3 to keep real `requireAuth` middleware during integration).