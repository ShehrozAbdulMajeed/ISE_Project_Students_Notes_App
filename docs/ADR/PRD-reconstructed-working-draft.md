# Student Notes and Deadline Management Application
## Product Requirements Document (Reconstructed Working Draft)

> **Document status:** Working draft for team review and TA validation  
> **Purpose:** Consolidates the Deliverable 2 requirements preserved in the project discussion with the additional TA requirements and later team-approved decisions discussed during Deliverable 3.  
> **Important provenance note:** This is a reconstruction from the available project discussion, not a verbatim copy of the original Final Validated PRD. Compare it against the original PRD before treating it as the authoritative baseline. Any item marked **Open** or **Proposed** requires team/TA confirmation.

---

## 1. Product overview

The Student Notes and Deadline Management Application helps a student organize academic files and track academic deadlines in one cloud-accessible application. It supports nested folders and searchable folder keywords, file upload/download, Google Classroom deadline import, manually created personal deadlines, reminders, completion tracking, and deadline filtering.

The application is scoped to the interviewed third-semester student and the needs captured in the validated requirements work. It is not intended to become a general-purpose document editor, collaboration suite, or full learning-management system.

## 2. Users and scope

### 2.1 Primary user
- An individual student who signs in to access their own academic files, folders, courses, and deadlines.
- The student may connect Google Classroom independently of the sign-in method used for the application.

### 2.2 In scope
- Account registration and sign-in using email/password or Google Sign-In.
- Secure access to the user's own data across multiple devices.
- Cloud storage of uploaded academic files.
- Nested folders, manual folder organization, optional folder keywords, and folder search.
- Google Classroom integration and daily deadline synchronization.
- Manual personal deadline creation and management.
- Deadline completion/incompletion.
- Deadline filtering by course and due-date range.
- Scheduled push reminders.
- Trash, restore, and permanent deletion lifecycle.
- Storage usage overview and quota enforcement.
- Account deletion request, recovery period, and eventual permanent deletion (a later team-approved addition that overrides the original Deliverable 2 non-goal).

### 2.3 Out of scope
- Editing document contents inside the application.
- Collaborative file sharing between users.
- Offline editing and synchronization conflict resolution.
- Version history.
- Grouped or multipart notes.
- Calendar-view functionality.
- Automatic creation of note folders from Classroom courses.
- Replacing an existing file during duplicate upload.
- Automatic assignment completion based on Classroom submission status.
- Paid storage plans.
- Account merging between two existing application accounts.

## 3. Functional requirements

The IDs below are working identifiers for traceability. Reconcile them with the original PRD's identifiers before final submission.

### 3.1 Accounts and authentication

**FR-AUTH-01 — Registration and sign-in methods**  
The application shall support email/password authentication and Google Sign-In.

**FR-AUTH-02 — Unique application identity**  
Each application account shall have one internal server-generated user ID. Email addresses shall be stored as account attributes and shall be unique.

**FR-AUTH-03 — Password security**  
The application shall store password hashes, never plaintext passwords.

**FR-AUTH-04 — Email verification**  
Email/password registrations shall verify the registered email address through a time-limited verification link. Unverified accounts shall not access protected application features. A user may request another verification link. A Google Sign-In identity with a Google-verified email does not require a duplicate application email-verification step.

**FR-AUTH-05 — Password recovery**  
A user shall be able to request a time-limited, single-use password-reset link. A successful password reset shall invalidate the user's existing sessions. A Google-only account without a password shall use Google Sign-In.

**FR-AUTH-06 — Linking Google Sign-In to an existing account**  
If Google Sign-In returns an email already used by an email/password account, the application shall not automatically create a duplicate account or merge accounts. The user must prove ownership of the existing account by authenticating with an existing trusted method; if application-level two-factor authentication is enabled, the user must also complete it. Only then may the Google identity be linked to the existing internal user ID. Matching email alone is insufficient.

**FR-AUTH-07 — Authentication method management**  
A user may unlink Google or disable password login only if at least one usable sign-in method remains. Re-authentication is required before changing authentication methods.

**FR-AUTH-08 — Optional two-factor authentication**  
The application shall support optional authenticator-app TOTP two-factor authentication. Setup shall include QR-based enrollment and one-time recovery codes. TOTP shall be required at login when enabled, including after Google Sign-In. Recovery codes shall be stored as hashes, usable once, and regenerating/disabling 2FA shall require re-authentication. TOTP secrets shall be encrypted at rest.

