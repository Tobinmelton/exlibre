# ExLibre Project Log

## 2026-12-18 — Discovery initiated

### Decisions

- Application name: ExLibre.
- Linux AppImage is the primary packaging target.
- Future Windows portability is required.
- Calibre is a conceptual workflow reference, not a runtime dependency.
- Rust application core with Python library/worker bridge.
- ExLibre-managed library model.
- EPUB is the authoritative library format.
- Quarantine is mandatory for unapproved/incomplete/problematic imports.
- GPL-3.0 license selected for ExLibre-owned code.
- No telemetry by default.

### Library and metadata

- One authoritative book record with a many-to-many author relationship.
- One book may appear under every relevant author.
- `Unknown` does not satisfy required metadata and remains reviewable.
- Required approval metadata: title, author, subjects/tags, description.
- Publication date is stored.
- MVP supports one library; multiple libraries are a later feature.
- Structured metadata editing only in MVP.
- Metadata is embedded in EPUB and stored in ExLibre's database.

### Import and conversion

- Import moves supported files from local/removable/NAS locations into quarantine.
- MOBI conversion failures remain quarantined and source files are not deleted.
- PDF conversion is attempted for all PDFs; difficult output requires review.
- OCR acceptance requires a configurable confidence threshold.
- DRM/protected files are detected and quarantined without bypassing protection.

### Device sync

- Generic USB-mass-storage Kindle profile is the MVP target.
- Dedicated Kindle selection/collection state controls sync.
- Device sync mirrors the selected set.
- Proposed removals are previewed and require confirmation every sync.
- EPUB is sent where supported; independent local conversion is the fallback.

### UI/product boundaries

- Ten UI concepts are required before coding.
- UI should be approachable rather than business-like.
- Large primary action controls near the top are currently acceptable.
- System theme is applied at startup.
- No built-in reader in MVP; open with the system EPUB reader.
- CLI is post-MVP and should reuse the Rust core service.

### MVP roadmap additions

- Inbox-style quarantine review dashboard.
- Batch metadata cleanup rules.
- Side-by-side duplicate comparison.
- Portable library import/export.
- Integrity scan and repair/reconversion queue.
- Background indexing and full-text ebook search.

### Network/privacy

- Anonymous MVP providers: Open Library, Google Books, Internet Archive,
  Wikidata.
- Exact identifier match from the highest-priority provider wins.
- Lookup is automatic during quarantine and queues offline.
- Requests are rate-limited and cached.
- MVP must not upload ebook contents.
- Any future content upload requires separate legal/privacy review and consent.

### Safety

- Operations should be transactional, resumable, and backed by audit logs.
- Original files remain until verified output is accepted.
- Duplicate resolution is manual.
- Duplicate score prioritizes required metadata, total metadata, then integrity.
- EPUB wins ties, subject to explicit confirmation.
- Recoverable files remain until manually purged.

### Current files

- Project scope: `EXLIBRE_PROJECT_SCOPE.md`
- Existing workflow scripts: `scripts/`
- Existing independent MOBI converter prototype:
  `convert_mobi_to_epub.py`

### Open work

- Resolve final OCR engine and confidence threshold during architecture design.
- Select UI concept and iterate it.
- Select UI framework after concept approval.
- Define Kindle storage signatures and sync-format fallback tests.
- Produce user stories and acceptance criteria.
- Approve architecture and final MVP before coding.

## UI concept selection

- Ten concepts created in `EXLIBRE_UI_CONCEPTS.md`.
- Selected base concept: Library Inbox.
- Visual density: spacious and visual.
- Default landing: dashboard summary.
- Visual character: neutral system-native.

## UI refinement

- Dashboard shows quarantine, active work, missing metadata, provider failures,
  conversion/integrity failures, Kindle state, recent books, incomplete series,
  and offline queue.
- Quarantine grouping will use author/title/metadata-oriented organization.
- Bulk approval requires a summary and one confirmation.
- Direct inbox actions are deferred until wireframe iteration.

## Draft scope completed

- Added explicit MVP acceptance criteria.
- Added explicit MVP non-goals.
- Added approval/review gate before code begins.
- No application implementation has started.

## Static UI concepts created

- Added `ui-concepts/index.html` concept gallery.
- Four variants:
  - Library Inbox
  - Reading Room
  - Curation Desk
  - Review Focus
- Prototypes are static HTML/CSS/JavaScript only.
- Gallery was syntax-checked and rendered in the browser.
- No production application code has been started.

## Test fixture and storage location

- Created `exlibre-test-books/` with 100 randomly selected EPUB copies.
- Included `MANIFEST.csv` to record source paths and checksums/metadata later.
- Source collection is currently EPUB-only; future mixed-format fixtures can be
  added when MOBI/PDF samples are available.
- ExLibre's managed storage root now targets the current user's Documents
  directory as `Documents/ExLibre`.

## Library Inbox refinement

- User selected Library Inbox as the starting direction.
- “Recently added” is positioned before the quarantine inbox.
- Kindle concept exploration is the next UI task.

## Kindle UI direction

- Selected a four-step transfer queue: Select, Prepare, Review, Sync.
- Books use a dedicated “Send to Kindle” state.
- Preview uses summary cards with expandable exact additions/removals.
- Disconnected state shows last-known device contents and a reconnect prompt.
- Added a fifth static Kindle transfer prototype.

