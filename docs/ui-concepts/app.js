const covers = [
  { title: "The Glass Orchard", author: "Mara Venn", a: "#456c58", b: "#183c31" },
  { title: "Atlas of Small Things", author: "Noah Reed", a: "#b26f48", b: "#6f3b32" },
  { title: "A Quiet Orbit", author: "Iris Bell", a: "#506a84", b: "#273d55" },
  { title: "Winter Archive", author: "Jonas Vale", a: "#8b8173", b: "#4b4843" },
  { title: "Field Notes on Rain", author: "Amelia North", a: "#4e7b79", b: "#214d4d" },
  { title: "The Seventh Lantern", author: "Leo Mercer", a: "#a07a41", b: "#5d4128" },
];

const rows = [
  { cover: 0, title: "The Glass Orchard", author: "Mara Venn", state: "Needs review", kind: "review", issues: "Description missing · 82% match", action: "Review" },
  { cover: 1, title: "Atlas of Small Things", author: "Noah Reed", state: "Checking", kind: "processing", issues: "Open Library lookup · 64%", progress: 64, action: "View" },
  { cover: 2, title: "A Quiet Orbit", author: "Iris Bell", state: "Ready", kind: "ready", issues: "All required metadata complete", action: "Approve" },
  { cover: 3, title: "Winter Archive", author: "Jonas Vale", state: "Duplicate", kind: "review", issues: "Similar title by the same author", action: "Compare" },
  { cover: 4, title: "Field Notes on Rain", author: "Amelia North", state: "Conversion failed", kind: "error", issues: "MOBI source retained safely", action: "Inspect" },
];

