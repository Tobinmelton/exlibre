# ExLibre Project Scope

## Status

**Document status:** Discovery / draft scope
**Last updated:** 2026-12-18

This is a living project document. No application code should be started until the
scope, interface concepts, and acceptance criteria are approved.

## 1. Product Vision

ExLibre is a focused, approachable ebook library and curation application. It
will provide a modern alternative to Calibre for the user's workflow without
attempting to reproduce Calibre's full feature set.

The primary goals are:

- Import, inspect, clean, and approve ebooks.
- Store reliable embedded and database metadata.
- Maintain an organized, ExLibre-managed library.
- Convert supported formats to EPUB.
- Prepare, synchronize, and mirror selected books to a Kindle.
- Provide clear progress and review states for long-running work.
- Remain independently maintainable and packageable for Linux first.

## 2. Platform and Packaging

### Confirmed

- Primary distribution: one self-contained Linux AppImage.
- Future portability target: Windows.
- The application must not depend on a Calibre installation.
- The system theme active when ExLibre starts should be used by the application.
- Open-source code may be used when permitted by its license.
- Reused open-source code must include attribution in the relevant source files.
- A continuing project log must document decisions, changes, risks, and work in
  progress so another developer or AI can resume the project.

### Current Technical Direction

- Rust application core.
- Python library/worker bridge for libraries or functionality where Python is the
  stronger fit.
- Use multithreading or async workers whenever independent work can be parallel.
- External provider access must be rate-limited.

This direction still needs a detailed architecture design after the feature scope
is approved. Rust/Python boundaries must be based on packaging, maintainability,
and measured performance needs rather than selected for novelty.

## 3. Library Model

### Confirmed

- ExLibre manages its own dedicated library folder.
- The default managed storage root is the current user's Documents directory:
  `Documents/ExLibre`.
- Imported files are moved into the managed library, not merely indexed in place.
- Individual author subdirectories are not required.
- Metadata in the ExLibre database performs the organizational heavy lifting.
- Approved ebook files and quarantine files must be stored in separate
  subdirectories.

### Metadata to Store

Primary book metadata:

- Title
- Author or authors
- Publication date
- File size
- Subject keywords/tags
- Series information
- Description

Additional operational metadata required for ExLibre:

- File path
- Format
- Approval/quarantine state
- Import date
- Modification/history state
- Integrity state
- Provider and provenance information
- Kindle/device selection and sync state
- Duplicate-group relationship
- Validation and review state

## 4. Author Behavior

### Confirmed

- ExLibre retains one authoritative book record and uses a many-to-many author
  relationship.
- A multiple-author book appears once under each matching author in author-based
  navigation or filtering.
- Physical duplicate book records must not be created merely to index coauthors.

## 5. Duplicate Books

### Confirmed

- Duplicate suggestions begin with normalized title plus normalized author.
- Duplicate resolution requires manual confirmation.
- The copy retained should be the one with the most complete metadata.
- A side-by-side comparison should be possible before the retention decision.

### Safety Requirements

- ExLibre must not silently delete a duplicate.
- The application must explain the completeness score and differences.
- Files not retained should be recoverable through quarantine, trash, or history
  according to the selected retention policy.
- The database must retain the relationship and decision history.

### Confirmed Completeness Recommendation

The recommended duplicate copy is ranked by:

1. Highest count of complete required fields.
2. Highest count of all supported metadata fields.
3. Best file-integrity result.

When recommendation scores tie, prefer EPUB. A duplicate may still be discarded
only after explicit user confirmation.

Rejected or replaced copies are retained until manually purged, with storage use
reported in the interface.

## 6. Search and Discovery

Search must cover:

- Title
- Author
- Subject keywords/tags
- Description
- Series
- Other supported metadata fields

Potential indexing approaches include database filters and a separate full-text
search index. The full-text option is a later scope decision.

## 7. Supported Formats and Conversion

### Primary Format

- EPUB is ExLibre's primary and preferred library format.

### Conversion Inputs

- MOBI
- PDF

### MOBI Policy

- If conversion cannot be completed and verified, retain the original MOBI in
  quarantine.
