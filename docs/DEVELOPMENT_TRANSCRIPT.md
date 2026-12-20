# ExLibre Development Transcript

## Purpose

This document preserves the chronological project-development context from the
initial curation work through the first ExLibre foundation implementation. It is
intentionally sanitized for a public repository:

- Hidden system and tool instructions are excluded.
- Credentials, tokens, private account details, and unrelated machine data are
  excluded.
- Personal filesystem paths are represented generically when they are not part
  of the repository structure.
- Book samples are referenced by workflow rather than reproduced in the
  repository.

The more concise handoff remains in [`PROJECT_LOG.md`](PROJECT_LOG.md).

## 2026-12-17 — Ebook curation workflow

### Initial library state

The working area contained:

- `to-import`: ebooks with previously cleaned metadata.
- `wild`: a large unsorted incoming collection.

The desired end state was to curate title, author, subject, conversion, duplicate,
and filename quality before eventual library import.

### First ingestion pass

The following filesystem workflow was performed:

1. Created an `unclean` staging area.
2. Moved EPUB and MOBI files from `wild` into `unclean`.
3. Flattened ebook files into the staging root while preserving colliding files.
4. Removed stale nested directories after duplicate-name review.

Initial cleaned-reference conventions were established from `to-import`:

- Filename pattern: `Title - Author.ext`.
- Embedded metadata must agree with the display filename.
- Filename collisions must not silently overwrite files.

### Metadata inventory

All staged ebooks were read successfully. The inventory found:

- No missing title fields.
- No missing author fields.
- No metadata-read errors.

The project adopted a metadata-validation proposal:

1. Read embedded title, author, identifiers, and tags.
2. Prefer exact ISBN identifier matches.
3. Fall back to normalized title and author matching.
4. Record confidence, source, and proposed values.
5. Review ambiguous or unmatched records.
6. Apply only explicitly approved records.
7. Verify the result by rereading the modified file.

### External validation

Open Library and Google Books were reviewed as potential public metadata
providers. Open Library was used for the prototype due to ISBN lookup and
subject availability. The workflow cached responses and avoided uploading ebook
files.

### First validation batch

The read-only validation produced:

- 1,803 high-confidence records.
- 346 review records.
- 154 no-match records.

The high-confidence records were subsequently applied, including title/author
metadata and filename normalization. Collision-safe suffixes preserved all
files. A backup was created before modification and each changed file was
verified.

The cleaned set was moved into `to-import`; the remaining review/no-match records
were retained separately for later work.

## 2026-12-18 — Curating the main collection

### Emptying temporary areas

The old `wild` area was emptied after its EPUB/MOBI collection had been moved.
The completed review area was also cleared after accepted files had been moved.

### Subject metadata audit

An EPUB-focused audit found that `to-import` was readable but incomplete:

- 13,329 ebooks had subjects/tags.
- 3,560 lacked subjects.

A dry-run proposal report was designed with these output states:

- `high_confidence`
- `review`
- `no_match`
- `no_subjects`
- `error`

### New incoming collection

A new collection was moved into `unclean` for later curation. This became the
basis of the anticipated standalone workflow application.

### Product-direction discussion

The client decided that a focused standalone application would be preferable to
using Calibre's full UI and feature set. Important ideas included:

- Direct EPUB metadata reading/writing.
- A smaller converter engine.
- A reusable processing pipeline.
- A modern, approachable desktop UI.
- Resumable jobs, backups, collision checks, and audit history.
- A future standalone AppImage distribution.

## Conversion work

### Initial conversion script

An initial MOBI-to-EPUB wrapper was created. It supported:

- Dry runs.
- Recursive scanning.
- Output directories.
- Existing-file collision handling.
- CSV logs.
- Optional source deletion after successful output.

### Independent converter

The design was then changed to remove Calibre as a runtime dependency.
KindleUnpack was selected as a focused GPL-3 converter component and vendored
with attribution.

The independent converter:

1. Unpacked non-DRM MOBI files.
2. Extracted HTML, OPF, navigation, images, and metadata.
3. Normalized extracted markup into XHTML.
4. Repackaged resources into EPUB.
5. Verified ZIP integrity, package references, and mimetype structure.
6. Deleted a MOBI only after a verified EPUB existed.

The main collection conversion produced:

- 13,887 verified EPUB conversions.
- 3 malformed/unsupported MOBI files retained and later removed after explicit
  user confirmation.
- 15,073 EPUBs in the import-ready collection.

### Subject enrichment

After conversion, another direct EPUB package audit found:

- 12,004 EPUBs with subjects.
- 3,040 without subjects.
- 29 malformed EPUB packages.

The malformed files were deleted after explicit confirmation. Safe subject
proposals were then applied to 1,352 records. A CRC-corrupt font prevented one
record from being rewritten safely, and that record remained unchanged.

The no-subject records were moved into a separate `no-subjects` area for later
review. Generated curation scripts were preserved for reference.

## ExLibre product definition

### Naming and platform

The application was named **ExLibre**.

Confirmed product principles:

- Linux AppImage is the first packaging target.
- Windows portability must remain possible.
- Calibre is a conceptual reference, not a runtime dependency.
- Open-source components must retain their license and attribution.
- A Rust core with an isolated Python worker bridge is the initial architecture.
- A maintained project log must allow another developer or AI to resume work.

### Library model

- ExLibre manages one dedicated library in MVP.
- Approved, quarantine, trash/recovery, cache, snapshots, and logs are separate
  areas.
- Multiple independent libraries are deferred.
- EPUB is the authoritative library format.
- The default storage target is the current user's `Documents/ExLibre`.
- One authoritative database book record may have multiple authors.
- A multi-author book may appear under each author without physically duplicating
  the record.

### Core metadata

Primary metadata:

- Title
- Author(s)
- Publication date
- File size
- Subjects/tags
- Series and position
- Description

Operational metadata includes format, path, state, integrity, import history,
provenance, duplicate relationships, and Kindle selection/sync state.

### Approval rules

Required approval fields are:

- Title
- Author
- Subjects/tags
- Description

`Unknown` does not count as complete. Cleaned records are promoted from
quarantine only when they pass configured requirements. Structured metadata
editing is supported; raw OPF editing is outside MVP.

### Duplicate policy

Duplicate recommendations use normalized title and author. The preferred copy is:

1. Most complete required metadata.
2. Most complete supported metadata overall.
3. Best integrity result.
4. EPUB in a tie.

Duplicate decisions require user confirmation. Rejected/replaced files remain
recoverable until manually purged.

### Conversion

- MOBI conversion must be verified before source deletion.
- A failed conversion remains in quarantine.
- PDF conversion is attempted for all PDFs.
- OCR output must pass a configurable confidence threshold or require review.
- DRM/protected material is quarantined without bypass.

### External metadata

MVP providers are:

- Open Library
- Google Books
- Internet Archive
- Wikidata

Requests are automatic during quarantine, cached, rate-limited, and queued
offline. Exact identifier matches from the highest-priority provider win.

The public MVP privacy boundary is metadata and identifiers only. Ebook contents
are not uploaded. Any future content or cover upload requires separate consent,
terms review, and architecture work.

### Kindle scope

- Generic USB-mass-storage Kindle profile for MVP.
- Dedicated “Send to Kindle” selection.
- Device synchronization mirrors the selected library set.
- Sync previews additions, conversions, unchanged files, and removals.
- Every removal requires confirmation.
- The Kindle-only inventory remains visible when disconnected.
- EPUB is preferred; an independent local fallback conversion may be used for a
  device that cannot accept EPUB.
- Approved library EPUBs remain authoritative and are not modified by sync.

## UI discovery

Ten conceptual UI directions were documented. They included:

- Library Inbox
- Reading Room
- Curation Desk
- Review Focus
- Search-first, pipeline, and series-led alternatives