const concepts = {
  inbox: {
    notes: [
      ["Why this direction", "A neutral, spacious dashboard keeps the library approachable while exposing the curation inbox immediately. Summary cards lead to focused lists rather than trying to do everything on one screen."],
      ["Best discussion point", "Would you prefer the dashboard to show more books recently added, or keep the first screen mostly focused on cleanup and exceptions?"]
    ],
    render: () => `
      <section class="app-shell">
        ${topbar("Dashboard")}
        <div class="dashboard-layout">
          <aside class="sidebar">
            ${sideItem("Dashboard", "", true)}
            ${sideItem("All books", "13.3k")}
            <div class="sidebar-label">Curation</div>
            ${sideItem("Quarantine inbox", "1,688")}
            ${sideItem("Duplicates", "42")}
            ${sideItem("Conversion queue", "8")}
            <div class="sidebar-label">Library</div>
            ${sideItem("Authors", "4,201")}
            ${sideItem("Subjects", "328")}
            ${sideItem("Series", "612")}
            ${sideItem("Kindle", "Connected")}
          </aside>
          <div class="main-content">
            <div class="page-heading">
              <div><div class="eyebrow">Thursday, 19 December</div><h2>Good morning, Tobin</h2><p>Your library is healthy. Six items need a closer look.</p></div>
              <button class="secondary">Open activity log</button>
            </div>
            <div class="summary-grid">
              ${summary("Quarantine", "1,688", "6 currently processing")}
              ${summary("Needs attention", "6", "2 duplicates · 3 missing data", "var(--amber-soft)")}
              ${summary("Active jobs", "2", "Metadata and indexing", "var(--blue-soft)")}
              ${summary("Kindle", "Ready", "Last checked 4 min ago", "var(--green-soft)")}
            </div>
            <div class="section-title"><h3>Recently added</h3><span>View library →</span></div>
            ${bookStrip(6)}
            <div class="section-title" style="margin-top:24px"><h3>Quarantine inbox</h3><span>12,706 files in current batch</span></div>
            ${inboxTable()}
          </div>
        </div>
      </section>`
  },
  reading: {
    notes: [
      ["Why this direction", "This version softens the dashboard into a reading-room feel while keeping curation visible. It is the most approachable and least business-like of the four."],
      ["Best discussion point", "Does the library feel too relaxed for a 15,000+ book collection, or is this the tone you want ExLibre to establish?"]
    ],
    render: () => `
      <section class="app-shell">
        ${topbar("Library")}
        <div class="reading-layout">
          <aside class="reading-sidebar">
            <div class="app-logo"><span class="brand-mark">E</span><h1>ExLibre</h1></div>
            <input class="search big-search" placeholder="Search your library…">
            <div class="sidebar-label">Browse</div>
            ${sideItem("Library", "15,073", true)}
            ${sideItem("Authors", "4,201")}
            ${sideItem("Series", "612")}
            ${sideItem("Subjects", "328")}
            <div class="sidebar-label">Care for your library</div>
            ${sideItem("Quarantine", "1,688")}
            ${sideItem("Duplicates", "42")}
            ${sideItem("Repair queue", "3")}
            ${sideItem("Kindle", "Ready")}
          </aside>
          <div class="main-content">
            <div class="welcome-banner">
              <div><div class="eyebrow">Your library</div><h2>A little more order today.</h2><p>Most books are settled. A short review queue is waiting whenever you are ready.</p></div>
              <div class="shelf-visual">
                <i class="spine" style="--h:66px;--c:#4e6f5d"></i><i class="spine" style="--h:90px;--c:#b17d50"></i>
                <i class="spine" style="--h:78px;--c:#526c82"></i><i class="spine" style="--h:95px;--c:#8d5f53"></i>
                <i class="spine" style="--h:62px;--c:#b29a56"></i><i class="spine" style="--h:84px;--c:#60746c"></i>
              </div>
            </div>
            <div class="room-grid">
              <div class="room-panel">
                <div class="section-title"><h3>Recently added</h3><span>Cover view · Sorted by added</span></div>
                ${bookStrip(5)}
              </div>
              <div class="room-panel">
                <div class="section-title"><h3>Needs a moment</h3><span>6</span></div>
                <div class="attention-list">
                  ${attention("3", "Books missing descriptions")}
                  ${attention("2", "Possible duplicate groups")}
                  ${attention("1", "Conversion to inspect")}
                  ${attention("4", "Series information to confirm")}
                </div>
                <button class="primary" style="width:100%;margin-top:14px">Open quarantine inbox</button>
              </div>
            </div>
            <div class="room-panel" style="margin-top:20px">
              <div class="section-title"><h3>Series on your shelf</h3><span>Browse all →</span></div>
              ${seriesRow()}
            </div>
          </div>
        </div>
      </section>`
  },
  operations: {
    notes: [
      ["Why this direction", "A narrow action rail and persistent inspector make the inbox fast for repetitive work. The screen supports batch curation without hiding the selected book's details."],
      ["Best discussion point", "Would a persistent inspector be useful enough to justify less horizontal room, or should ExLibre stay primarily a broad dashboard?"]
    ],
    render: () => `
      <section class="app-shell">
        <div class="app-topbar">
          <div class="app-logo"><h1>ExLibre</h1></div>
          <div class="nav-pills"><button class="nav-pill active">Quarantine</button><button class="nav-pill">Library</button><button class="nav-pill">Kindle</button></div>
          <div class="top-actions"><input class="search" placeholder="Search files and metadata…"><button class="primary">Add books</button></div>
        </div>
        <div class="desk-layout">
          <nav class="icon-rail"><button class="rail-button">⌂</button><button class="rail-button active">▤</button><button class="rail-button">◫</button><button class="rail-button">↻</button><button class="rail-button">⚙</button></nav>
          <div class="desk-main">
            <div class="page-heading"><div><div class="eyebrow">Curation desk</div><h2>Quarantine inbox</h2><p>Review by author, title, or metadata confidence.</p></div><button class="secondary">Batch actions</button></div>
            <div class="stage-tabs"><button class="stage-tab active">All 1,688</button><button class="stage-tab">Needs metadata 1,652</button><button class="stage-tab">Duplicates 42</button><button class="stage-tab">Failed 12</button><button class="stage-tab">Ready 18</button></div>
            <div class="pipeline-table">
              <div class="pipeline-head"><span>Book / file</span><span>Issue</span><span>Metadata</span><span>Progress</span><span></span></div>
              ${pipelineRows()}
            </div>
          </div>
          <aside class="details-panel">
            <div class="eyebrow">Selected book</div><h3>The Glass Orchard</h3><div class="row-note">Mara Venn · EPUB</div>
            ${cover(0, "", "The Glass Orchard")}
            <div class="detail-field"><label>Title</label><input value="The Glass Orchard"></div>
            <div class="detail-field"><label>Author</label><input value="Mara Venn"></div>
            <div class="detail-field"><label>Subjects</label><div class="tag-list"><span class="tag">Literary fiction</span><span class="tag">Family</span></div></div>
            <div class="detail-field"><label>Missing</label><div style="color:var(--amber)">Description</div></div>
            <button class="primary" style="width:100%">Open full review</button>
          </aside>
        </div>
      </section>`
  },
  focus: {
    notes: [
      ["Why this direction", "This is the strongest dedicated review experience. It gives each book a calm, focused card while preserving the queue and showing exactly what the external provider suggests."],
      ["Best discussion point", "Should the main quarantine screen always use this review-card model, or should it appear only after selecting 'Review' from another list?"]
    ],
    render: () => `
      <section class="app-shell focus-shell">
        <div class="focus-top">
          <h2>ExLibre <span style="font:400 14px var(--font-ui);color:var(--muted)">/ Quarantine review</span></h2>
          <div class="nav-pills"><button class="nav-pill">Dashboard</button><button class="nav-pill active">Quarantine</button><button class="nav-pill">Library</button></div>
          <button class="secondary">Leave review</button>
        </div>
        <div class="focus-queue">
          <aside class="queue-list">
            <div class="section-title"><h3>Review queue</h3><span>18</span></div>
            <input class="search" style="width:100%;margin-bottom:12px" placeholder="Filter this queue…">
            ${queueItems()}
          </aside>
          <div>
            <article class="focus-card">
              <div class="focus-card-head">
                ${cover(0, "The Glass Orchard")}
                <div>
                  <span class="status review">Needs review</span>
                  <h2>The Glass Orchard</h2>
                  <h4>Mara Venn · EPUB · 1.8 MB</h4>
                  <div class="checklist">
                    <div class="check-item good">Title identified</div>
                    <div class="check-item good">Author identified</div>
                    <div class="check-item good">Subjects found</div>
                    <div class="check-item warn">Description missing</div>
                  </div>
                  <div class="progress-track" style="margin-top:18px"><div class="progress-fill" style="width:82%;background:var(--green)"></div></div>
                  <div class="row-note">Provider match confidence: 82%</div>
                </div>
              </div>
              <div class="metadata-compare">
                <div class="compare-label">Field</div><div class="compare-label">Current embedded metadata</div><div class="compare-label">Suggested by Open Library</div>
                <strong class="compare-label">Title</strong><div class="compare-cell">Glass Orchard</div><div class="compare-cell suggested">The Glass Orchard</div>
                <strong class="compare-label">Author</strong><div class="compare-cell">Mara Venn</div><div class="compare-cell suggested">Mara Venn</div>
                <strong class="compare-label">Subjects</strong><div class="compare-cell">—</div><div class="compare-cell suggested">Literary fiction · Family · Memory</div>
                <strong class="compare-label">Description</strong><div class="compare-cell" style="color:var(--amber)">Missing</div><div class="compare-cell suggested">A multigenerational story of a family orchard and the choices that shape a home.</div>
              </div>
              <div class="focus-actions">
                <button class="quiet">Skip for now</button>
                <div><button class="secondary">Keep current</button> <button class="primary">Accept suggestion and approve</button></div>
              </div>
            </article>
          </div>
        </div>
      </section>`
  },
  kindle: {
    notes: [
      ["Why this direction", "The Kindle workspace uses one clear sequence: choose, prepare, review, and sync. A dedicated device toggle on library books avoids creating a second collection model, while summaries keep the final change list understandable."],
      ["Best discussion point", "Would you like conversion preparation to run automatically in the background, or only after the user presses the sync button?"]
    ],
    render: () => `
      <section class="app-shell">
        ${topbar("Kindle")}
        <div class="dashboard-layout">
          <aside class="sidebar">
            ${sideItem("Dashboard")}
            ${sideItem("Library", "13.3k")}
            <div class="sidebar-label">Device</div>
            ${sideItem("Kindle transfer", "18", true)}
            ${sideItem("Transfer history")}
            ${sideItem("Device diagnostics")}
            <div class="sidebar-label">Last connection</div>
            <div class="side-item"><span>Kindle Paperwhite</span></div>
            <div class="side-item"><span style="color:var(--amber)">Disconnected · 2h ago</span></div>
          </aside>
          <div class="main-content">
            <div class="page-heading">
              <div><div class="eyebrow">Device workspace</div><h2>Prepare your Kindle</h2><p>Reconnect to sync. Last-known device contents remain available below.</p></div>
              <button class="secondary">Rescan for Kindle</button>
            </div>
            <div class="kindle-device-banner">
              <div class="device-illustration"><span>E</span></div>
              <div><div class="book-title">Kindle Paperwhite</div><div class="row-note">Disconnected · 3.2 GB free · 864 books last seen</div></div>
              <div style="margin-left:auto"><span class="status review">Reconnect to sync</span></div>
            </div>
            <div class="transfer-steps">
              <div class="transfer-step active"><b>1</b><strong>Select</strong><span>18 marked books</span></div>
              <i></i>
              <div class="transfer-step"><b>2</b><strong>Prepare</strong><span>Format check</span></div>
              <i></i>
              <div class="transfer-step"><b>3</b><strong>Review</strong><span>Confirm mirror changes</span></div>
              <i></i>
              <div class="transfer-step"><b>4</b><strong>Sync</strong><span>Device required</span></div>
            </div>
            <div class="section-title" style="margin-top:24px"><h3>Transfer queue</h3><span>Dedicated “Send to Kindle” selection</span></div>
            <div class="transfer-grid">
              <div class="sync-summary-card additions">
                <div class="summary-icon">+</div><div><strong>12 books to add</strong><p>EPUB supported · 18.4 MB</p></div><button>Review</button>
              </div>
              <div class="sync-summary-card conversions">
                <div class="summary-icon">↻</div><div><strong>3 books to convert</strong><p>Local fallback conversion · 7.1 MB</p></div><button>Review</button>
              </div>
              <div class="sync-summary-card removals">
                <div class="summary-icon">−</div><div><strong>5 books to remove</strong><p>Explicit confirmation required</p></div><button>Review</button>
              </div>
            </div>
            <div class="transfer-list room-panel" style="margin-top:18px">
              <div class="section-title"><h3>Selected books</h3><span>18 selected · 846 unchanged</span></div>
              ${kindleRows()}
            </div>
            <div class="sync-footer">
              <div><strong>Sync plan is ready to review</strong><div class="row-note">No files will be changed until you confirm the complete additions and removals list.</div></div>
              <div><button class="secondary">Review exact changes</button> <button class="primary" disabled>Reconnect Kindle to sync</button></div>
            </div>
          </div>
        </div>
      </section>`
  }
};