- Do not delete the original MOBI until a valid EPUB is produced and verified.

### PDF Policy

- Attempt conversion for all PDFs.
- OCR may be required for scanned/image PDFs.
- Difficult layouts must produce warnings and be available for manual review.
- ExLibre must preserve the source PDF until the resulting EPUB is accepted.

### Protected Files

- Detect DRM/protected files.
- Do not bypass protection.
- Move protected/unprocessable files into quarantine with a clear explanation.

The PDF/OCR engine and conversion quality thresholds remain to be selected.

### Conversion Acceptance

- Reflowable reading text is the primary PDF conversion goal.
- Layout fidelity is secondary to readable text and navigation.
- OCR output is accepted automatically only when it passes a configurable
  confidence threshold.
- Output below the threshold requires manual review and remains in quarantine.
- The exact OCR engine and initial confidence threshold remain open.

## 8. Import and Quarantine Workflow

### Confirmed

When a user imports a folder:

1. The folder and optional subfolders are scanned.
2. Supported ebook files are moved into a quarantine staging area.
3. Each file is inspected and processed independently.
4. Per-file progress and status are available in the application.
5. Complete or approved books move from quarantine into the approved library.
6. Incomplete, ambiguous, protected, damaged, or failed items remain in
   quarantine for automated retry or manual cleaning.

### Approval Requirements

A book is considered metadata-complete when it has:

- Title
- Author
- Subject keywords/tags
- Description

### Automatic Approval

The selected response was automatic promotion when the configured required
metadata is present.

- A required field containing `Unknown` does not count as complete.
- Such a book remains in quarantine and is flagged for review.

### Unknown Metadata

- Use `Unknown` when metadata cannot be resolved.
- Mark the book/field for review.

## 9. Metadata Lookup

### Providers Requested

- Open Library
- Google Books
- Internet Archive metadata
- Wikidata
- WorldCat or other credentialed library APIs

### MVP Credential Policy

- Initial MVP should enable only providers that work anonymously.
- No credentials are required for MVP.
- Credentialed WorldCat support should be planned for a later integration layer.

### Operational Requirements

- All external requests must be rate-limited.
- Results must be cached.
- Jobs must be resumable after interruption.
- Offline library use and editing remain available.
- Metadata lookups may be queued while offline.
- Long operations show an overall progress percentage and a live activity line.

### Privacy Boundary

The client selected that all available metadata and book contents may be sent
automatically. This is an architectural and legal risk because ebook contents
may be copyrighted or sensitive. It is therefore not approved for the MVP
implementation.

The MVP privacy default is:

- Send only metadata query fields and identifiers.
- Do not upload ebook contents.
- Do not upload covers without an explicit user action.

Sending book content requires a future, separately approved design with:

- Provider terms review.
- User-visible disclosure.
- Per-book or batch consent.
- A provider-specific data minimization policy.

### Provider Resolution

- Lookup runs automatically during quarantine processing.
- Offline requests are queued.
- Providers are consulted in this order:
  1. Open Library
  2. Google Books
  3. Internet Archive
  4. Wikidata
- An exact identifier match from the highest-priority provider wins.
- Credentialed providers are deferred beyond MVP and will use a system keyring
  when introduced.

## 10. Kindle Support

### Confirmed

- ExLibre must synchronize books to a connected Kindle in a Calibre-like
  workflow.
- A dedicated Kindle collection/device flag identifies the intended sync set.
- Sync status is visible for each book.
- Device synchronization is a mirror operation, including removal of books no
  longer selected.

### Safety Requirements

- Preview every proposed removal.
- Require user confirmation for removals on every sync.
- Never remove books from the Kindle based solely on an inferred state.
- Do not modify or delete the ExLibre library copy during device sync.
- Preserve progress only if supported by a later explicit bidirectional design;
  it is not part of the confirmed MVP.

Device detection, supported Kindle filesystem layouts, and supported formats
still need to be tested and documented.

### Confirmed MVP Device Behavior

