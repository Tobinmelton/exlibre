import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";

const covers = [
  { title: "The Glass Orchard", author: "Mara Venn", a: "#456c58", b: "#183c31", subjects: ["Literary fiction", "Family"], series: "—", size: "1.8 MB", kindle: true },
  { title: "Atlas of Small Things", author: "Noah Reed", a: "#b26f48", b: "#6f3b32", subjects: ["Essays", "Nature"], series: "Worlds Within · 2", size: "2.4 MB", kindle: true },
  { title: "A Quiet Orbit", author: "Iris Bell", a: "#506a84", b: "#273d55", subjects: ["Science fiction"], series: "Orbital Stories · 1", size: "1.3 MB", kindle: false },
  { title: "Winter Archive", author: "Jonas Vale", a: "#8b8173", b: "#4b4843", subjects: ["Historical fiction"], series: "—", size: "3.1 MB", kindle: true },
  { title: "Field Notes on Rain", author: "Amelia North", a: "#4e7b79", b: "#214d4d", subjects: ["Nature", "Travel"], series: "—", size: "1.1 MB", kindle: false },
  { title: "The Seventh Lantern", author: "Leo Mercer", a: "#a07a41", b: "#5d4128", subjects: ["Fantasy", "Adventure"], series: "Lantern Cycle · 3", size: "2.8 MB", kindle: true },
  { title: "Northbound", author: "Rowan Pike", a: "#5c6682", b: "#303950", subjects: ["Travel"], series: "—", size: "2.0 MB", kindle: false },
  { title: "A House of Echoes", author: "Clara Wynn", a: "#90655b", b: "#54352f", subjects: ["Mystery"], series: "Wren House · 1", size: "1.7 MB", kindle: true },
  { title: "The Long Meridian", author: "Eli Thorne", a: "#526f52", b: "#29452f", subjects: ["Fantasy"], series: "Meridian Cycle · 2", size: "2.5 MB", kindle: false },
  { title: "Collected Light", author: "Nora Finch", a: "#89794d", b: "#514323", subjects: ["Poetry"], series: "—", size: "900 KB", kindle: false },
  { title: "The Paper Sea", author: "Mina Vale", a: "#527c8a", b: "#294754", subjects: ["Literary fiction"], series: "—", size: "1.9 MB", kindle: true },
  { title: "Common Ground", author: "Seth Rowan", a: "#7b685b", b: "#473b34", subjects: ["History"], series: "—", size: "3.4 MB", kindle: false },
];

const quarantine = [
  { index: 0, state: "review", stateText: "Needs review", issue: "Description missing · 82% provider match", action: "Review" },
  { index: 1, state: "processing", stateText: "Checking", issue: "Open Library lookup · 64%", progress: 64, action: "View" },
  { index: 2, state: "ready", stateText: "Ready", issue: "All required metadata complete", action: "Approve" },
  { index: 3, state: "review", stateText: "Duplicate", issue: "Same normalized title and author", action: "Compare" },
  { index: 4, state: "failed", stateText: "Conversion failed", issue: "MOBI source safely retained", action: "Inspect" },
  { index: 8, state: "review", stateText: "Needs review", issue: "Series position missing", action: "Review" },
];

let state = { view: "dashboard", filter: "all", libraryMode: "grid", selected: new Set(), dark: false, reviewIndex: 0, backend: null, realQuarantine: [] };
let pendingImportFolder = null;

function appSidebar() {
  const groups = [
    ["Overview", [
      ["dashboard", "⌂", "Dashboard"],
      ["library", "▥", "All books", "13,356"],
    ]],
    ["Curation", [
      ["quarantine", "▤", "Quarantine inbox", "1,688"],
      ["duplicates", "◫", "Duplicates", "42"],
      ["conversion", "↻", "Conversion queue", "8"],
      ["repair", "⌕", "Integrity repair", "3"],
    ]],
    ["Library", [
      ["authors", "A", "Authors", "4,201"],
      ["subjects", "◇", "Subjects", "328"],
      ["series", "≡", "Series", "612"],
      ["kindle", "▯", "Kindle", "Connected"],
    ]],
  ];
  document.querySelector("#sidebar-content").innerHTML = groups.map(([label, items]) => `
    <div class="sidebar-group">
      <div class="sidebar-label">${label}</div>
      ${items.map(([view, icon, text, count]) => `<button class="sidebar-item ${state.view === view ? "active" : ""}" data-view="${view}"><span class="icon">${icon}</span><span>${text}</span>${count ? `<span class="count">${count}</span>` : ""}</button>`).join("")}
    </div>`).join("");
}

