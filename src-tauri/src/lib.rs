use exlibre_core::{
    Book, BookStatus, DashboardSummary, Database, ImportOptions, ImportResult, Job, NewAuditEvent,
    NewJob, import_folder,
};
use std::{path::PathBuf, sync::Arc};
use tauri::{Manager, State};

struct AppState {
    database: Arc<Database>,
    data_dir: PathBuf,
}

fn command_result<T>(result: exlibre_core::Result<T>) -> Result<T, String> {
    result.map_err(|error| error.to_string())
}

#[tauri::command]
fn get_dashboard_summary(state: State<'_, AppState>) -> Result<DashboardSummary, String> {
    command_result(state.database.dashboard_summary())
}

#[tauri::command]
fn list_books(
    state: State<'_, AppState>,
    status: Option<String>,
    limit: Option<usize>,
) -> Result<Vec<Book>, String> {
    let status = status
        .as_deref()
        .filter(|value| !value.is_empty())
        .map(BookStatus::parse)
        .transpose()
        .map_err(|error| error.to_string())?;
    command_result(state.database.list_books(status, limit.unwrap_or(100)))
}

#[tauri::command]
fn list_jobs(state: State<'_, AppState>, limit: Option<usize>) -> Result<Vec<Job>, String> {
    command_result(state.database.list_jobs(limit.unwrap_or(100)))
}

#[tauri::command]
fn enqueue_job(state: State<'_, AppState>, job: NewJob) -> Result<Job, String> {
    let result = state.database.enqueue_job(job).and_then(|created| {
        state.database.record_audit(NewAuditEvent {
            entity_type: "job".into(),
            entity_id: Some(created.id.clone()),
            action: "queued".into(),
            summary: format!("Queued {}", created.label),
            details: serde_json::json!({"kind": created.kind}),
        })?;
        Ok(created)
    });
    command_result(result)
}

#[tauri::command]
fn get_data_paths(state: State<'_, AppState>) -> serde_json::Value {
    serde_json::json!({
        "dataDir": state.data_dir,
        "libraryDir": state.data_dir.join("library").join("approved"),
        "quarantineDir": state.data_dir.join("library").join("quarantine"),
        "trashDir": state.data_dir.join("library").join("trash"),
        "cacheDir": state.data_dir.join("cache"),
        "snapshotDir": state.data_dir.join("snapshots")
    })
}

#[tauri::command]
async fn import_books(
    state: State<'_, AppState>,
    source: String,
    recursive: bool,
) -> Result<ImportResult, String> {
    let database = state.database.clone();
    let quarantine = state.data_dir.join("library").join("quarantine");
    tauri::async_runtime::spawn_blocking(move || {
        import_folder(
            &database,
            ImportOptions {
                source: PathBuf::from(source),
                recursive,
            },
            &quarantine,
        )
    })
    .await
    .map_err(|error| error.to_string())?
    .map_err(|error| error.to_string())
}

fn create_data_layout(root: &std::path::Path) -> exlibre_core::Result<()> {
    for directory in [
        root.join("library").join("approved"),
        root.join("library").join("quarantine"),
        root.join("library").join("trash"),
        root.join("cache"),
        root.join("snapshots"),
        root.join("logs"),
    ] {
        std::fs::create_dir_all(directory)?;
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let documents_dir = app
                .path()
                .document_dir()
                .map_err(|error| error.to_string())?;
            let data_dir = documents_dir.join("ExLibre");
            create_data_layout(&data_dir).map_err(|error| error.to_string())?;
            let database =
                Database::open(&data_dir.join("exlibre.db")).map_err(|error| error.to_string())?;
            app.manage(AppState {
                database: Arc::new(database),
                data_dir,
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_dashboard_summary,
            list_books,
            list_jobs,
            enqueue_job,
            get_data_paths,
            import_books
        ])
        .run(tauri::generate_context!())
        .expect("error while running ExLibre");
}