- MVP supports USB mass-storage Kindle connections.
- ExLibre transfers EPUB when the target Kindle supports EPUB.
- Initial support target is a generic USB-mass-storage Kindle profile.
- ExLibre must detect supported generic Kindle storage signatures and warn for
  unknown/unverified devices rather than treating them as safe mirrors.
- Device firmware is currently unknown and must be included in test diagnostics.

## 11. Series Experience

### Confirmed

- Display series name and position.
- Allow a series to expand into all books in that series.

Potential UI presentation includes a series row, grouped browser, and expanded
detail timeline. Series normalization and handling of missing series numbers
remain open decisions.

## 12. User Interface Direction

### Confirmed

- The interface must be intuitive and approachable for an average user.
- It must not feel business-like or overly technical.
- Large primary actions near the top, similar to Calibre's conceptual convenience,
  are currently acceptable.
- The UI should follow the active system theme at startup.
- Ten main-interface concepts must be generated before coding.
- The chosen concept will be iterated and approved before implementation.

### Selected Initial Direction

- Primary concept: **Library Inbox**.
- The application opens to a dashboard summary.
- The interface is spacious and visual.
- The visual treatment follows a neutral system-native style rather than a
  playful or editorial skin.
- The approved-library and metadata-review screens will be iterated from this
  concept before coding begins.

The ten generated starting concepts are documented in
`EXLIBRE_UI_CONCEPTS.md`.

### Dashboard

The launch dashboard summarizes:

- Quarantine item count.
- Current imports and conversions.
- Missing required metadata by category.
- Metadata lookup progress and failures.
- Conversion and integrity failures.
- Kindle connection and sync preview.
- Recently added books.
- Series with missing volume numbers.
- Offline requests waiting to run.

### Quarantine Inbox

- The inbox is primarily organized and grouped by author, title, metadata state,
  and related searchable categories rather than enforced pipeline columns.
- Bulk approval shows a summary and differences before requiring one
  confirmation.
- Direct single-item and batch actions remain a later UI design decision.

## 13. Additional Feature Ideas to Consider

These are proposed, not yet confirmed:

- Inbox-style quarantine review dashboard.
- Before/after metadata comparison.
- Duplicate comparison side by side.
- Per-operation undo and restore.
- Audit history and per-book provenance.
- Batch cleanup rules for title, authors, punctuation, and series.
- Automatic cover lookup with manual selection.
- Series grid with missing-volume detection.
- Smart collections and saved searches.
- Reading status, rating, and personal notes.
- Portable library import/export between ExLibre installations.
- Integrity scanner and reconversion queue.
- Plugin providers and converters.
- Command-line companion for automation.
- Database/file backup snapshots.
- Background indexing.
- Full-text book content search.
- Keyboard-first navigation and command palette.
- Accessible table/card views with user-selectable density.

## 13A. Feature Roadmap

### MVP Enhancements

- Inbox-style quarantine review dashboard.
- Batch cleanup rules for title, authors, punctuation, and series.
- Side-by-side duplicate comparison.
- Portable library import/export between ExLibre devices.
- Integrity scan and repair/reconversion queue.
- Background indexing and full-text ebook search.

### Later Release Candidates

- Collections/shelves and smart saved searches.
- Series timeline/grid with missing-volume detection.
- Expanded portability and migration tooling.
- Additional indexing and integrity workflows.

### Not Yet Assigned to a Release

- Before/after metadata comparison.
- Per-operation undo and restore beyond the already-confirmed recovery
  requirements.
- Automatic cover lookup and manual selection.
- Reading status, ratings, and notes.
- Provider/converter plugins.
- Command-line companion.
- Per-book provenance UI.
- Keyboard shortcuts and command palette.
- Accessible table/card density controls.

## 13B. Accepted UI Baseline

The accepted UI baseline is the full mockup in `ui-mockup/index.html`.

### Shell

- Top navigation: Dashboard, Library, Quarantine, Kindle.
- Global search across the library.
- Theme preview/system-theme direction.
- Persistent sidebar groups for overview, curation, library organization, and
  Kindle.
- Dedicated Settings action and Add Books action.

### Dashboard

- Opens by default.
- Summary cards for quarantine, attention, active work, and Kindle state.
- Recently added covers appear above the quarantine inbox.
- A compact quarantine preview exposes the files needing attention.