function topbar(active) {
  const nav = ["Dashboard", "Library", "Quarantine", "Kindle"];
  return `<div class="app-topbar">
    <div class="app-logo"><svg viewBox="0 0 24 24"><path d="M4 5h4v14H4zM10 5h4v14h-4zM16 7l3-1 2 13-3 .5z"/></svg><h1>ExLibre</h1></div>
    <div class="nav-pills">${nav.map(x => `<button class="nav-pill ${x === active ? "active" : ""}">${x}</button>`).join("")}</div>
    <div class="top-actions"><input class="search" placeholder="Search title, author, subject…"><button class="secondary">Import folder</button><button class="primary">Add books</button></div>
  </div>`;
}

function sideItem(label, count, active = false) {
  return `<div class="side-item ${active ? "active" : ""}"><span>${label}</span>${count ? `<span class="badge">${count}</span>` : ""}</div>`;
}

function summary(label, value, sub, tint) {
  return `<div class="summary-card" style="--tint:${tint || "var(--green-soft)"}"><div class="label">${label}</div><div class="value">${value}</div><div class="sub">${sub}</div></div>`;
}

function cover(index, className = "", text) {
  const item = covers[index];
  return `<div class="book-cover ${className}" style="--cover-a:${item.a};--cover-b:${item.b}">${text || item.title}</div>`;
}

