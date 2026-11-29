# Final Project Report
## Student Notes and Deadline Management Application

**Course / group:** SE-3A
**Institution:** FAST-NUCES, Islamabad
**Submission phase:** Deliverable 4 â€” Final implementation
**Status date:** 29 November 2026

## 1. Executive summary
The team developed a web application to help students organize academic deadlines, courses, folders, and study files. The final integrated implementation combines a React/TypeScript frontend, Express/TypeScript backend, PostgreSQL database, Prisma ORM, private Amazon S3 storage, Google Classroom integration, and browser push reminders.

The final integration branch includes authentication and sessions, deadline management, Classroom assignment import and scheduled synchronization, folder/file browsing, S3 uploads/downloads, storage quota enforcement, Trash/restore, and browser push notifications. The team reported successful frontend/backend builds, 49 passing backend unit tests, 34 passing backend integration tests, and a live browser push notification check.

The project does not implement every requirement in the reconstructed PRD. This report distinguishes delivered functionality from incomplete or unverified scope.

## 2. Problem and objectives
Students manage course notes and academic deadlines across separate tools and services. The application aims to provide a single place to:
- Organize notes and files in folders.
- Track manual deadlines and imported Classroom assignments.
- View, edit, complete, and delete deadlines.
- Receive advance reminders.
- Store files privately in cloud storage with per-user quota controls.

The documented initial product scope was based on an interviewed third-semester student. The PRD file preserved in the repository is explicitly a reconstructed working draft, not the verbatim original validated PRD.

## 3. Implemented scope
### 3.1 Authentication and sessions
- Email/password registration.
- Password hashing using bcrypt with cost factor 12.
- Email verification token generation and expiry handling; current delivery is a development-only link logger, not a production email service.
- Opaque session cookies with SHA-256 token hashes stored in the database.
- Two-hour sliding inactivity lifetime.
- Logout of the current session.

### 3.2 Deadlines and courses
- Create, view, edit, complete/incomplete, and delete deadlines.
- Manual and Classroom source distinction.
- Course and date filtering.
- Chronological deadline retrieval.
- Ownership checks to prevent access to another user's records.

### 3.3 Google Classroom
- Google OAuth connection flow.
- Assignment import/synchronization.
- Daily scheduled synchronization at 2:00 AM Pakistan time.
- Classroom integration remains separate from Google Sign-In.

### 3.4 Folders and files
- Create and browse folders.
- Nested folder relationships.
- Folder search and global file/folder search.
- Move files between folders/root.
- Upload and download files using private Amazon S3 storage.
- One file upload at a time.
- File signature validation for PDF, PNG, JPEG, DOCX/PPTX ZIP containers, and printable TXT content.

### 3.5 Storage and Trash
- 500 MiB per-user storage quota.
- Atomic storage reservation/accounting logic.
- Storage overview API/UI.
- Low-storage warning below 15%.
- Upload blocking when the quota would be exceeded.
- Trash, restore, seven-day retention, and permanent deletion/purge behavior.

### 3.6 Reminders and browser push
- Reminder scheduling 24 hours before a deadline.
- Rescheduling/cancellation when deadlines change or are completed/deleted.
- Skip reminder when less than 24 hours remain.
- Browser push subscription and notification delivery.
- A live browser notification was manually observed after enabling notifications and creating a push subscription.

## 4. Architecture and implementation summary
The application uses a client-server architecture:
- React 19, TypeScript, and Vite frontend.
- Node.js, Express 5, and TypeScript backend.
- PostgreSQL 17 database.
- Prisma 6 ORM and migrations.
- Amazon S3 private object storage.
- Google OAuth / Classroom APIs.
- `node-cron` scheduled work.
- `web-push` browser notifications.

The backend owns validation, authorization, persistence, deadline/reminder rules, quota enforcement, and cloud storage access. The frontend communicates with the backend over REST. User-owned resources are scoped to the authenticated user. S3 objects are private and accessed through backend-controlled operations.

Five ADRs in `docs/ADR/` are marked Accepted and document the overall architecture, deadline model/source separation, independent reminder scheduling, deadline filtering, and cloud file storage/provider integration.

## 5. CCP Analysis & Engineering Judgment (15 marks)
### 5.1 Meaningful complexity
The project contains several interacting areas rather than isolated CRUD screens:
- Authentication and per-user data isolation.
- Deadline state changes that affect reminder scheduling.
- External Classroom OAuth and assignment synchronization.
- Cloud file storage with quota enforcement and concurrent reservation concerns.
- Trash retention and scheduled cleanup.
- Browser push permission/subscription lifecycle.
- Integration of independently developed feature branches and shared database models.

A particularly important dependency is the relationship between deadline changes and reminders. Editing, completing, or deleting a deadline must update or cancel its pending reminder consistently. The reminder model was therefore shared across deadline and push work rather than duplicated.

### 5.2 Alternatives and trade-offs
**Cloud object storage versus storing file bytes in PostgreSQL or only on the local server.** S3 was selected to separate file bytes from relational metadata and support cloud-backed storage. The trade-off is dependence on AWS configuration, IAM credentials, network access, and an external service. The bucket was kept private and accessed through the backend.

**Backend-mediated file access versus public object URLs.** Backend-mediated operations provide a central place for authentication, ownership checks, and quota enforcement. This adds backend responsibility and data-transfer load but avoids making student files publicly accessible.

**Independent reminder records versus calculating reminders on every page request.** Persisted reminder records support scheduling, rescheduling, cancellation, status tracking, and background delivery. This requires transactional coordination and scheduled processing, but makes reminder state explicit and testable.