**FR-AUTH-09 — Email change**  
A user may change their registered email. The new email shall be verified before replacing the current primary email. The new email must not already belong to another account. Until verification succeeds, the existing email remains primary.

**FR-AUTH-10 — Account deletion request**  
A user may request account deletion after re-authentication, including TOTP when enabled. The account shall enter a pending-deletion state and all active sessions shall be revoked immediately.

**FR-AUTH-11 — Account deletion recovery period**  
The user may cancel account deletion and restore the account within 15 days of the deletion request. During this period, account data shall be retained. Restoration shall not automatically trigger Classroom synchronization; the user may need to reconnect Classroom if authorization expired or was revoked and must synchronize again according to the applicable sync policy.

**FR-AUTH-12 — Permanent account deletion**  
After the 15-day recovery period, the application shall permanently delete the account and associated application data. Cloud file objects shall be deleted through tracked cleanup work. Cleanup tracking must survive deletion of the ordinary user/account records until object deletion is confirmed.

**FR-AUTH-13 — Session management**  
Each device shall have an independently managed server-side session. Multiple simultaneous sessions are allowed. Logging out one device shall not log out other devices. Users shall be able to view active devices and remotely terminate another session. Revoked sessions shall fail server validation on subsequent requests.

**FR-AUTH-14 — Session inactivity expiry**  
A session shall expire after two hours without meaningful user activity. Meaningful user interactions reset the inactivity period; background polling or synchronization alone shall not. Each device has its own inactivity period.

**FR-AUTH-15 — Offline privacy lock**  
When connectivity is lost, previously cached information may remain viewable for up to 15 minutes. While offline, the application shall not fetch or cache new server-dependent data. After 15 minutes offline, the client shall lock access and require authentication after connectivity returns. This client-side behavior does not claim to erase data already cached or copied by the user.

### 3.2 File and folder management

**FR-FILE-01 — Cloud file storage**  
The application shall store uploaded file contents in cloud object storage and associated metadata in the application database.

**FR-FILE-02 — Supported formats**  
The application shall accept PDF, DOCX, TXT, PPTX, JPG, JPEG, and PNG files.

**FR-FILE-03 — Upload existing files**  
Users shall be able to upload existing files. The application shall not provide in-app document-content editing.

**FR-FILE-04 — Sequential upload queue**  
Files shall be uploaded one at a time in a sequential queue. The interface shall display upload progress and a success message while remaining on the current screen. If an upload fails, an error and manual retry option shall be shown; the queue shall continue to the next file. A failed file may be retried after the queue. The user cannot cancel an active upload.

**FR-FILE-05 — Leaving during upload**  
If the user attempts to leave while an upload is active or queued, the application shall warn and ask for confirmation. **Open:** exact interruption and queue-resumption behavior needs final confirmation against the original PRD.

**FR-FILE-06 — Folder creation and nesting**  
Users shall manually create folders and nested subfolders and manually place files in them. The application shall not automatically create note folders from Classroom courses.

**FR-FILE-07 — Folder keyword**  
A folder may have one optional, manually assigned keyword. Keywords shall be unique per user, case-insensitively. Folder names may repeat; keyword uniqueness does not imply folder-name uniqueness.

**FR-FILE-08 — Folder search**  
Users shall be able to search folders globally by folder name and keyword. Search shall support partial, case-insensitive matches and live results. An empty query shall show all eligible folders. A no-results message shall be displayed when no folders match.

**FR-FILE-09 — Search result ordering**  
**Open:** ordering of search results was not conclusively established in the preserved decisions.

**FR-FILE-10 — Recent activity**  
The recent/activity timestamp shall refresh on upload, move, and rename. For folder activity, the effective date is the newest activity among files in the folder hierarchy.

**FR-FILE-11 — File references and multiple folders**  
A physical file may be referenced from multiple folders. Removing one reference shall not delete the underlying file while other references remain. When the last reference is removed, the file shall enter Trash.

**FR-FILE-12 — Move file and duplicate names**  
Moving a file shall change its folder reference, not its physical cloud object. A name collision in the destination folder shall be resolved by adding a suffix such as `(1)`; it shall not overwrite another file. The file's stable identity remains unchanged and other references are unaffected.