function header(title, subtitle, eyebrow = "ExLibre", actions = "") {
  return `<div class="page-heading">
    <div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${subtitle}</p></div>
    <div class="heading-actions">${actions}</div>
  </div>`;
}

function persistedQuarantinePanel(items, standalone) {
  return `<div class="panel">
    <div class="toolbar">
      <button class="chip active">All files ${items.length}</button>
      <button class="chip">Needs metadata</button><button class="chip">Duplicates</button><button class="chip">Failed</button>
      <div class="toolbar-spacer"></div><select class="toolbar-select"><option>Group by issue</option><option>Group by author</option><option>Group by title</option></select>
      ${standalone ? `<button class="secondary-button" data-open="batch">Batch actions</button>` : ""}
    </div>
    ${items.map((book, index) => `<div class="data-row quarantine-row">
      <input class="check" type="checkbox" data-select="${index}">
      <div class="mini-cover" style="--cover-a:#53695d;--cover-b:#294337">${escapeHtml(book.format.toUpperCase())}</div>
      <div class="book-meta"><strong>${escapeHtml(book.title)}</strong><small>${escapeHtml(book.format.toUpperCase())} · ${formatBytes(book.fileSize)}</small></div>
      <span class="status review">Needs review</span>
      <div class="issue-text">Waiting for metadata inspection</div>
      <div class="row-actions"><button class="tiny-button" data-action="inspect-imported">View</button></div>
    </div>`).join("")}
  </div>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  })[character]);
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function cover(book, withKindle = true) {
  return `<div class="book-cover" style="--cover-a:${book.a};--cover-b:${book.b}">${book.title}${withKindle && book.kindle ? `<span class="kindle-dot" title="Selected for Kindle">K</span>` : ""}</div>`;
}

function miniCover(book) {
  return `<div class="mini-cover" style="--cover-a:${book.a};--cover-b:${book.b}">${book.title.split(" ").slice(0, 3).join(" ")}</div>`;
}

function renderDashboard() {
  return `<div class="view">
    ${header("Good morning, Tobin", "Your library is healthy. A focused review queue is ready when you are.", "Thursday, 19 December",
      `<button class="secondary-button" data-action="activity">Activity log</button><button class="primary-button" data-open="add">＋ Add books</button>`)}
    <div class="stats-grid">
      ${stat("Quarantine", (state.backend?.summary?.quarantineBooks ?? 1688).toLocaleString(), "6 currently processing")}
      ${stat("Needs attention", "6", "2 duplicates · 3 missing fields", "var(--amber-soft)")}
      ${stat("Active jobs", "2", "Metadata and background indexing", "var(--blue-soft)")}
      ${stat("Kindle", "Ready", "Last checked 4 minutes ago")}
    </div>
    <section class="section">
      <div class="section-heading"><h2>Recently added</h2><button class="text-link" data-view="library">View library →</button></div>
      <div class="book-row">${covers.slice(0, 8).map((book, index) => bookCard(book, index)).join("")}</div>
    </section>
    <section class="section">
      <div class="section-heading"><h2>Quarantine inbox</h2><span>Current batch · 12,706 files discovered</span></div>
      ${quarantinePanel(quarantine.slice(0, 5), false)}
    </section>
  </div>`;
}

function stat(label, value, note, color = "var(--green-soft)") {
  return `<article class="stat-card" style="--stat-color:${color}"><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-note">${note}</div></article>`;
}

