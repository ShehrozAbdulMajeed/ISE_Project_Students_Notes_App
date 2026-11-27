Implementation Plan — Authentication & Google Classroom

Project: Student Notes and Deadline Management Application
Assigned slices: S01, S02, S03, S19, S20
Owner: Member 1
Status: Planned

---

1. Purpose

This plan defines the implementation order, scope, dependencies, and acceptance criteria for the assigned vertical slices.

Implementation must follow the approved architecture, validated PRD, "architecture.md", "AGENTS.md", and accepted ADRs.

Each slice must be implemented and reviewed independently before moving to the next one.

2. Assigned Slices

Slice| Feature| Priority
S01| User Registration| High
S02| User Login| High
S03| User Logout| High
S19| Connect Google Classroom| High
S20| Import Classroom Assignments| High

S21 (Daily Classroom Sync) is a shared follow-up slice and is not included in the five primary assignments.

---

3. Implementation Dependencies

S01 — User Registration

Purpose: Allow a new student to create an application account using email and password.

Dependencies:

- PostgreSQL database connection.
- Prisma ORM.
- User and AuthMethod data models.
- Password hashing utility.
- Email verification mechanism.

Implementation requirements:

- Accept email and password.
- Validate submitted data.
- Prevent duplicate email registrations.
- Generate a unique internal user ID.
- Hash passwords before storing them.
- Create an unverified account.
- Send a time-limited email verification link.
- Prevent unverified users from accessing protected features.

Acceptance criteria:

- A valid registration creates an account.
- Duplicate email registration is rejected.
- Passwords are never stored in plaintext.
- Invalid input is rejected with appropriate errors.
- Email verification activates the account.
- Unverified accounts cannot access protected application features.

S02 — User Login

Purpose: Authenticate registered students and establish an application session.

Dependencies:

- S01 registration and account records.
- Password hashing and verification.
- Server-managed session mechanism.
- User authentication middleware.

Implementation requirements:

- Accept email and password.
- Verify credentials against stored password hashes.
- Reject incorrect credentials.
- Reject unverified or inactive accounts.
- Create an independent server-managed session for the device.
- Protect authenticated API routes.

Acceptance criteria:

- Valid credentials allow login.
- Incorrect credentials are rejected.
- Unverified accounts cannot log in to protected features.
- A successful login creates a valid session.
- Unauthenticated requests to protected routes are rejected.

S03 — User Logout

Purpose: Allow a student to end their current authenticated session.

Dependencies:

- S02 login and session management.
- Session revocation mechanism.

Implementation requirements:

- Identify the current authenticated session.
- Revoke only that session.
- Clear the corresponding client-side authentication credentials.
- Reject requests using the revoked session.

Acceptance criteria:

- Logout successfully revokes the current session.
- The logged-out device can no longer access protected endpoints.
- Other active device sessions remain valid.
- Re-login creates a new valid session.

S19 — Connect Google Classroom

Purpose: Allow an authenticated student to authorize Google Classroom access.

Dependencies:

- S01–S03 authentication foundation.
- Google OAuth configuration and credentials.
- Classroom integration data model.
- Secure token storage mechanism.

Implementation requirements:

- Initiate Google OAuth authorization.
- Request the minimum necessary Classroom permissions.
- Handle the OAuth callback securely.
- Verify the authorization response.
- Store integration details against the existing application user.
- Encrypt stored OAuth tokens.
- Keep Google Sign-In and Google Classroom authorization separate.
- Do not create a duplicate application account when connecting Classroom.

Acceptance criteria:

- An authenticated user can initiate Classroom authorization.
- Successful authorization creates a Classroom integration record.
- Tokens are not exposed to the frontend or stored in plaintext.
- Failed authorization does not create an invalid integration.
- Users can use the application without connecting Classroom.

S20 — Import Classroom Assignments

Purpose: Import assignment information from the connected Google Classroom account into the application.

Dependencies:

- S19 successful Classroom connection.
- Classroom API access.
- Deadline and Course data models.
- Existing user ownership and source-separation rules.

Implementation requirements:

- Retrieve eligible Classroom courses and assignments.
- Import assignment title, course, and due date/time when available.
- Store imported deadlines in the unified Deadline model.
- Mark imported records as "CLASSROOM".
- Store external assignment identifiers to prevent duplicates.
- Associate imported deadlines with the correct application user.
- Handle assignments without due dates without inventing deadlines.
- Preserve existing manual deadlines.
- Handle API failures without corrupting existing records.