**FR-FILE-13 — Duplicate upload**  
If an uploaded filename already exists in the applicable destination context, the new upload shall receive an available suffix, for example `Lecture (1).pdf`; the existing file shall not be overwritten.

**FR-FILE-14 — Rename collision**  
When a rename collides with an existing filename, the newly renamed file keeps the chosen name and the previously existing file is assigned the next available suffix. No overwrite occurs.

**FR-FILE-15 — Folder deletion**  
Deleting a folder shall require confirmation and explain the consequences for files that remain referenced elsewhere versus files whose last reference will be removed and sent to Trash.

**FR-FILE-16 — Upload-operation restrictions**  
Folder moves, renames, and deletions shall be blocked whenever any upload is active or queued.

**FR-FILE-17 — Trash retention**  
Items entering Trash shall be retained for seven days and then permanently purged automatically. Users may permanently delete an item earlier only after an explicit confirmation. Permanent deletion is irreversible.

**FR-FILE-18 — Restore from Trash**  
Restoring an item shall return it to main storage, not recreate its previous folder references. **Open:** behavior for a restore-name collision needs final confirmation.

**FR-FILE-19 — Offline file access**  
Previously downloaded files may be opened offline using the device's file-opening capability. Offline editing and synchronization conflict resolution are out of scope.

### 3.3 Storage usage and file transfer

**FR-STORAGE-01 — Storage overview**  
The application shall display total, used, and remaining storage.

**FR-STORAGE-02 — Quota source of truth**  
The cloud storage provider's actual capacity/usage information is authoritative where available. The application database may maintain per-user usage/accounting information to support display and enforcement.

**FR-STORAGE-03 — Low-storage warning**  
The application shall warn the user when less than 15% of available storage remains.

**FR-STORAGE-04 — Insufficient capacity**  
The application shall block an upload when sufficient capacity is unavailable.

**FR-STORAGE-05 — Usage refresh**  
Storage usage shall be updated after the provider confirms capacity has been freed. Concurrent uploads must be accounted for so that simultaneous requests do not knowingly exceed the user's quota.

**FR-STORAGE-06 — Backend-mediated transfer**  
The backend shall authenticate and authorize file operations and mediate communication with object storage. The frontend shall not directly access the storage provider.

**FR-STORAGE-07 — Streaming**  
The backend shall stream uploads and downloads rather than loading entire files into application memory.

**FR-STORAGE-08 — Resumable downloads**  
Downloads shall support HTTP Range requests so an interrupted download can request remaining bytes. The backend shall re-check authorization and verify object version/ETag consistency to avoid combining bytes from different file versions. Appropriate partial-content and invalid-range responses shall be handled.

**FR-STORAGE-09 — Transfer failure**  
If a transfer is interrupted, the user shall receive an error and be able to retry. If object storage is unavailable, the application shall report the failure and preserve valid metadata. **Note:** resumable uploads were not approved; do not assume them.

### 3.4 Sorting and file listing

**FR-LIST-01 — Default sort**  
The default sort shall be activity newest first. Opening a folder resets the sort to the default.

**FR-LIST-02 — Name sort**  
Name sorting shall include files and folders together in ascending or descending alphabetical order.

**FR-LIST-03 — Type sort**  
Type sorting shall place folders first, then group files by format in alphabetical order. Files within each type group shall be ordered newest first. Type sorting resets the group order to A–Z and the within-group order to newest first.

**FR-LIST-04 — Date sort**  
Date sorting shall order files and folders according to the selected direction. Empty folders shall appear last and remain alphabetically A–Z regardless of direction. A folder's effective date is the newest activity among files in its hierarchy.

### 3.5 Courses and Google Classroom

**FR-CLASS-01 — Optional Classroom connection**  
Google Classroom integration shall be separate from application sign-in. A user may use the application without connecting Classroom.

**FR-CLASS-02 — Classroom authorization**  
The application shall use the official Google Classroom API and a separately authorized Google OAuth connection for Classroom access.

**FR-CLASS-03 — Daily automatic sync**  
The application shall synchronize Classroom assignment data once daily. There shall be no user-triggered manual sync under the current agreed requirement.