function bookCard(book, index) {
  return `<button class="book-card" data-book="${index}">${cover(book)}<h3>${book.title}</h3><p>${book.author}</p></button>`;
}

function renderLibrary() {
  const query = document.querySelector("#global-search")?.value.trim().toLowerCase() || "";
  const filtered = covers.filter(book => `${book.title} ${book.author} ${book.subjects.join(" ")} ${book.series}`.toLowerCase().includes(query));
  return `<div class="view">
    ${header("Your library", `${covers.length.toLocaleString()} visible sample books · 13,356 total in the project`, "Approved books",
      `<button class="secondary-button" data-open="batch">Batch edit</button><button class="primary-button" data-open="add">＋ Add books</button>`)}
    <div class="library-controls">
      <div class="toolbar" style="border:0;background:none;padding:0">
        <button class="chip ${state.filter === "all" ? "active" : ""}" data-filter="all">All books</button>
        <button class="chip ${state.filter === "kindle" ? "active" : ""}" data-filter="kindle">Send to Kindle</button>
        <button class="chip ${state.filter === "series" ? "active" : ""}" data-filter="series">In a series</button>
      </div>
      <div class="view-toggle"><button class="${state.libraryMode === "grid" ? "active" : ""}" data-layout="grid">▦</button><button class="${state.libraryMode === "list" ? "active" : ""}" data-layout="list">☰</button></div>
    </div>
    ${state.libraryMode === "grid" ? `<div class="library-grid">${filtered.map(book => bookCard(book, covers.indexOf(book))).join("")}</div>` : libraryTable(filtered)}
  </div>`;
}

function libraryTable(books) {
  return `<div class="panel">
    <div class="table-head library-row"><span>□</span><span>Cover</span><span>Title and author</span><span>Series</span><span>Subjects</span><span>Size</span><span>Kindle</span></div>
    ${books.map((book, index) => `<div class="data-row library-row">
      <input class="check" type="checkbox"><div>${miniCover(book)}</div>
      <div class="book-meta"><strong>${book.title}</strong><small>${book.author}</small></div>
      <div class="issue-text">${book.series}</div><div class="issue-text">${book.subjects.join(", ")}</div><div class="issue-text">${book.size}</div>
      <button class="tiny-button" data-toggle-kindle="${covers.indexOf(book)}">${book.kindle ? "Selected ✓" : "Send"}</button>
    </div>`).join("")}
  </div>`;
}

function quarantinePanel(items = quarantine, standalone = true) {
  if (state.realQuarantine.length) {
    return persistedQuarantinePanel(state.realQuarantine, standalone);
  }
  return `<div class="panel">
    <div class="toolbar">
      <button class="chip active">All files 1,688</button><button class="chip">Needs metadata</button><button class="chip">Duplicates</button><button class="chip">Failed</button><button class="chip">Ready</button>
      <div class="toolbar-spacer"></div><select class="toolbar-select"><option>Group by issue</option><option>Group by author</option><option>Group by title</option><option>Group by metadata state</option></select>
      ${standalone ? `<button class="secondary-button" data-open="batch">Batch actions</button>` : ""}
    </div>
    ${items.map((item, index) => {
      const book = covers[item.index];
      return `<div class="data-row quarantine-row">
        <input class="check" type="checkbox" data-select="${index}">
        ${miniCover(book)}
        <div class="book-meta"><strong>${book.title}</strong><small>${book.author} · ${index % 2 ? "MOBI" : "EPUB"}</small></div>
        <span class="status ${item.state}">${item.stateText}</span>
        <div class="issue-text">${item.issue}${item.progress ? `<div class="progress"><i style="width:${item.progress}%"></i></div>` : ""}</div>
        <div class="row-actions"><button class="tiny-button" data-review="${index}">${item.action}</button></div>
      </div>`;
    }).join("")}
  </div>`;
}