Acceptance criteria:

- Assignments from an authorized Classroom account can be imported.
- Imported deadlines retain their Classroom source.
- Repeated imports do not create duplicate assignments.
- Missing due dates remain missing.
- Manual deadlines are not modified by Classroom imports.
- Failed imports preserve existing deadline records.

---

4. Shared Database Models

The implementation may require the following models:

Model| Responsibility
Users| Application user identity and account status
AuthMethods| Email/password and Google authentication methods
UserSessions| Independent device sessions
ClassroomIntegrations| Connected Classroom account and encrypted tokens
Courses| Application course records and Classroom associations
Deadlines| Unified manual and Classroom deadlines
ClassroomSyncRecords| Records of Classroom synchronization activity

The shared database schema must be coordinated with the team. Do not independently introduce conflicting Prisma model definitions or migrations.

All user-owned records must be associated with the authenticated internal user ID. Never trust a user ID supplied by the frontend for authorization.

---

5. Proposed API Contracts

These are initial endpoint proposals and must be agreed upon with the team before implementation.

Method| Endpoint| Purpose
POST| "/api/auth/register"| Register an account
POST| "/api/auth/login"| Authenticate a user
POST| "/api/auth/logout"| Revoke the current session
GET| "/api/auth/verify-email"| Verify an email address
GET| "/api/classroom/connect"| Begin Classroom authorization
GET| "/api/classroom/callback"| Handle OAuth callback

Classroom assignment import should be triggered by the appropriate initial connection/import workflow. Do not introduce a user-facing manual sync feature, since manual sync is outside the approved PRD scope.

The exact import service/API boundary should be agreed with the team.

---

6. Technical Constraints

- Frontend: React + TypeScript + Vite.
- Backend: Node.js + Express + TypeScript.
- Database: PostgreSQL.
- ORM: Prisma.
- Authentication: server-managed sessions.
- Classroom integration: Google OAuth and Google Classroom API.
- Repository: GitHub.
- Follow the approved layered backend organization.
- Frontend must communicate with backend through REST APIs.
- Do not store passwords or OAuth tokens in plaintext.
- Do not place secrets in source code or GitHub.
- Do not introduce unapproved technologies or external services.
- Do not modify unrelated slices without coordination.

The precise session cookie/token implementation must follow the team's approved security decision; it must not be assumed to be finalized.

---

7. Implementation Workflow

Follow this workflow separately for every slice:

1. Read the slice requirements and relevant architectural context.
2. Give the AI coding agent only the context needed for that slice.
3. Ask it to implement the slice without modifying unrelated functionality.
4. Review the generated code and compare it against the acceptance criteria.
5. Run relevant tests and manually verify the behavior.
6. Record any defects and request targeted revisions.
7. Accept, revise, or reject the implementation as a human reviewer.
8. Commit the accepted implementation to a feature branch.
9. Integrate it with the shared project after review.
10. Record the prompt, changes, test results, and human decision in the Workflow Evidence Log.

Do not move to the next dependent slice until the current slice has passed its required checks.

---

8. Testing Requirements

Slice| Important tests
S01| Valid registration, duplicate email, invalid input, password hashing, verification
S02| Valid login, incorrect password, unverified account, session creation
S03| Successful logout, revoked-session rejection, other-device session preservation
S19| OAuth success, authorization denial, invalid callback, token protection
S20| Successful import, duplicate prevention, missing due date, API failure, manual deadline preservation

Use automated tests wherever practical and record actual test results. Do not report mocked external integrations as successful live integrations.

---

9. External Integration Risks

The following integrations require external configuration:

- Email delivery for account verification.
- Google OAuth credentials and Classroom API access.
- Secure storage of Google OAuth tokens.

If credentials are unavailable, use clearly identified development test doubles or mocks to test application logic. Document the limitation and do not claim the live integration is complete.

---

10. Completion Definition

A slice is complete only when:

- Its implementation meets the acceptance criteria.
- Relevant automated tests pass.
- Manual verification has been performed where appropriate.
- The implementation respects the approved architecture and ADRs.
- No unrelated functionality has been unintentionally changed.
- The human reviewer has recorded an Accept decision.
- The work has been committed and integrated.
- Evidence has been added to the Workflow Evidence Log.

Next planned work: S21 — Daily Google Classroom Synchronization, coordinated with the team.