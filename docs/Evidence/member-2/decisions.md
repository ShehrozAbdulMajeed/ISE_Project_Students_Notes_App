# Member 2: Group Decisions

## 1. Reminder Table Agreement (Member 4 — S18)

The reminder table structure was agreed upon with Member 4.

Fields:
- `id`
- `deadline_id`
- `user_id`
- `scheduled_at`
- `status` (PENDING / SENT / CANCELLED)
- `sent_at` (nullable)
- `created_at`
- `updated_at`

Member 4 will process reminders where `status = PENDING` and `scheduled_at <= now`, send the push notification, and update the reminder to `SENT`.

### Reminder Rules
- When a deadline is completed or deleted, its reminder becomes `CANCELLED`.
- When the deadline due time changes, its pending reminder is rescheduled.
- If less than 24 hours remain when a deadline is created or changed, no catch-up reminder is sent.
- Cancelled reminders have status `CANCELLED`.
- Duplicate notification sending must be prevented when multiple processes check reminders simultaneously.

## 2. Open Decisions from AGENTS.md

1. Timezone for 24 hours before due: Pakistan Standard Time (PKT / Asia/Karachi).
2. Completed → incomplete again: Yes, reactivate/reschedule the reminder if eligible.
3. Completed deadlines shown by default: Yes.

## 3. Auth Status (Member 1)

Login/session merged to main: Pending confirmation.