### Selected design

The accepted baseline is **Library Inbox**:

- Dashboard is the launch screen.
- Large primary Add Books/import action.
- “Recently added” appears above quarantine.
- Spacious, visual, neutral system-native presentation.
- Persistent navigation for Library, Quarantine, Kindle, and Settings.
- Quarantine is grouped/filterable by author, title, issue, and metadata state.
- Focused one-book review compares embedded and provider metadata.
- Bulk approval shows a summary before confirmation.

### Kindle UI

The accepted Kindle workflow is:

1. Select.
2. Prepare.
3. Review.
4. Sync.

The current-device inventory distinguishes:

- Still selected in ExLibre.
- Unselected in ExLibre.
- Kindle-only.
- Selected for removal.

## Static UI prototypes

Two prototype stages were produced:

1. A concept gallery with:
   - Library Inbox
   - Reading Room
   - Curation Desk
   - Review Focus
   - Kindle Transfer

2. A full interactive HTML mockup with:
   - Dashboard
   - Library grid/list
   - Quarantine inbox
   - One-book metadata review
   - Kindle transfer and current-device inventory
   - Settings
   - Add-books and batch-edit dialogs
   - Light/dark preview

All mockup interactions were illustrative; no files were modified.

## 2026-12-19 — Backend and UI foundation

### Architecture

The selected implementation stack is:

- Tauri 2 desktop host.
- Rust application core.
- SQLite persistence.
- Vite-built HTML/CSS/JavaScript frontend.
- Python worker boundary reserved for specialized ebook conversion/OCR.
- Linux AppImage target with future Windows portability.
- GPL-3.0 for ExLibre-owned code.

### Backend foundation

The first Rust foundation included:

- Managed library layout.
- SQLite migrations.
- Book, author, subject, series, job, audit, setting, and device models.
- Dashboard summary commands.
- Job creation and listing.
- Audit event recording.
- Tauri command boundary.
- GPL license and application icon.
- AppImage bundle configuration.

### Verification

The foundation passed:

- Core database tests.
- Workspace Rust tests.
- Tauri backend compilation.
- Frontend production build.
- Browser rendering smoke test.

### First real feature slice

The first production workflow implemented:

- Native folder selection.
- Recursive/non-recursive EPUB, MOBI, and PDF scanning.
- Safe move into quarantine.
- Collision-safe filenames.
- Cross-filesystem move fallback.
- Persistent quarantine-book records.
- Persistent jobs and per-file job items.
- Progress metrics and audit events.
- Dashboard refresh after import.
- Real imported quarantine rows displayed in the UI.

Current safety boundaries:

- No metadata writing yet.
- No external provider calls yet.
- No PDF/MOBI conversion in ExLibre yet.
- No Kindle/device file operations yet.

## Test fixtures

Two public-test fixtures were designed outside the repository:

- 100 randomly selected EPUB copies for general import testing.
- 25 EPUB copies across Dune, Jack Reacher, Alex Cross, and Women's Murder
  Club for series-view testing.

The actual ebook fixture files are not committed to the public repository.
Manifests may be generated separately during development.

## Git/GitHub setup

An incorrectly initialized repository boundary was discovered in the parent
ebook-working directory. A clean nested Git repository was established for
ExLibre so book collections and other private curation data would not be
committed.

The intended public repository includes:

- Rust/Tauri application code.
- Frontend code.
- Scope and UI documents.
- Project log and this sanitized transcript.
- License and attribution.

Build artifacts, node modules, generated databases, ebook collections, and
local test fixtures are ignored.

## Current next steps

1. Refine the accepted frontend inside the native Tauri application.
2. Test real import with the 100-book fixture.
3. Add EPUB metadata extraction and structured review.
4. Add provider lookup and subject enrichment.
5. Add verified conversion pipelines.
6. Add search indexing.
7. Add Kindle detection and sync planning.
8. Package and test the Linux AppImage.