function miniCover(index) {
  const item = covers[index];
  return `<div class="mini-cover" style="--cover-a:${item.a};--cover-b:${item.b}">${item.title.split(" ").slice(0, 3).join(" ")}</div>`;
}

function inboxTable() {
  return `<div class="inbox-board">
    <div class="inbox-toolbar"><button class="filter-chip active">All files 1,688</button><button class="filter-chip">Needs metadata</button><button class="filter-chip">Duplicates</button><button class="filter-chip">Failed</button><button class="filter-chip">Ready</button><button class="secondary">Group: issue</button></div>
    ${rows.map(row => `<div class="inbox-row">
      <div class="checkbox"></div>${miniCover(row.cover)}
      <div><div class="book-title">${row.title}</div><div class="book-author">${row.author} · ${row.cover % 2 ? "MOBI" : "EPUB"}</div></div>
      <span class="status ${row.kind}">${row.state}</span>
      <div class="issues">${row.issues}${row.progress ? `<div class="progress-track"><div class="progress-fill" style="width:${row.progress}%"></div></div>` : ""}</div>
      <button class="row-action">${row.action}</button>
    </div>`).join("")}
  </div>`;
}

function bookStrip(count) {
  return `<div class="book-strip" style="grid-template-columns:repeat(${count},minmax(0,1fr))">${covers.slice(0, count).map((item, index) => `
    <div class="cover-card">${cover(index)}<h4>${item.title}</h4><p>${item.author}</p></div>`).join("")}</div>`;
}

