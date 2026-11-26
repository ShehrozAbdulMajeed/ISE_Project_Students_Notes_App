# ADR-005: PostgreSQL Metadata with Amazon S3 Object Storage

- **Status:** Accepted
- **Date:** 2026-11-15
- **Decision owners:** Project team
- **Scope:** File bytes, metadata, folder hierarchy, file references, upload/download operations, and deletion lifecycle

## Context

The validated PRD requires cloud-backed file storage, multi-device access, upload progress and manual retry, storage usage visibility, supported academic file formats, nested folders, shared file references, and a seven-day Trash lifecycle. The application does not edit file contents. Previously downloaded files may be opened offline using device capabilities, but offline editing and conflict resolution are out of scope.

A file may be referenced from multiple folders. Removing one reference must not delete the underlying file while other references remain. Folder hierarchy and keywords are application concepts and require relational querying. The team explicitly selected PostgreSQL for application records and Amazon S3 for actual file bytes. The backend is the only application component permitted to communicate with S3.

## Decision drivers

- Reliable cloud storage of file bytes.
- Relational integrity for folder hierarchy, metadata, ownership, and shared references.
- Backend-enforced authorization.
- Provider isolation and manageable failure recovery.
- Seven-day Trash and delayed permanent deletion.
- Avoidance of cross-system transaction assumptions.

## Alternatives considered

1. **Store file bytes in PostgreSQL.**
   - Advantages: one persistence technology and simpler transactional coordination.
   - Disadvantages: database growth and backup/performance costs for file content.
2. **Use object storage for bytes and PostgreSQL for metadata/relationships.**
   - Advantages: object storage fits file content; relational database supports hierarchy, references, ownership, and queries.
   - Disadvantages: S3 and PostgreSQL cannot participate in one atomic transaction; compensating cleanup/reconciliation is required.
3. **Delegate all file management to a third-party file platform.**
   - Advantages: may provide ready-made upload/download features.
   - Disadvantages: provider data model may not support the required folder references, Trash lifecycle, and ownership semantics cleanly.

## Decision

Use **Amazon S3 for actual file bytes** and **PostgreSQL for file metadata, folder hierarchy, ownership, file references, Trash state, storage accounting, and durable cleanup tracking**.

The backend accesses S3 through a `FileStorageProvider` adapter. The frontend must never communicate directly with S3 or hold privileged S3 credentials. Folder hierarchy is managed by PostgreSQL; S3 key prefixes are not the authoritative folder structure.

Represent the underlying file separately from its folder references:
- one stable internal file identity and metadata record per stored file;
- one or more `FileReferences` linking the file to folders;
- removing a reference does not delete the file while other references remain;
- when the last reference is removed, apply the PRD's Trash lifecycle.

### Upload and download

- Stream uploads through the backend rather than loading entire files into memory.
- After S3 confirms upload, persist the corresponding metadata/reference in PostgreSQL.
- If S3 upload succeeds but metadata persistence fails, attempt compensating S3 cleanup and retain enough information to reconcile cleanup failure.
- Mediate downloads through the backend after ownership checks.
- Support resumable downloads through HTTP Range, with appropriate object identity/version validation and partial-content responses.
- Resumable uploads are not selected by this ADR.
- An interrupted upload fails visibly and can be retried by the user.

### Deletion and Trash

- Do not call S3 while a PostgreSQL transaction is open.
- Update folder/reference/Trash state transactionally in PostgreSQL.
- Track eventual object deletion using durable cleanup work (for example, a `StorageCleanupJobs` record with status, attempts, next-attempt time, and last error).
- After the seven-day retention period, a worker requests S3 deletion.
- Do not permanently remove the corresponding database metadata until S3 deletion is confirmed.
- If S3 deletion fails, retain cleanup tracking for retry.
- Cleanup work required for account deletion must survive deletion of ordinary user records.

### Capacity and accounting

PostgreSQL maintains application-side per-user usage/accounting and upload reservations as needed to prevent concurrent uploads from knowingly exceeding quota. Provider-reported capacity/usage is authoritative where available. The application displays total, used, and remaining storage according to the validated PRD, warns below 15% remaining, and blocks uploads when insufficient capacity is available.

## Rationale

Object storage is suited to file bytes, while PostgreSQL provides the relational integrity required for user-owned folders, shared references, and Trash. Backend mediation provides one authorization boundary and isolates provider-specific behavior. Durable cleanup work handles the unavoidable partial-failure cases between the database and S3.

## Consequences

### Positive
- File bytes and relational metadata have appropriate storage systems.
- Folder hierarchy and shared references remain under application control.
- Provider-specific operations are isolated behind an adapter.
- Deletion and upload failures can be tracked and reconciled.
- Backend authorization applies consistently to file operations.

### Negative / risks
- PostgreSQL and S3 operations are not atomic together.
- Cleanup workers and reconciliation logic are required.
- Provider-reported capacity may not update instantaneously.
- Backend-mediated streaming consumes backend network resources and requires careful stream/error handling.

## Constraints and invariants

- Amazon S3 is the selected object-storage provider.
- PostgreSQL is the authoritative store for metadata and folder relationships.
- S3 access is backend-only; objects are not public by default.
- Stable internal file IDs/object keys are used in database relationships; expiring URLs are not permanent references.
- Moving a file changes its folder reference, not its S3 object.
- Duplicate upload filenames use the PRD's suffix behavior; never overwrite existing content.
- Rename collision behavior follows the validated PRD.
- Move-collision behavior remains unresolved in the PRD and must not be invented by this ADR.
- Supported file formats and seven-day Trash behavior follow the validated PRD.
- No in-app content editing, offline editing, or resumable uploads are implied.

## Explicitly unresolved

- Move-collision behavior.
- Exact S3 cleanup retry/backoff limits.
- Whether Trash counts against the displayed quota, if not settled in the validated PRD.
- Exact provider-capacity refresh/reconciliation strategy.
- Exact S3 bucket layout, encryption configuration, lifecycle policy, and hosting/network deployment details (implementation/security configuration to be specified without weakening the above boundaries).

## Related documents

- `architecture.md`, Sections 1, 2, 5, 6, 7, 8, and 9.
- `AGENTS.md`, Sections 9–11 and 14.
