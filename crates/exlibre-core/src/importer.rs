use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use uuid::Uuid;

use crate::{Database, Error, NewAuditEvent, NewJob, Result};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportOptions {
    pub source: PathBuf,
    pub recursive: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct ImportResult {
    pub job_id: String,
    pub scanned: usize,
    pub moved: usize,
    pub failed: usize,
    pub skipped: usize,
}

pub fn import_folder(
    database: &Database,
    options: ImportOptions,
    quarantine_dir: &Path,
) -> Result<ImportResult> {
    if !options.source.is_dir() {
        return Err(Error::InvalidState(format!(
            "import source is not a directory: {}",
            options.source.display()
        )));
    }
    fs::create_dir_all(quarantine_dir)?;

    let job = database.enqueue_job(NewJob {
        kind: "import".into(),
        label: format!("Import from {}", options.source.display()),
        payload: serde_json::json!({
            "source": options.source,
            "recursive": options.recursive
        }),
    })?;
    database.record_audit(NewAuditEvent {
        entity_type: "job".into(),
        entity_id: Some(job.id.clone()),
        action: "import_started".into(),
        summary: "Started ebook import".into(),
        details: serde_json::json!({"source": options.source}),
    })?;
    database.start_job(&job.id, "Scanning source folder")?;

    let candidates = discover_files(&options.source, options.recursive)?;
    let mut result = ImportResult {
        job_id: job.id.clone(),
        scanned: candidates.len(),
        ..ImportResult::default()
    };
    database.create_job_items(&job.id, candidates.len())?;

    for (index, source) in candidates.into_iter().enumerate() {
        database.update_job_progress(
            &job.id,
            index as f64 / result.scanned.max(1) as f64,
            format!("Moving {}", display_name(&source)),
        )?;
        match move_to_quarantine(&source, quarantine_dir) {
            Ok((destination, metadata)) => {
                database.insert_quarantine_book(
                    &job.id,
                    &source,
                    &destination,
                    metadata.file_size,
                    &metadata.format,
                    &metadata.title,
                )?;
                result.moved += 1;
            }
            Err(error) => {
                database.insert_job_error(&job.id, &source, &error.to_string())?;
                result.failed += 1;
            }
        }
        database.update_job_progress(
            &job.id,
            (index + 1) as f64 / result.scanned.max(1) as f64,
            format!("Processed {}/{}", index + 1, result.scanned),
        )?;
    }

    if result.failed > 0 {
        database.complete_job_with_errors(
            &job.id,
            format!(
                "Moved {}; {} file(s) need attention",
                result.moved, result.failed
            ),
        )?;
    } else {
        database.complete_job(&job.id, format!("Moved {} file(s)", result.moved))?;
    }
    database.record_audit(NewAuditEvent {
        entity_type: "job".into(),
        entity_id: Some(job.id.clone()),
        action: "import_finished".into(),
        summary: "Finished ebook import".into(),
        details: serde_json::to_value(&result)?,
    })?;
    Ok(result)
}

fn discover_files(root: &Path, recursive: bool) -> Result<Vec<PathBuf>> {
    let mut files = Vec::new();
    scan_directory(root, recursive, &mut files)?;
    files.sort();
    Ok(files)
}

fn scan_directory(directory: &Path, recursive: bool, files: &mut Vec<PathBuf>) -> Result<()> {
    for entry in fs::read_dir(directory)? {
        let entry = entry?;
        let path = entry.path();
        if path.is_dir() {
            if recursive {
                scan_directory(&path, true, files)?;
            }
            continue;
        }
        if supported_extension(&path) {
            files.push(path);
        }
    }
    Ok(())
}

fn supported_extension(path: &Path) -> bool {
    matches!(
        path.extension()
            .and_then(|extension| extension.to_str())
            .map(str::to_ascii_lowercase)
            .as_deref(),
        Some("epub" | "mobi" | "pdf")
    )
}

struct ImportedMetadata {
    file_size: i64,
    format: String,
    title: String,
}

fn move_to_quarantine(source: &Path, quarantine_dir: &Path) -> Result<(PathBuf, ImportedMetadata)> {
    let original_name = source
        .file_name()
        .ok_or_else(|| Error::InvalidState("source has no filename".into()))?;
    let mut destination = quarantine_dir.join(original_name);
    if destination.exists() {
        let extension = destination
            .extension()
            .and_then(|value| value.to_str())
            .unwrap_or_default();
        let stem = destination
            .file_stem()
            .and_then(|value| value.to_str())
            .unwrap_or("book");
        destination = quarantine_dir.join(format!(
            "{stem} ({}){separator}{extension}",
            &Uuid::new_v4().to_string()[..8],
            separator = if extension.is_empty() { "" } else { "." }
        ));
    }
    let file_size = fs::metadata(source)?.len() as i64;
    move_file(source, &destination)?;
    Ok((
        destination,
        ImportedMetadata {
            file_size,
            format: source
                .extension()
                .and_then(|value| value.to_str())
                .unwrap_or_default()
                .to_ascii_lowercase(),
            title: source
                .file_stem()
                .and_then(|value| value.to_str())
                .unwrap_or("Unknown")
                .to_string(),
        },
    ))
}

fn move_file(source: &Path, destination: &Path) -> Result<()> {
    match fs::rename(source, destination) {
        Ok(()) => Ok(()),
        Err(error) if error.raw_os_error() == Some(18) => {
            fs::copy(source, destination)?;
            fs::remove_file(source)?;
            Ok(())
        }
        Err(error) => Err(error.into()),
    }
}

fn display_name(path: &Path) -> &str {
    path.file_name()
        .and_then(|value| value.to_str())
        .unwrap_or("ebook")
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn imports_supported_files_recursively_and_preserves_collisions() {
        let root = tempdir().unwrap();
        let source = root.path().join("source");
        let nested = source.join("nested");
        let quarantine = root.path().join("library/quarantine");
        fs::create_dir_all(&nested).unwrap();
        fs::write(source.join("one.epub"), b"epub").unwrap();
        fs::write(nested.join("one.epub"), b"other epub").unwrap();
        fs::write(source.join("ignore.txt"), b"ignore").unwrap();
        let database = Database::open(&root.path().join("exlibre.db")).unwrap();

        let result = import_folder(
            &database,
            ImportOptions {
                source,
                recursive: true,
            },
            &quarantine,
        )
        .unwrap();

        assert_eq!(result.scanned, 2);
        assert_eq!(result.moved, 2);
        assert_eq!(result.failed, 0);
        assert_eq!(database.dashboard_summary().unwrap().quarantine_books, 2);
        assert_eq!(database.list_jobs(5).unwrap().len(), 1);
        assert_eq!(fs::read_dir(quarantine).unwrap().count(), 2);
    }

    #[test]
    fn non_recursive_import_ignores_nested_files() {
        let root = tempdir().unwrap();
        let source = root.path().join("source");
        let nested = source.join("nested");
        let quarantine = root.path().join("quarantine");
        fs::create_dir_all(&nested).unwrap();
        fs::write(source.join("one.mobi"), b"mobi").unwrap();
        fs::write(nested.join("two.pdf"), b"pdf").unwrap();
        let database = Database::open(&root.path().join("exlibre.db")).unwrap();

        let result = import_folder(
            &database,
            ImportOptions {
                source,
                recursive: false,
            },
            &quarantine,
        )
        .unwrap();

        assert_eq!(result.scanned, 1);
        assert_eq!(result.moved, 1);
        assert!(nested.join("two.pdf").exists());
    }
}