function attention(count, text) {
  return `<div class="attention-item"><div class="attention-icon">${count}</div><div><div class="book-title">${text}</div><div class="row-note">Open review queue →</div></div></div>`;
}

function seriesRow() {
  return `<div style="display:grid;grid-template-columns:1.4fr repeat(4,1fr);gap:10px;align-items:center">
    <div><div class="book-title">The Meridian Cycle</div><div class="row-note">4 of 5 volumes identified</div></div>
    ${[2,5,0,3].map((x, i) => `<div style="display:flex;align-items:center;gap:9px"><div class="mini-cover" style="--cover-a:${covers[x].a};--cover-b:${covers[x].b}">${i + 1}</div><div><div class="book-title">Vol. ${i + 1}</div><div class="row-note">${i === 3 ? "Missing next" : "In library"}</div></div></div>`).join("")}
  </div>`;
}

function pipelineRows() {
  return rows.concat(rows.slice(0, 2)).map((row, index) => `<div class="pipeline-row ${index === 0 ? "selected" : ""}">
    <div class="file-stack">${miniCover(row.cover)}<div><div class="book-title">${row.title}</div><div class="book-author">${row.author}</div></div></div>
    <span class="status ${row.kind}">${row.state}</span>
    <div class="completeness">${[0,1,2,3,4].map(n => `<i class="${n < (index === 2 ? 5 : index === 0 ? 3 : 4) ? "on" : ""}"></i>`).join("")}</div>
    <span>${row.progress ? `${row.progress}%` : "—"}</span>
    <button class="row-action">${row.action}</button>
  </div>`).join("");
}

function queueItems() {
  return rows.concat(rows.slice(0, 2)).map((row, index) => `<div class="queue-item ${index === 0 ? "active" : ""}">
    ${miniCover(row.cover)}<div><div class="book-title">${row.title}</div><div class="row-note">${row.author}</div><span class="status ${row.kind}" style="margin-top:6px">${row.state}</span></div>
  </div>`).join("");
}

function kindleRows() {
  const actions = [
    ["Add", "EPUB ready", "ready"],
    ["Convert", "AZW3 fallback required", "review"],
    ["Add", "EPUB ready", "ready"],
    ["Remove", "No longer selected for Kindle", "error"],
    ["Unchanged", "Already synced", "ready"],
  ];
  return rows.map((row, index) => `<div class="kindle-row">
    ${miniCover(row.cover)}
    <div><div class="book-title">${row.title}</div><div class="row-note">${row.author}</div></div>
    <span class="status ${actions[index][2]}">${actions[index][0]}</span>
    <div class="issues">${actions[index][1]}</div>
    <button class="row-action">Send to Kindle ✓</button>
  </div>`).join("");
}

function renderConcept(name) {
  const concept = concepts[name];
  document.querySelector("#concept-root").innerHTML = concept.render();
  document.querySelector("#concept-notes").innerHTML = concept.notes.map(([title, text]) =>
    `<article class="note-card"><h3>${title}</h3><p>${text}</p></article>`).join("");
  document.querySelectorAll(".concept-tab").forEach(tab => tab.classList.toggle("active", tab.dataset.concept === name));
  history.replaceState(null, "", `#${name}`);
}

document.querySelectorAll(".concept-tab").forEach(tab => {
  tab.addEventListener("click", () => renderConcept(tab.dataset.concept));
});

const initial = location.hash.slice(1);
renderConcept(concepts[initial] ? initial : "inbox");