function renderQuarantine() {
  return `<div class="view">
    ${header("Quarantine inbox", "Inspect, enrich, convert, and approve books before they enter your library.", "Curation",
      `<button class="secondary-button" data-action="retry">Retry selected</button><button class="primary-button" data-open="add">＋ Import books</button>`)}
    <div class="stats-grid">
      ${stat("Incoming", (state.backend?.summary?.quarantineBooks ?? 1612).toLocaleString(), "Waiting for inspection")}
      ${stat("Needs review", "42", "Metadata or duplicate", "var(--amber-soft)")}
      ${stat("Ready", "18", "Passed required fields")}
      ${stat("Failed", "16", "Conversion or integrity", "var(--red-soft)")}
    </div>
    ${quarantinePanel()}
    <div class="sync-footer"><div><strong>${state.selected.size} selected</strong><p>Bulk approval shows a full summary before confirmation.</p></div><button class="primary-button" data-action="approve-selected" ${state.selected.size ? "" : "disabled"}>Approve selected</button></div>
  </div>`;
}

function renderReview(index = state.reviewIndex) {
  const item = quarantine[index] || quarantine[0];
  const book = covers[item.index];
  return `<div class="view" style="padding:0">
    <div class="review-layout">
      <aside class="review-queue">
        <div class="section-heading"><h2 style="font-size:18px">Review queue</h2><span>${quarantine.length}</span></div>
        <input class="queue-search" placeholder="Filter queue…">
        ${quarantine.map((q, i) => {
          const b = covers[q.index];
          return `<div class="queue-item ${i === index ? "active" : ""}" data-review="${i}">${miniCover(b)}<div><div class="book-meta"><strong>${b.title}</strong><small>${b.author}</small></div><span class="status ${q.state}" style="margin-top:7px">${q.stateText}</span></div></div>`;
        }).join("")}
      </aside>
      <div class="review-content">
        <button class="text-link" data-view="quarantine">← Back to quarantine</button>
        <article class="review-card" style="margin-top:14px">
          <div class="review-card-head">
            ${cover(book, false)}
            <div><span class="status ${item.state}">${item.stateText}</span><h2>${book.title}</h2><p>${book.author} · ${book.size} · ${index % 2 ? "MOBI" : "EPUB"}</p>
              <div class="review-checks"><span class="review-check">✓ Title</span><span class="review-check">✓ Author</span><span class="review-check">✓ Subjects</span><span class="review-check">${index === 0 ? "⚠ Description missing" : "✓ Description"}</span></div>
            </div>
          </div>
          <div class="compare-grid">
            <h4>Field</h4><h4>Current metadata</h4><h4>Provider suggestion</h4>
            <div class="compare-label">Title</div><div class="compare-value">The Glass Orchard</div><div class="compare-value suggested">${book.title}</div>
            <div class="compare-label">Author</div><div class="compare-value">${book.author}</div><div class="compare-value suggested">${book.author}</div>
            <div class="compare-label">Subjects</div><div class="compare-value">${book.subjects.join(" · ")}</div><div class="compare-value suggested">${book.subjects.join(" · ")} · Family relationships</div>
            <div class="compare-label">Description</div><div class="compare-value" style="color:var(--amber)">Missing</div><div class="compare-value suggested">A multigenerational story of an orchard, memory, and the choices that shape a home.</div>
          </div>
          <div class="review-footer"><button class="secondary-button" data-action="skip">Skip for now</button><div><button class="secondary-button" data-action="keep">Keep current</button> <button class="primary-button" data-action="accept-suggestion">Accept suggestion & approve</button></div></div>
        </article>
      </div>
    </div>
  </div>`;
}