## Full HTML UI mockup

- Added `ui-mockup/index.html`, `styles.css`, and `app.js`.
- Mockup uses Library Inbox as the primary design.
- Recently added books are shown before quarantine.
- Included Dashboard, Library, Quarantine, review, Kindle, and Settings views.
- Added grid/list, modal, selection, theme, and navigation interactions.
- Browser smoke-tested Dashboard, Quarantine, one-book review, and Kindle.
- All interactions are UI demonstrations; no production processing is present.

## Kindle current-device list

- Added a dedicated “Books currently on Kindle” section.
- Distinguishes ExLibre-selected, unselected, and Kindle-only books.
- Supports marking removable books for the final removal review.
- Removals remain provisional until the sync-confirmation step.

## UI design accepted

- Client accepted the full Library Inbox HTML mockup as the starting baseline.
- Recently added appears above quarantine.
- Dashboard, Library, Quarantine, detailed review, Kindle, and Settings are
  represented.
- Kindle current-device inventory and removable-book selection are included.
- UI implementation details will continue to follow the approved mockup.

## Session handoff — 2026-12-19

### Current milestone

Discovery and UI design are complete enough to begin implementation after the
client approves the proposed architecture. No production application code has
been started.

### Approved artifacts

- Product requirements: `EXLIBRE_PROJECT_SCOPE.md`
- Original UI concept gallery: `ui-concepts/`
- Accepted full interactive mockup: `ui-mockup/index.html`
- Accepted mockup guide: `ui-mockup/README.md`

### Accepted design

- Library Inbox is the starting UI.
- Dashboard launches first.
- “Recently added” appears above quarantine.
- Dashboard, Library, Quarantine, one-book review, Kindle, and Settings screens
  are represented.
- Kindle uses Select → Prepare → Review → Sync.
- Kindle has a separate current-device book inventory with safe removal
  selection.

### Proposed implementation direction

- Tauri 2 desktop application.
- Rust application core and UI command layer.
- SQLite persistence.
- Full-text search/indexing component.
- Python worker only for specialized ebook parsing/conversion and OCR.
- Independently packaged Linux AppImage; Windows portability retained.
- GPL-3.0 for ExLibre-owned code.

### First proposed coding phase

1. Create Tauri/Rust foundation.
2. Put the approved Dashboard shell into the Tauri UI.
3. Add license/attribution and project structure.
4. Define SQLite schema migrations.
5. Establish resumable job/logging infrastructure.

### Handoff instruction

When work resumes, first ask the client to approve the implementation plan.
Then begin only phase 1; do not expand directly into metadata, conversion, or
Kindle implementation.

## 2026-12-19 — Backend and UI foundation created

### Implemented

- Created `exlibre/` Rust workspace.
- Added `crates/exlibre-core` domain and SQLite foundation.
- Added migrations for books, authors, subjects, series, jobs, audit events,
  settings, Kindle devices, and device books.
- Added dashboard, book, job, and audit query services.
- Added Tauri 2 host and command boundary.
- Added managed library data-directory layout.
- Added GPL-3.0 `LICENSE` and initial ExLibre icon.
- Copied the accepted mockup into a Vite frontend.
- Added a thin backend-readiness bridge; major actions remain mock-only.
- Added Linux AppImage bundle configuration.

### Verification

- `cargo test --workspace`: passed.
- `cargo check -p exlibre`: passed.
- `npm run build`: passed.
- Production UI bundle rendered in browser.

### Deliberately deferred

- Importing/moving real files.
- EPUB metadata reads/writes.
- Provider lookups.
- MOBI/PDF conversion.
- Duplicate resolution.
- Search indexing.
- Kindle device detection and transfer.
- Real settings persistence.

### Next task

Refine the accepted frontend inside Tauri, then begin the first real feature
vertical slice: import inventory into quarantine and job/audit tracking.

## 2026-12-19 — First real feature slice: quarantine import

### Implemented

- Native Tauri folder picker.
- Recursive or non-recursive EPUB, MOBI, and PDF discovery.
- Safe move into the ExLibre quarantine directory.
- Collision-safe filenames.
- Cross-filesystem copy/remove fallback.
- Durable `books` records with quarantine status.
- Resumable import job records and per-file job items.
- Job progress metrics and audit events.
- Dashboard summary refresh after import.
- Real persisted quarantine rows in the accepted inbox UI.

### Tests

- Recursive import.
- Collision handling.
- Non-recursive scanning.
- Workspace Rust tests.
- Tauri backend compilation.
- Vite production build and JavaScript syntax.

### Safety boundary

- No EPUB metadata is altered.
- No MOBI/PDF conversion runs.
- No external providers are called.
- No Kindle/device files are touched.
- Files not successfully moved remain at the source path.

## Series UI fixture

- Created `exlibre-series-test-books/` with 25 copied EPUBs.
- Fixture series:
  - Dune: 6 books
  - Women's Murder Club: 6 books
  - Jack Reacher: 7 books
  - Alex Cross: 6 books
- `SERIES_MANIFEST.csv` records expected series name and position.
- The fixture is separate from the main 100-book import fixture so series-view
  behavior can be tested without obscuring it with unrelated random books.