**FR-CLASS-04 — Imported assignment fields**  
The application shall import assignment title, due date/time when supplied, and course association.

**FR-CLASS-05 — Classroom updates**  
Changes to imported assignment details shall update the corresponding Classroom-sourced deadline after a successful sync.

**FR-CLASS-06 — Classroom deletion**  
When a Classroom assignment is deleted, its corresponding reminder shall be cancelled and the imported deadline shall be handled according to the sync deletion policy. **Open:** whether the imported deadline record is deleted, archived, or otherwise retained requires final confirmation.

**FR-CLASS-07 — Sync failure**  
A failed sync shall preserve previously imported deadlines. The application shall report/record the failure. **Open:** retry cadence and backoff policy remain undecided.

**FR-CLASS-08 — Authorization expiry**  
If Classroom authorization expires or is revoked, existing notes and deadlines shall remain available. The application shall ask the user to reconnect Classroom.

**FR-CLASS-09 — Classroom account switching**  
To switch the connected Classroom Google account, the user shall re-authenticate to the application and complete 2FA if enabled, then authorize the new Classroom account. The old connection shall not be replaced until the new authorization succeeds. Existing imported deadlines shall be retained until the first successful sync with the new account, after which reconciliation occurs.

**FR-CLASS-10 — Courses**  
The application shall maintain internal course identities for filtering and deadline association. Classroom course IDs are associated with the relevant integration. A manually created course with the same name as a Classroom course shall not be automatically associated; association must be explicit.

**FR-CLASS-11 — Course deletion**  
A course with associated deadlines cannot be deleted until those deadlines are reassigned to another course or to Unassigned. Course deletion shall never silently delete deadlines.

### 3.6 Deadlines, completion and filtering

**FR-DEADLINE-01 — Unified deadline list**  
The application shall display manually created deadlines and Google Classroom-imported deadlines together.

**FR-DEADLINE-02 — Deadline source**  
Each deadline shall identify whether it is `MANUAL` or `CLASSROOM`. Classroom synchronization shall affect only Classroom-sourced records. Manual deadlines shall remain unaffected by Classroom sync.

**FR-DEADLINE-03 — Manual deadline creation**  
Users shall be able to create personal deadlines by providing title, course name/course association, due date, and due time.

**FR-DEADLINE-04 — Manual deadline editing and deletion**  
Users shall be able to edit and delete their own manually created deadlines. These records shall remain independent of Classroom synchronization.

**FR-DEADLINE-05 — Missing Classroom due date**  
If Classroom supplies no due date, the application shall not invent one. The deadline may be displayed without a due date but shall not receive a scheduled reminder.

**FR-DEADLINE-06 — Date-only Classroom due date**  
A Classroom deadline with a date but no time shall be treated as due at 11:59 PM in the applicable user/course time context, subject to the final timezone decision.

**FR-DEADLINE-07 — Upcoming list**  
Upcoming deadlines shall be displayed in earliest-due-first chronological order. Deadlines without a due date cannot be chronologically ordered by due time and shall be handled separately or according to a documented UI rule.

**FR-DEADLINE-08 — Completion state**  
Users shall be able to mark individual assignments/projects completed or incomplete, regardless of whether the deadline is manual or imported.

**FR-DEADLINE-09 — Completed display**  
Completed deadlines shall remain stored and be visually distinguished from incomplete deadlines.

**FR-DEADLINE-10 — Completion and reminder**  
Marking a deadline completed shall cancel its pending reminder without deleting the deadline record.

**FR-DEADLINE-11 — Filtering**  
Users shall be able to filter manual and Classroom deadlines by course and due-date range. Results shall include only matching deadlines and be displayed chronologically.

**FR-DEADLINE-12 — Clear filters**  
Users shall be able to clear all active filters and restore the complete deadline list.

**FR-DEADLINE-13 — Past deadlines**  
Past deadlines shall not receive new reminders. **Open:** exact overdue presentation and default visibility of completed deadlines require final UI/PRD confirmation.

### 3.7 Reminders and push notifications

**FR-REM-01 — Reminder timing**  
For each eligible deadline, the application shall schedule an independent push reminder exactly 24 hours before its due time.

**FR-REM-02 — Late discovery/change**  
If a deadline is first discovered or changed less than 24 hours before it is due, the application shall not send a catch-up reminder.