function renderKindle() {
  return `<div class="view">
    ${header("Prepare your Kindle", "Reconnect to sync. Last-known device contents remain available below.", "Device workspace",
      `<button class="secondary-button" data-action="rescan">Rescan for Kindle</button>`)}
    <div class="device-card"><div class="device-icon">E</div><div class="device-details"><strong>Kindle Paperwhite · Generic USB profile</strong><span>Disconnected · 3.2 GB free · 864 books last seen · last connected 2h ago</span></div><span class="status convert">Reconnect to sync</span></div>
    <div class="transfer-steps">
      <div class="transfer-step active"><b>1</b><strong>Select</strong><span>18 marked books</span></div><i></i>
      <div class="transfer-step"><b>2</b><strong>Prepare</strong><span>Format check</span></div><i></i>
      <div class="transfer-step"><b>3</b><strong>Review</strong><span>Confirm mirror</span></div><i></i>
      <div class="transfer-step"><b>4</b><strong>Sync</strong><span>Device required</span></div>
    </div>
    <section class="section">
      <div class="section-heading"><h2>Transfer queue</h2><span>Dedicated “Send to Kindle” selection</span></div>
      <div class="sync-cards">
        <div class="sync-card add"><span class="sync-icon">+</span><div><strong>12 books to add</strong><p>EPUB supported · 18.4 MB</p></div><button class="tiny-button" data-action="review-additions">Review</button></div>
        <div class="sync-card convert"><span class="sync-icon">↻</span><div><strong>3 books to convert</strong><p>Local fallback · 7.1 MB</p></div><button class="tiny-button" data-action="review-conversions">Review</button></div>
        <div class="sync-card remove"><span class="sync-icon">−</span><div><strong>5 books to remove</strong><p>Explicit confirmation required</p></div><button class="tiny-button" data-action="review-removals">Review</button></div>
      </div>
    </section>
    <section class="section panel" style="overflow:hidden">
      <div class="toolbar"><strong style="font-size:11px">Selected books</strong><div class="toolbar-spacer"></div><span style="font-size:9px;color:var(--ink-soft)">18 selected · 846 unchanged</span></div>
      ${covers.slice(0, 5).map((book, index) => {
        const action = ["Add", "Convert", "Add", "Remove", "Unchanged"][index];
        const status = ["ready", "convert", "ready", "failed", "ready"][index];
        return `<div class="data-row kindle-row">${miniCover(book)}<div class="book-meta"><strong>${book.title}</strong><small>${book.author}</small></div><span class="status ${status}">${action}</span><div class="issue-text">${index === 1 ? "AZW3 fallback required" : index === 3 ? "No longer selected for Kindle" : action === "Unchanged" ? "Already synced" : "EPUB ready"}</div><button class="tiny-button" data-toggle-kindle="${index}">Send to Kindle ✓</button></div>`;
      }).join("")}
    </section>
    <section class="section">
      <div class="section-heading"><h2>Books currently on Kindle</h2><span>Last-known device contents · 864 books</span></div>
      <div class="panel">
        <div class="toolbar">
          <input class="field kindle-search" placeholder="Search books on Kindle…" aria-label="Search books on Kindle">
          <button class="chip active">All 864</button>
          <button class="chip">On ExLibre</button>
          <button class="chip">Not in ExLibre</button>
          <button class="chip">Selected for removal</button>
          <div class="toolbar-spacer"></div>
          <button class="secondary-button" data-action="select-all-remove">Select removable</button>
        </div>
        <div class="table-head current-kindle-head"><span>□</span><span>Book</span><span>Library status</span><span>Size</span><span>Last synced</span><span>Action</span></div>
        ${kindleDeviceRows()}
      </div>
    </section>
    <div class="sync-footer"><div><strong>Sync plan is ready to review</strong><p>No device files change until the full additions and removals list is confirmed.</p></div><div><button class="secondary-button" data-action="review-sync">Review exact changes</button> <button class="primary-button" disabled>Reconnect Kindle to sync</button></div></div>
  </div>`;
}