### Library

- Cover-grid and list layouts.
- Search and filters for all books, Kindle selection, and series membership.
- Multiple-author records remain represented by one authoritative record.
- Kindle status is visible on covers/list rows.

### Quarantine

- Dashboard-style summary counts.
- Inbox grouped/filterable by issue, author, title, or metadata state.
- Per-file progress, status, required-field issues, and direct review actions.
- Bulk selection and summary-based approval confirmation.
- Focused one-book review compares embedded metadata with provider suggestions.

### Kindle

- Four steps: Select, Prepare, Review, Sync.
- A dedicated “Send to Kindle” state selects approved library books.
- Add, local-conversion, removal, and unchanged summaries.
- A separate “Books currently on Kindle” inventory remains available even when
  disconnected.
- Device books can be identified as still selected, unselected, or Kindle-only.
- Removable books can be selected individually or in bulk.
- Removal choices remain provisional until the exact sync plan is reviewed and
  confirmed.
- The sync button is unavailable without a connected supported device.

### Styling

- Spacious but information-capable.
- Neutral and system-native rather than business-dashboard heavy.
- Approachable book-cover presentation.
- Large primary actions remain visible.
- Supports light/dark appearance.

The full mockup is illustrative and contains no production processing.

## 14. Safety, Backups, and Recoverability

### Confirmed or required by the workflow

- Quarantine is the safety boundary for unapproved files.
- Conversion and metadata updates must be verifiable.
- Original source files must be retained until output is accepted.
- Destructive Kindle operations require explicit preview and confirmation.
- Operations should be transactional and resumable.

### To Define

- Database snapshot frequency.
- Disk-space checks.
- Recovery behavior after partial imports.
- How many operation logs and audit entries are retained.

### Confirmed Recovery Decisions

- User-initiated rollback must be available for metadata edits, conversions,
  import moves, quarantine decisions, duplicate decisions, and sync-plan
  exclusions.
- ExLibre must provide a manual database/file snapshot operation.
- Recoverable files remain available until the user manually purges them.

## 15. Linux and Windows Portability

### Linux MVP

- Self-contained AppImage.
- No Calibre dependency.
- Desktop integration and file association behavior to be defined.

### Future Windows Portability

- Core and UI must avoid Linux-only assumptions.
- File moving, path casing, device detection, key storage, and packaging must use
  platform abstractions.
- Python worker dependencies must be tested for cross-platform packaging.
- A Windows installer/package type remains a later decision.

### Application Boundaries

- ExLibre-owned source code is licensed under GPL-3.0.
- Vendored or adapted third-party GPL code must retain its license and attribution.
- A command-line companion is planned after MVP and reuses the Rust core service.
- ExLibre does not provide a built-in reader in MVP.
- Opening a book launches the user's configured/default EPUB reader.
- No telemetry is sent by default.
- Optional diagnostics are local-only logs unless a future consent feature is
  separately approved.

## 16. Project Log

A separate project log will record:

- Client decisions
- Scope changes
- Architecture decisions
- Completed work
- Blockers
- Open questions
- External licenses and source attribution
- Test and validation results
- Next-session handoff

Suggested file: `PROJECT_LOG.md`.

## 17. Open Questions

1. Which OCR engine should be used, and what default confidence threshold is
   required?
2. Which generic Kindle storage signatures are reliably detectable across the
   intended test devices?
3. When should multiple libraries be added after the one-library MVP?
4. Whether any future opt-in workflow may send selected excerpts or covers to a
   metadata provider.
5. Which UI framework best satisfies system theming, Rust core integration,
   AppImage packaging, and future Windows packaging?

## 19. Additional Client Decisions

### Library Scope

- MVP supports one library.
- Multiple independent libraries are planned for later releases.

### Metadata Editing

- MVP provides structured metadata fields only.
- Raw OPF/XML editing is not part of the MVP.

### Import Locations

- MVP should support local folders, removable devices, and network/NAS locations.

### Kindle Fallback

