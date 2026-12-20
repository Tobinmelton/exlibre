# ExLibre

ExLibre is a GPL-3.0 ebook library curator. The Linux AppImage is the primary
packaging target, with a Rust application core and isolated Python workers for
specialized format processing.

## Workspace

- `crates/exlibre-core`: persistent domain, SQLite schema, jobs, and audit state.
- `src-tauri`: Tauri host and command boundary.
- `frontend`: accepted UI mockup source.
- `scripts` and `python-workers`: reserved for specialized processing workers.

## Development

```bash
cargo test --workspace
```

The UI is not connected to backend functionality until the foundation build is
verified.