function kindleDeviceRows() {
  const deviceBooks = [
    { index: 6, status: "In ExLibre · Unselected", date: "Today", removable: true },
    { index: 0, status: "In ExLibre · Still selected", date: "Yesterday", removable: false },
    { index: 7, status: "In ExLibre · Unselected", date: "Dec 17", removable: true },
    { index: 10, status: "Kindle only", date: "Dec 12", removable: true },
    { index: 3, status: "In ExLibre · Unselected", date: "Dec 08", removable: true },
    { index: 1, status: "In ExLibre · Still selected", date: "Dec 08", removable: false },
  ];
  return deviceBooks.map((item, index) => {
    const book = covers[item.index];
    return `<div class="data-row current-kindle-row">
      <input class="check kindle-remove-check" type="checkbox" ${item.removable ? "" : "disabled"} data-device-book="${index}">
      ${miniCover(book)}
      <div class="book-meta"><strong>${book.title}</strong><small>${book.author}</small></div>
      <span class="status ${item.status.includes("Kindle only") ? "review" : item.removable ? "failed" : "ready"}">${item.status}</span>
      <div class="issue-text">${book.size}</div>
      <div class="issue-text">${item.date}</div>
      <button class="tiny-button ${item.removable ? "remove-button" : ""}" data-action="${item.removable ? "mark-device-remove" : "already-selected"}" data-device-book="${index}" ${item.removable ? "" : "disabled"}>${item.removable ? "Mark for removal" : "Still selected"}</button>
    </div>`;
  }).join("");
}

function renderSettings() {
  return `<div class="view">
    ${header("Settings", "Configure ExLibre without losing the simple everyday workflow.", "Preferences")}
    <div class="settings-layout">
      <nav class="settings-nav"><button class="active">Library</button><button>Metadata providers</button><button>Quarantine rules</button><button>Conversions</button><button>Kindle</button><button>Appearance</button><button>Storage & backups</button><button>About & licenses</button></nav>
      <section class="settings-panel">
        <div class="section-heading"><h2>Library</h2><span>One ExLibre-managed library</span></div>
        ${setting("Library folder", "Approved EPUB files are stored here.", `<input class="field" value="/home/tobin/ExLibre/library">`)}
        ${setting("Quarantine folder", "Incomplete or unapproved imports remain here.", `<input class="field" value="/home/tobin/ExLibre/quarantine">`)}
        ${setting("Approval requirements", "Unknown values do not pass required fields.", `<input class="field" value="Title, Author, Subjects, Description">`)}
        ${setting("Duplicate retention", "Rejected copies stay recoverable until manually purged.", `<select><option>Keep until manually purged</option><option>30 days</option><option>90 days</option></select>`)}
        ${setting("Appearance", "ExLibre follows system appearance by default.", `<button class="secondary-button" data-action="toggle-theme">Use ${state.dark ? "light" : "dark"} preview</button>`)}
      </section>
    </div>
  </div>`;
}

function setting(title, description, control) {
  return `<div class="setting-row"><div><h3>${title}</h3><p>${description}</p></div><div>${control}</div></div>`;
}

function navigate(view) {
  if (["review"].includes(view)) {
    state.view = view;
  } else if (["authors", "subjects", "series"].includes(view)) {
    state.view = "library";
  } else if (["duplicates", "conversion", "repair"].includes(view)) {
    state.view = "quarantine";
  } else {
    state.view = view;
  }
  appSidebar();
  render();
  document.querySelector(".workspace").focus();
}

function render() {
  const root = document.querySelector("#workspace");
  const views = {
    dashboard: renderDashboard,
    library: renderLibrary,
    quarantine: renderQuarantine,
    review: renderReview,
    kindle: renderKindle,
    settings: renderSettings,
  };
  root.innerHTML = (views[state.view] || renderDashboard)();
  document.querySelectorAll(".nav-item").forEach(button => button.classList.toggle("active", button.dataset.view === state.view || (state.view === "review" && button.dataset.view === "quarantine")));
}

function toast(message) {
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  document.querySelector("#toast-region").append(node);
  setTimeout(() => node.remove(), 3000);
}