- For Kindle profiles that cannot accept EPUB, ExLibre converts to a supported
  local format with an independent conversion engine before transfer.
- The approved EPUB remains authoritative in the ExLibre library.

## 21. MVP Acceptance Criteria

The initial ExLibre MVP is complete when all of the following are demonstrable:

### Import and quarantine

- A user can select a folder, optionally recurse, and move supported ebooks into
  quarantine without deleting unrelated files.
- Every imported file has visible state, progress, errors, and retry behavior.
- EPUB, MOBI, and PDF inputs are identified without relying on filename alone.
- Incomplete, corrupt, protected, or failed items remain recoverable in
  quarantine.

### Curation

- The app extracts title, author(s), publication date, subjects, series, and
  description from EPUB when available.
- Provider lookup runs for quarantine items and is rate-limited, cached, and
  resumable.
- A user can edit structured metadata and write approved changes back to EPUB.
- Required fields set to `Unknown` remain incomplete.
- A record is approved only when its configured required fields pass validation.

### Duplicate handling

- Duplicate candidates are generated from normalized title and author.
- A side-by-side comparison shows metadata completeness, fields, file integrity,
  and format.
- The app recommends a copy but never discards a file without confirmation.
- Recoverable rejected copies remain until manually purged.

### Library and search

- Approved EPUBs are stored in one managed library with quarantine separate.
- One authoritative record supports multiple authors.
- Search returns matches across title, author, subject, description, series, and
  supported operational fields.
- Background full-text indexing is present and can be rebuilt.

### Conversion

- MOBI conversion produces a structurally valid EPUB before deleting a source.
- A failed MOBI conversion does not delete its source.
- PDF conversion produces warnings/review state where quality is uncertain.
- OCR confidence controls review behavior.
- Source formats remain recoverable until the conversion is accepted.

### Kindle

- A generic USB-mass-storage Kindle can be detected or explicitly reported as
  unsupported.
- The user can assign books to the dedicated Kindle selection.
- A sync plan clearly shows additions and removals.
- Every removal requires preview and confirmation.
- The sync operation does not modify the approved ExLibre library EPUB.

### Packaging and portability

- The Linux build runs as an AppImage without Calibre installed.
- The application does not send telemetry.
- The Rust core and Python worker boundary is isolated from Linux-specific UI
  and filesystem behavior.
- Core service calls can later be exposed by a CLI.
- Open-source attribution and licensing information is shipped with the build.

## 22. Explicit MVP Non-Goals

The MVP does not require:

- A full ebook reader.
- Reading annotations or bidirectional Kindle reading progress.
- Cloud synchronization between ExLibre installations.
- A marketplace/storefront or ebook acquisition service.
- Automatic DRM removal or circumvention.
- Calibre library/database compatibility.
- Multiple independent libraries.
- Always-on remote telemetry or analytics.
- Raw OPF/XML editing.
- Automatic upload of ebook contents.
- Support for every ebook format.
- Supporting every Kindle model or connection method.

## 23. Draft Scope Review Gate

Before coding begins, the client must approve:

- The MVP feature list and non-goals.
- The Library Inbox UI iteration.
- Privacy and network behavior.
- Conversion and Kindle acceptance criteria.
- Rust/Python architecture.
- GPL-3.0 licensing and third-party attribution approach.

After approval, the next artifacts are:

1. Annotated dashboard and quarantine wireframes.
2. Data and state model.
3. Rust/Python service architecture.
4. User stories and test cases.
5. Implementation plan and milestones.

## 24. Approved Design Gate

- The client accepted the full Library Inbox UI mockup as the design baseline.
- The UI mockup may now be refined while the production architecture and
  implementation are prepared.
- Production coding may proceed once the implementation plan is approved.

## 18. Discovery Decisions Still Needed Before Coding

- Approve the data model clarifications.
- Prioritize MVP and later optional features.
- Approve privacy/network boundaries.
- Select the initial device test matrix.
- Generate and review ten UI concepts.
- Select and iterate one UI direction.
- Define conversion and metadata acceptance tests.
- Approve packaging and architecture decisions.
- Produce user stories and acceptance criteria.
- Approve the final MVP scope.