**FR-REM-03 — Rescheduling**  
When a deadline's due time changes, its pending reminder shall be rescheduled to 24 hours before the new due time.

**FR-REM-04 — Cancellation**  
A pending reminder shall be cancelled when its deadline is deleted or marked completed.

**FR-REM-05 — No due time**  
A deadline without a due time shall not receive a reminder.

**FR-REM-06 — Push-only delivery**  
Reminder delivery shall use device push notifications. There shall be no in-app notification history and no persistent notification-history table under the current agreed direction. Each deadline's reminder is independent; simultaneous reminders shall not be combined.

**FR-REM-07 — Device notification permission**  
The application shall request and respect device notification permissions.

**FR-REM-08 — Reminder state**  
The system shall track reminder scheduling/delivery state sufficiently to prevent duplicate sends and support cancellation/rescheduling.

**Open reminder decisions:** retry policy; timezone and daylight-saving behavior; behavior if a completed deadline is later marked incomplete after its reminder was cancelled; handling of multiple devices and push registration lifecycle; delivery semantics when a push provider rejects or expires a device token.

## 4. Business rules

1. A user's files, folders, deadlines, reminders, and connected integrations are private to that user.
2. All user-owned data operations must be authorized against the authenticated server-side identity; the client must not be trusted to supply an arbitrary owner ID.
3. A physical file may have multiple folder references. Removing one reference does not delete the physical file while another reference remains.
4. Removing the last reference moves the file to Trash.
5. Trash retention is seven days; automatic purge follows the retention period.
6. S3/object deletion is not considered complete until the provider confirms it.
7. Classroom sync affects only Classroom-sourced deadlines.
8. Manual deadlines are independent of Classroom sync.
9. Manual deadlines require a title, course, due date, and due time.
10. Classroom deadlines with no due date must not be assigned an invented due date.
11. A date-only Classroom deadline is assumed to be due at 11:59 PM.
12. Completed deadlines remain stored; completion cancels a pending reminder.
13. Each eligible deadline has an independent reminder scheduled 24 hours before due time.
14. No catch-up reminder is sent when a deadline is discovered/changed less than 24 hours before it is due.
15. A course with deadlines cannot be deleted until the deadlines are reassigned or made Unassigned.
16. Folder keywords are optional, manually assigned, and unique per user case-insensitively; folder names may repeat.
17. Moving a file changes its folder reference, not its cloud object identity.
18. Duplicate names are resolved with suffixes; existing content is not overwritten.
19. Account deletion has a 15-day recovery period; cloud cleanup must complete even after account rows are purged.
20. A user may not remove the last usable authentication method.

## 5. Non-functional requirements and quality attributes

The original project discussion contains proposed NFR targets, but the exact numeric targets were not approved in the preserved context. Do not invent numeric latency, throughput, availability, or recovery-time guarantees. The following quality concerns are established architectural drivers; quantitative acceptance thresholds need confirmation against the original PRD/TA.

### 5.1 Security and privacy
- Authenticate and authorize every protected operation.
- Enforce per-user ownership checks for files, folders, deadlines, reminders, sessions, and integrations.
- Store passwords as secure hashes.
- Encrypt sensitive OAuth credentials and TOTP secrets at rest.
- Store session tokens safely and validate revocation server-side.
- Avoid exposing raw object-storage credentials or unrestricted object keys to the client.
- Protect account recovery, email change, account linking, 2FA, and deletion flows.

### 5.2 Reliability and data integrity
- Preserve existing Classroom deadlines on sync failure.
- Track cloud cleanup work until object deletion is confirmed.
- Handle object-upload success followed by metadata-persistence failure through compensating cleanup/reconciliation.
- Avoid duplicate reminder delivery.
- Ensure critical completion/deletion changes and associated reminder cancellation are reliable.
- Avoid destructive side effects when deleting folders or courses.

### 5.3 Availability and multi-device access
- Keep authoritative application data server-side so a user can access it from multiple authenticated devices.
- Previously downloaded files may be opened offline subject to the offline privacy lock.
- Client cache is not authoritative.

### 5.4 Maintainability
- Keep frontend and backend separate.
- Use a conventional layered backend organization.
- Keep external service integrations behind backend adapters/interfaces.
- Avoid unnecessary microservices and infrastructure complexity.