**Layered backend versus a feature-first or microservice architecture.** The team selected a separate frontend/backend with a layered backend. This avoids the operational complexity of multiple deployable services for a student project and keeps shared persistence and integrations manageable. The trade-off is that clear module boundaries and ownership checks must be maintained within one backend.

**Sequential uploads versus parallel upload queue.** The implemented one-at-a-time upload behavior is simpler to reason about and reduces simultaneous quota/storage operations. It does not provide the richer throughput and user experience of a queued, progress-aware transfer manager.

### 5.3 Integration judgment
The final integration required coordination across authentication, deadlines, reminders, Classroom, folders/files, storage, and push notifications. The team:
- Reused the existing Reminder model for browser push rather than introducing a duplicate.
- Corrected deadline/reminder tests for integrated session authentication.
- Resolved historical S07/S08 numbering differences using the group diagram mapping recorded in Member 2 evidence.
- Merged Member 3 folder/file browsing work.
- Selectively integrated file/S3 work rather than merging a broad feature branch wholesale, reducing the risk of overwriting unrelated implementation.
- Preserved the final work on `integration/deliverable-4`, leaving `main` untouched during the reported integration.

### 5.4 Evaluation and verification
Reported final checks:
- `npm run build`: frontend production build and backend TypeScript compilation succeeded.
- `npm run test:unit --workspace=backend`: six test files and 49 tests passed.
- `npm test`: 34 backend integration tests passed.
- `git diff --check`: no whitespace errors; line-ending warnings were benign.
- Manual browser verification: a push notification appeared after notification permission and subscription setup.

The automated tests cover important deadline, reminder, folder, file validation, quota, and integration behavior. However, the evidence is not equally comprehensive for every feature. Manual push verification is recorded in the project session but is not represented by a dedicated automated end-to-end test in the preserved inventory.

### 5.5 Feasibility and scope control
The implemented stack is feasible for a university project: a single backend, relational database, and managed object storage avoid the overhead of distributed microservices. The team prioritized core student workflows and integrated them into one branch. Some requirements were left incomplete rather than represented as delivered. These include production email delivery, advanced account lifecycle/security features, a full upload queue, and some offline behavior.

### 5.6 Ethical and societal considerations
- **Privacy and confidentiality:** Student notes, files, courses, and deadlines may contain personal or academic information. User-scoped authorization, hashed sessions, private S3 storage, and encrypted Classroom tokens reduce exposure.
- **Least privilege:** Cloud IAM permissions should be limited to required bucket operations. Secrets must remain in environment configuration and must never be committed.
- **User consent:** Browser push notifications require explicit browser permission. Users should be able to understand why notifications appear and disable them through browser/application controls.
- **Reliability and user trust:** Incorrect or late reminders can cause missed academic work. The 24-hour rule, skip behavior for deadlines too close to due time, and reminder rescheduling/cancellation are important correctness requirements.
- **Data retention and deletion:** Seven-day Trash retention provides a recovery window but also means deleted files remain retained temporarily. Users should understand this behavior. Account deletion lifecycle requirements remain incomplete/unverified.
- **Accessibility and inclusion:** The application should remain usable with keyboard navigation, clear validation messages, readable contrast, and responsive layouts. These aspects require further dedicated accessibility testing.
- **External service dependency:** AWS and Google availability, account configuration, API policies, and network access affect system behavior. Clear failure handling and user-facing status are important.
- **Security limitations:** File signature validation helps reject mismatched file types but is not malware scanning. Users should not treat uploaded files as security-scanned.

## 6. Known limitations and incomplete requirements
The following are not confirmed as implemented:
- Google Sign-In.
- Production email service for verification and password recovery.
- Complete password reset/recovery workflow.
- Two-factor authentication.
- Fifteen-day account deletion recovery and full permanent-erasure workflow.
- Session listing and revocation on other devices.
- Full upload queue, upload progress interface, and robust retry workflow.
- Duplicate filename suffixing, rename collision handling, and general file rename.
- Shared-file references.
- Full offline downloaded-file access and offline privacy lock.
- Frontend resumable-download workflow; backend HTTP Range support exists.
- Malware scanning.
- Full automated end-to-end testing and screenshot evidence for every feature.

The move-file destination selector may only expose currently visible folders; verify this behavior before claiming unrestricted selection across every nested folder.

## 7. Testing summary
| Verification | Reported result |
|---|---|
| Frontend and backend build | Passed |
| Backend unit tests | 49/49 passed across 6 files |
| Backend integration tests | 34/34 passed |
| `git diff --check` | No whitespace errors; benign line-ending warnings |
| Live browser push check | Notification appeared |

These results are reported from the 29 November 2026 project session. Re-run the commands from a clean checkout before final submission where practical.

## 8. Team contributions
Git history attributes work across four contributors. The detailed evidence-based mapping is in `Group Contribution Log.md`. Git authorship is not a percentage measure and does not capture all coordination, review, or documentation work. The strongest preserved slice-level workflow evidence is for Member 2's S04â€“S08 and S17 work.

## 9. Repository and reproducibility
- Final branch: `integration/deliverable-4`.
- Final integration commit: `1c495ca`.
- The branch was pushed to the remote and reported clean.
- `main` was not modified during the final integration sequence.
- Docker Compose runs PostgreSQL 17 using the committed compose file.
- Environment variable names are listed in the root `.env.example`; real credentials must be supplied by the operator and must not be included in the submission.

## 10. Conclusion
The team delivered an integrated student notes and deadline application with core deadline management, Classroom import/synchronization, folder/file organization, private cloud storage, quota controls, Trash, and browser push reminders. The work demonstrates engineering judgment in selecting a manageable architecture, enforcing ownership and storage rules, coordinating reminder state with deadline changes, and integrating independently developed features. The remaining gaps are documented explicitly and provide a clear basis for future work.
