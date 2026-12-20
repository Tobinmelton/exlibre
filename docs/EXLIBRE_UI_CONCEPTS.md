# ExLibre UI Concepts

These are initial, non-visual interaction concepts. They are deliberately varied
so the selected direction can be refined before any application code is written.

## 1. Bookshelf Command Bar

A spacious library home with large buttons across the top:

- Library
- Add Books
- Quarantine
- Kindle
- Settings

Below is a browsable cover-grid with a persistent right-side inspector.

**Approachability:** Cover-first and familiar.
**Best for:** Visual discovery and casual browsing.
**Risk:** Large libraries can feel overwhelming without strong filtering.

## 2. Library Inbox

The primary screen is split into two large destinations:

- **Ready Library**
- **Quarantine Inbox**

Quarantine is presented like a review inbox with progress, confidence, and
suggested fixes. Approved books appear immediately in a clean library view.

**Approachability:** Makes the cleanup workflow explicit.
**Best for:** The user's curation-heavy workflow.
**Risk:** The library may feel secondary to maintenance.

## 3. Split Workspace

One consistent three-pane workspace:

1. Navigation and filters
2. Book list or cover grid
3. Metadata/details editor

Quarantine and approved books use the same interface, separated by a state tab.

**Approachability:** Predictable and efficient.
**Best for:** Repetitive review and comparison.
**Risk:** Can resemble a professional productivity application.

## 4. Pipeline Board

Books move through visible stages:

- Incoming
- Inspecting
- Needs Review
- Ready
- Kindle

Cards show current task, metadata completeness, and blockers. A classic table or
grid can be opened when detailed editing is required.

**Approachability:** Progress and bottlenecks are easy to understand.
**Best for:** Monitoring large imports.
**Risk:** Less convenient for everyday searching and reading.

## 5. Reading Room

A calm, home-library inspired interface with a shelf, author alphabet, series
collections, and a search field at the center. Top actions remain large and
simple. Maintenance views open in dedicated task panels.

**Approachability:** Warm and non-business-like.
**Best for:** Browsing a mature, cleaned library.
**Risk:** Dense controls may need adaptation for power users.

## 6. Search-First Library

The application opens to a prominent search bar with natural suggestions:

- `author:`
- `subject:`
- `series:`
- `missing:description`
- `status:quarantine`

Results can switch between table, cover, and compact list views.

**Approachability:** Familiar web-search interaction.
**Best for:** Very large collections and quick retrieval.
**Risk:** New users may not discover less-obvious maintenance actions.

## 7. Curator Dashboard

A lightweight home dashboard summarizes:

- New/quarantined items
- Missing metadata categories
- Duplicate groups
- Conversion failures
- Kindle changes
- Recently imported books

Each summary card opens the corresponding focused workspace.

**Approachability:** Clear priorities and next actions.
**Best for:** Users who prefer task-driven sessions.
**Risk:** Dashboard can become “busy” or overly metric-oriented.

## 8. Author and Series Explorer

The library is primarily explored by authors and series:

- Author alphabet and author portraits/initials
- Expandable series rows
- Ordered volume lists with missing-volume markers
- Book details as a sliding panel

Search and quarantine remain available from the main toolbar.

**Approachability:** Mirrors how readers remember books.
**Best for:** Series-heavy collections.
**Risk:** Standalone nonfiction and subject browsing need equal attention.

## 9. Card Review Studio

Each selected book opens as a large editable card:

- Cover
- Current title/author
- Metadata completion checklist
- Provider suggestions
- Duplicate candidates
- Before/after field comparison

The left side supports multi-select and filtering; keyboard next/previous moves
through the queue.

**Approachability:** One book is reviewed at a time with clear focus.
**Best for:** Manual cleanup and metadata quality.
**Risk:** Slower for simple bulk actions.

## 10. Adaptive Navigator

A single interface changes its emphasis by mode:

- **Browse:** covers and shelves
- **Curate:** quarantine queue and metadata cards
- **Organize:** tables and batch rules
- **Kindle:** sync selection and removal preview

Large mode buttons remain across the top, while the lower workspace changes
without opening a new application window.

**Approachability:** Simple mental model with room for advanced workflows.
**Best for:** Balancing ExLibre's curation, browsing, and device tasks.
**Risk:** Needs careful mode transitions to avoid inconsistency.

## Comparison Matrix

| Concept | Strength | Main tradeoff |
|---|---|---|
| Bookshelf Command Bar | Friendly, visual | Weaker for huge imports |
| Library Inbox | Excellent quarantine focus | Library browsing is secondary |
| Split Workspace | Fast and predictable | Slightly technical |
| Pipeline Board | Excellent progress visibility | Less useful for daily browsing |
| Reading Room | Warm and approachable | Dense power features harder to place |
| Search-First Library | Best for scale | Discovery actions less visible |
| Curator Dashboard | Clear task priorities | Can feel too analytical |
| Author/Series Explorer | Reader-centric organization | Other organization types may lag |
| Card Review Studio | Excellent manual quality control | Slower for bulk operations |
| Adaptive Navigator | Strong balance across workflows | Requires disciplined UI consistency |

## Recommended Starting Point

Create a hybrid from:

- Concept 10 as the application shell.
- Concept 2 for quarantine behavior.
- Concept 1 or 5 for the main approved-library view.
- Concept 9 for detailed manual review.

This combination supports the client’s priorities without forcing one rigid
workspace onto every task.