function openModal(type) {
  const modal = document.querySelector("#modal");
  const templates = {
    add: `<div class="modal-head"><div><h2>Add books to ExLibre</h2><p>Supported inputs move into quarantine for safe processing.</p></div><button class="close-button" data-close>×</button></div><div class="modal-body"><div class="drop-zone"><div><strong>Drop ebooks or a folder here</strong><span>EPUB, MOBI, and PDF are supported.</span><br><br><button class="secondary-button" data-action="choose-folder">Choose a folder</button><div id="selected-import-folder" style="margin-top:12px;font-size:10px"></div></div></div></div><div class="modal-footer"><label style="margin-right:auto;font-size:10px;color:var(--ink-soft)"><input id="include-subfolders" type="checkbox" checked> Include subfolders</label><button class="secondary-button" data-close>Cancel</button><button class="primary-button" data-action="mock-import">Start import</button></div>`,
    batch: `<div class="modal-head"><div><h2>Batch metadata edit</h2><p>Changes are previewed before they are written.</p></div><button class="close-button" data-close>×</button></div><div class="modal-body"><div class="setting-row"><div><h3>Rule</h3><p>Apply to selected books.</p></div><select class="field"><option>Normalize author names</option><option>Replace title punctuation</option><option>Apply series rule</option><option>Add subject tag</option></select></div><div class="setting-row"><div><h3>Preview</h3><p>No files have changed.</p></div><span class="status ready">24 records will be updated</span></div></div><div class="modal-footer"><button class="secondary-button" data-close>Cancel</button><button class="primary-button" data-action="mock-batch">Preview changes</button></div>`,
  };
  modal.innerHTML = templates[type] || templates.add;
  document.querySelector("#modal-backdrop").hidden = false;
}

function closeModal() {
  document.querySelector("#modal-backdrop").hidden = true;
}

document.addEventListener("click", event => {
  const nav = event.target.closest("[data-view]");
  if (nav) navigate(nav.dataset.view);
  const filter = event.target.closest("[data-filter]");
  if (filter) { state.filter = filter.dataset.filter; render(); }
  const layout = event.target.closest("[data-layout]");
  if (layout) { state.libraryMode = layout.dataset.layout; render(); }
  const opener = event.target.closest("[data-open]");
  if (opener) openModal(opener.dataset.open);
  const closer = event.target.closest("[data-close]");
  if (closer) closeModal();
  const review = event.target.closest("[data-review]");
  if (review) { state.reviewIndex = Number(review.dataset.review); state.view = "review"; appSidebar(); render(); }
  const book = event.target.closest("[data-book]");
  if (book) { const i = Number(book.dataset.book); toast(`${covers[i].title} selected for details.`); }
  const kindle = event.target.closest("[data-toggle-kindle]");
  if (kindle) { const book = covers[Number(kindle.dataset.toggleKindle)]; book.kindle = !book.kindle; toast(`${book.title} ${book.kindle ? "selected for" : "removed from"} Kindle.`); render(); }

  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action === "toggle-theme" || event.target.id === "theme-button") {
    state.dark = !state.dark; document.body.classList.toggle("dark", state.dark); toast(`${state.dark ? "Dark" : "Light"} preview enabled.`); render();
  }
  if (action === "activity") toast("Activity log would show all jobs, decisions, and audit events.");
  if (action === "rescan") toast("Scanning USB storage devices for a Kindle…");
  if (action === "select-all-remove") {
    document.querySelectorAll(".kindle-remove-check:not(:disabled)").forEach(box => { box.checked = true; });
    toast("Removable Kindle-only and unselected books selected. Final removal still requires confirmation.");
  }
  if (action === "mark-device-remove") {
    const checkbox = document.querySelector(`.kindle-remove-check[data-device-book="${event.target.dataset.deviceBook}"]`);
    if (checkbox) checkbox.checked = !checkbox.checked;
    toast("Book added to the pending Kindle removal review.");
  }
  if (action === "already-selected") toast("This book remains selected for Kindle.");
  if (action === "retry") toast("Selected failures queued for retry.");
  if (action === "approve-selected") openApproval();
  if (action === "review-sync" || action?.startsWith("review-")) toast("A full expandable change list would open here.");
  if (action === "mock-import") startImport();
  if (action === "confirm-approve") { closeModal(); state.selected.clear(); toast("Prototype approval complete. No files were moved."); render(); }
  if (action === "choose-folder") chooseImportFolder();
  if (action === "mock-batch") toast("Batch preview generated. No metadata was changed.");
  if (action === "accept-suggestion") { toast("Suggestion accepted; book ready for approval."); navigate("quarantine"); }
  if (action === "keep") toast("Current embedded metadata retained.");
  if (action === "skip") navigate("quarantine");
});