### 5.5 Storage and transfer
- Stream file transfers.
- Support resumable downloads through HTTP Range.
- Account for concurrent upload reservations/usage when enforcing quotas.
- Keep object storage and relational metadata consistent through explicit failure handling.

## 6. Data concepts

The following is a conceptual entity inventory, not a finalized physical schema.

- `Users`
- `AuthMethods`
- `UserSessions`
- `UserTwoFactor`
- `RecoveryCodes`
- `PendingEmailChanges`
- `Folders`
- `Files`
- `FileReferences`
- `StorageCleanupJobs`
- `StorageUsage`
- `Courses`
- `Deadlines`
- `Reminders`
- `ClassroomIntegrations`
- `ClassroomSyncRecords`

**Potential additional entity requiring design:** persistent device push registrations/subscriptions may be needed to deliver push notifications to multiple devices. The team has chosen push-only delivery, but the persistence model for device tokens has not yet been finalized.

### 6.1 Key data constraints
- `Users.id` is the internal primary key; email is a unique account attribute.
- Every user-owned row must be associated with the authenticated user, directly or through a parent, and cross-user references must be prevented.
- `Deadlines.source_type` distinguishes `MANUAL` and `CLASSROOM`.
- `Deadlines.due_at` may be null for Classroom assignments that have no due date; manual deadline due time is required.
- Classroom external assignment IDs must be unique in their relevant integration/course scope.
- Folder keywords, when present, are unique per user case-insensitively.
- Folder names may repeat.
- File references must not duplicate the same file-folder pair.
- A file and its folder reference must belong to the same user.
- A deadline and its course must belong to the same user.
- A reminder and its deadline must belong to the same user.
- At most one current pending reminder should exist for a deadline.
- One storage-usage record per user and one 2FA configuration per user.
- At most one active Classroom integration per user under the current account-switching model.
- A folder cannot be its own parent or an ancestor of itself.
- Cleanup jobs must not be cascade-deleted before the corresponding object deletion has completed.

## 7. Open decisions requiring team confirmation

1. Original PRD NFR numeric targets and acceptance thresholds.
2. Exact upload behavior when the user leaves during active/queued uploads.
3. Folder-search result ordering.
4. Restore behavior on filename collision.
5. Whether Trash counts against storage quota.
6. Exact overdue display and default visibility of completed deadlines.
7. Timezone/DST policy for deadlines and reminders.
8. Reminder retry/backoff policy and provider delivery guarantees.
9. Whether a Classroom-deleted assignment is removed, archived, or retained in another state.
10. Exact Classroom reconciliation behavior when assignments disappear from a successful sync, especially during account switching.
11. Behavior if a completed deadline is later marked incomplete after its reminder was cancelled.
12. Push token/subscription persistence and invalid-token lifecycle.
13. Session cookie/token implementation details.
14. Exact definition of meaningful user activity for session expiry.
15. Exact UI flow for explicit association between a manual course and a Classroom course.
16. Whether a restore collision renames the restored item or prompts the user.

## 8. Acceptance criteria

Acceptance criteria should be traced to the individual functional requirements above and the original validated PRD. At minimum, the following cross-cutting scenarios must be tested:

- A user cannot access another user's files, folders, deadlines, reminders, or sessions by changing client-supplied identifiers.
- A manual deadline remains unchanged after Classroom synchronization.
- A Classroom deadline update changes only the matching Classroom-sourced record.
- A deadline with no due time receives no reminder.
- An eligible deadline receives one independent reminder scheduled 24 hours before due time.
- Marking a deadline completed cancels its pending reminder but retains the deadline.
- Filtering by course and date returns matching deadlines in chronological order; clearing filters restores the full list.
- Deleting one file reference preserves the physical file if another reference remains.
- Removing the final reference sends the file to Trash.
- A failed S3 deletion leaves a durable cleanup job and does not falsely report deletion complete.
- A failed Classroom sync preserves existing imported deadlines.
- A user may cancel account deletion during the 15-day recovery period.
- A permanent account deletion does not lose the cleanup information needed to remove S3 objects.
- A revoked device session is rejected by the server on its next request.
- An interrupted download can resume using Range requests without mixing object versions.

---
**End of reconstructed working draft.**