document.addEventListener("change", event => {
  if (event.target.matches("[data-select]")) {
    const index = Number(event.target.dataset.select);
    if (event.target.checked) state.selected.add(index); else state.selected.delete(index);
    render();
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeModal();
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    document.querySelector("#global-search").focus();
  }
});

document.querySelector("#modal-backdrop").addEventListener("click", event => {
  if (event.target.id === "modal-backdrop") closeModal();
});

document.querySelector("#global-search").addEventListener("input", () => {
  if (state.view !== "library") navigate("library"); else render();
});

function openApproval() {
  const modal = document.querySelector("#modal");
  modal.innerHTML = `<div class="modal-head"><div><h2>Approve ${state.selected.size} selected books?</h2><p>All differences are summarized before files leave quarantine.</p></div><button class="close-button" data-close>×</button></div><div class="modal-body"><div class="setting-row"><div><h3>Required metadata</h3><p>All selected books passed title, author, subject, and description checks.</p></div><span class="status ready">Passed</span></div><div class="setting-row"><div><h3>Duplicate confirmation</h3><p>0 unresolved duplicate groups in this selection.</p></div><span class="status ready">Clear</span></div><div class="setting-row"><div><h3>Destination</h3><p>Approved ExLibre library folder.</p></div><span class="status ready">Ready</span></div></div><div class="modal-footer"><button class="secondary-button" data-close>Cancel</button><button class="primary-button" data-action="confirm-approve">Approve and move</button></div>`;
  document.querySelector("#modal-backdrop").hidden = false;
}

async function connectBackend() {
  try {
    const [summary, paths, quarantineBooks] = await Promise.all([
      invoke("get_dashboard_summary"),
      invoke("get_data_paths"),
      invoke("list_books", { status: "quarantine", limit: 200 }),
    ]);
    state.backend = { summary, paths };
    state.realQuarantine = quarantineBooks;
    render();
    const profileNote = document.querySelector(".profile small");
    if (profileNote) profileNote.textContent = "Rust backend ready";
  } catch (error) {
    state.backend = { error: String(error) };
    const profileNote = document.querySelector(".profile small");
    if (profileNote) profileNote.textContent = "Mockup preview";
  }
}

async function chooseImportFolder() {
  try {
    const selected = await open({ directory: true, multiple: false, title: "Choose ebooks to import" });
    if (!selected) return;
    pendingImportFolder = selected;
    const label = document.querySelector("#selected-import-folder");
    if (label) label.textContent = `Selected: ${selected}`;
  } catch (error) {
    pendingImportFolder = null;
    toast(`Folder picker unavailable: ${String(error)}`);
  }
}

async function startImport() {
  if (!pendingImportFolder) {
    toast("Choose a folder before starting the import.");
    return;
  }
  const recursive = document.querySelector("#include-subfolders")?.checked ?? true;
  const button = document.querySelector('[data-action="mock-import"]');
  if (button) {
    button.disabled = true;
    button.textContent = "Importing…";
  }
  try {
    const result = await invoke("import_books", { source: pendingImportFolder, recursive });
    closeModal();
    pendingImportFolder = null;
    state.backend.summary = await invoke("get_dashboard_summary");
    state.realQuarantine = await invoke("list_books", { status: "quarantine", limit: 200 });
    render();
    toast(`Import complete: ${result.moved} moved, ${result.failed} failed, ${result.scanned} scanned.`);
  } catch (error) {
    toast(`Import failed: ${String(error)}`);
    if (button) {
      button.disabled = false;
      button.textContent = "Start import";
    }
  }
}

appSidebar();
render();
connectBackend();
