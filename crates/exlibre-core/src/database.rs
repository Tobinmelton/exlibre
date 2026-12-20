use chrono::{DateTime, SecondsFormat, Utc};
use rusqlite::{Connection, OptionalExtension, params};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{path::Path, sync::Mutex};

use crate::{
    Error, Result,
    models::{
        AuditEvent, Book, BookStatus, DashboardSummary, Job, JobState, NewAuditEvent, NewJob,
        new_id,
    },
};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MigrationReport {
    pub current_version: i64,
    pub applied: Vec<i64>,
}

pub struct Database {
    connection: Mutex<Connection>,
}

impl Database {
    pub fn open(path: &Path) -> Result<Self> {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let connection = Connection::open(path)?;
        connection.pragma_update(None, "journal_mode", "WAL")?;
        connection.pragma_update(None, "foreign_keys", "ON")?;
        connection.busy_timeout(std::time::Duration::from_secs(10))?;
        let database = Self {
            connection: Mutex::new(connection),
        };
        database.migrate()?;
        Ok(database)
    }

    pub fn migrate(&self) -> Result<MigrationReport> {
        let mut connection = self
            .connection
            .lock()
            .map_err(|_| Error::InvalidState("database lock poisoned".into()))?;
        connection.execute_batch(
            "CREATE TABLE IF NOT EXISTS schema_migrations (
                version INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                applied_at TEXT NOT NULL
            );",
        )?;

        let current: i64 = connection.query_row(
            "SELECT COALESCE(MAX(version), 0) FROM schema_migrations",
            [],
            |row| row.get(0),
        )?;
        let mut applied = Vec::new();
        for (version, name, sql) in migrations() {
            if version <= current {
                continue;
            }
            let transaction = connection.transaction()?;
            transaction.execute_batch(sql)?;
            transaction.execute(
                "INSERT INTO schema_migrations(version, name, applied_at) VALUES (?1, ?2, ?3)",
                params![version, name, timestamp()],
            )?;
            transaction.commit()?;
            applied.push(version);
        }
        Ok(MigrationReport {
            current_version: if applied.is_empty() {
                current
            } else {
                *applied.last().expect("applied migrations are not empty")
            },
            applied,
        })
    }

    pub fn dashboard_summary(&self) -> Result<DashboardSummary> {
        let connection = self
            .connection
            .lock()
            .map_err(|_| Error::InvalidState("database lock poisoned".into()))?;
        let status_count = |status: &str| -> Result<i64> {
            Ok(connection.query_row(
                "SELECT COUNT(*) FROM books WHERE status = ?1",
                [status],
                |row| row.get(0),
            )?)
        };
        Ok(DashboardSummary {
            approved_books: status_count("approved")?,
            quarantine_books: status_count("quarantine")?,
            ready_books: status_count("ready")?,
            failed_books: status_count("failed")?,
            active_jobs: connection.query_row(
                "SELECT COUNT(*) FROM jobs WHERE state IN ('queued', 'running', 'waiting')",
                [],
                |row| row.get(0),
            )?,
            kindle_selected_books: connection.query_row(
                "SELECT COUNT(*) FROM books WHERE send_to_kindle = 1 AND status = 'approved'",
                [],
                |row| row.get(0),
            )?,
        })
    }

    pub fn list_books(&self, status: Option<BookStatus>, limit: usize) -> Result<Vec<Book>> {
        let connection = self
            .connection
            .lock()
            .map_err(|_| Error::InvalidState("database lock poisoned".into()))?;
        let books = if let Some(status) = status {
            let mut statement = connection.prepare(
                "SELECT id, path, format, status, title, publication_date, description,
                        file_size, send_to_kindle, integrity_state, created_at, updated_at
                 FROM books WHERE status = ?1
                 ORDER BY updated_at DESC LIMIT ?2",
            )?;
            let rows = statement.query_map(params![status.as_str(), limit as i64], row_to_book)?;
            rows.collect::<std::result::Result<Vec<_>, _>>()?
        } else {
            let mut statement = connection.prepare(
                "SELECT id, path, format, status, title, publication_date, description,
                        file_size, send_to_kindle, integrity_state, created_at, updated_at
                 FROM books ORDER BY updated_at DESC LIMIT ?1",
            )?;
            let rows = statement.query_map([limit as i64], row_to_book)?;
            rows.collect::<std::result::Result<Vec<_>, _>>()?
        };
        Ok(books)
    }

    pub fn enqueue_job(&self, job: NewJob) -> Result<Job> {
        let id = new_id();
        let now = timestamp();
        let payload = serde_json::to_string(&job.payload)?;
        {
            let connection = self
                .connection
                .lock()
                .map_err(|_| Error::InvalidState("database lock poisoned".into()))?;
            connection.execute(
                "INSERT INTO jobs(id, kind, label, state, progress, activity, payload, error,
                                  created_at, updated_at, completed_at)
                 VALUES (?1, ?2, ?3, 'queued', 0, NULL, ?4, NULL, ?5, ?5, NULL)",
                params![id, job.kind, job.label, payload, now],
            )?;
        }
        self.get_job(&id)
    }

    pub fn get_job(&self, id: &str) -> Result<Job> {
        let connection = self
            .connection
            .lock()
            .map_err(|_| Error::InvalidState("database lock poisoned".into()))?;
        connection
            .query_row(
                "SELECT id, kind, label, state, progress, activity, payload, error,
                        created_at, updated_at, completed_at
                 FROM jobs WHERE id = ?1",
                [id],
                row_to_job,
            )
            .optional()?
            .ok_or_else(|| Error::NotFound(format!("job `{id}`")))
    }

    pub fn list_jobs(&self, limit: usize) -> Result<Vec<Job>> {
        let connection = self
            .connection
            .lock()
            .map_err(|_| Error::InvalidState("database lock poisoned".into()))?;
        let mut statement = connection.prepare(
            "SELECT id, kind, label, state, progress, activity, payload, error,
                    created_at, updated_at, completed_at
             FROM jobs ORDER BY created_at DESC LIMIT ?1",
        )?;
        let rows = statement.query_map([limit as i64], row_to_job)?;
        Ok(rows.collect::<std::result::Result<Vec<_>, _>>()?)
    }

    pub fn record_audit(&self, event: NewAuditEvent) -> Result<AuditEvent> {
        let id = new_id();
        let now = timestamp();
        let details = serde_json::to_string(&event.details)?;
        {
            let connection = self
                .connection
                .lock()
                .map_err(|_| Error::InvalidState("database lock poisoned".into()))?;
            connection.execute(
                "INSERT INTO audit_events(id, entity_type, entity_id, action, summary, details, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![
                    id,
                    event.entity_type,
                    event.entity_id,
                    event.action,
                    event.summary,
                    details,
                    now
                ],
            )?;
        }
        self.get_audit(&id)
    }

    pub fn get_audit(&self, id: &str) -> Result<AuditEvent> {
        let connection = self
            .connection
            .lock()
            .map_err(|_| Error::InvalidState("database lock poisoned".into()))?;
        connection
            .query_row(
                "SELECT id, entity_type, entity_id, action, summary, details, created_at
                 FROM audit_events WHERE id = ?1",
                [id],
                row_to_audit,
            )
            .optional()?
            .ok_or_else(|| Error::NotFound(format!("audit event `{id}`")))
    }

    pub fn start_job(&self, id: &str, activity: &str) -> Result<()> {
        self.update_job(id, "running", 0.0, Some(activity), None, None)
    }

    pub fn update_job_progress(
        &self,
        id: &str,
        progress: f64,
        activity: impl Into<String>,
    ) -> Result<()> {
        self.update_job(
            id,
            "running",
            progress.clamp(0.0, 1.0),
            Some(&activity.into()),
            None,
            None,
        )
    }

    pub fn complete_job(&self, id: &str, activity: impl Into<String>) -> Result<()> {
        self.update_job(
            id,
            "completed",
            1.0,
            Some(&activity.into()),
            None,
            Some(timestamp()),
        )
    }

    pub fn complete_job_with_errors(&self, id: &str, activity: impl Into<String>) -> Result<()> {
        self.update_job(
            id,
            "completed",
            1.0,
            Some(&activity.into()),
            Some("one or more file errors"),
            Some(timestamp()),
        )
    }

    fn update_job(
        &self,
        id: &str,
        state: &str,
        progress: f64,
        activity: Option<&str>,
        error: Option<&str>,
        completed_at: Option<String>,
    ) -> Result<()> {
        let connection = self
            .connection
            .lock()
            .map_err(|_| Error::InvalidState("database lock poisoned".into()))?;
        let count = connection.execute(
            "UPDATE jobs SET state=?2, progress=?3, activity=?4, error=?5,
                    updated_at=?6, completed_at=?7 WHERE id=?1",
            params![
                id,
                state,
                progress,
                activity,
                error,
                timestamp(),
                completed_at
            ],
        )?;
        if count == 0 {
            return Err(Error::NotFound(format!("job `{id}`")));
        }
        Ok(())
    }

    pub fn create_job_items(&self, job_id: &str, planned_total: usize) -> Result<()> {
        let connection = self
            .connection
            .lock()
            .map_err(|_| Error::InvalidState("database lock poisoned".into()))?;
        connection.execute(
            "INSERT OR REPLACE INTO job_metrics(job_id, planned_total, completed_total, failed_total)
             VALUES (?1, ?2, 0, 0)",
            params![job_id, planned_total as i64],
        )?;
        Ok(())
    }

    pub fn insert_quarantine_book(
        &self,
        job_id: &str,
        source: &Path,
        destination: &Path,
        file_size: i64,
        format: &str,
        title: &str,
    ) -> Result<()> {
        let now = timestamp();
        let connection = self
            .connection
            .lock()
            .map_err(|_| Error::InvalidState("database lock poisoned".into()))?;
        let book_id = new_id();
        connection.execute(
            "INSERT INTO books(id, path, original_path, source_job_id, format, status, title,
                                file_size, integrity_state, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, 'quarantine', ?6, ?7, 'unknown', ?8, ?8)",
            params![
                book_id,
                destination.to_string_lossy(),
                source.to_string_lossy(),
                job_id,
                format,
                title,
                file_size,
                now
            ],
        )?;
        connection.execute(
            "INSERT INTO job_items(job_id, sequence, source_path, result_book_id, state, error, created_at)
             SELECT ?1, COALESCE(MAX(sequence), 0) + 1, ?2, ?3, 'completed', NULL, ?4
             FROM job_items WHERE job_id = ?1",
            params![job_id, source.to_string_lossy(), book_id, now],
        )?;
        connection.execute(
            "UPDATE job_metrics SET completed_total = completed_total + 1 WHERE job_id = ?1",
            [job_id],
        )?;
        Ok(())
    }

    pub fn insert_job_error(&self, job_id: &str, source: &Path, error: &str) -> Result<()> {
        let connection = self
            .connection
            .lock()
            .map_err(|_| Error::InvalidState("database lock poisoned".into()))?;
        connection.execute(
            "INSERT INTO job_items(job_id, sequence, source_path, result_book_id, state, error, created_at)
             SELECT ?1, COALESCE(MAX(sequence), 0) + 1, ?2, NULL, 'failed', ?3, ?4
             FROM job_items WHERE job_id = ?1",
            params![job_id, source.to_string_lossy(), error, timestamp()],
        )?;
        connection.execute(
            "UPDATE job_metrics SET failed_total = failed_total + 1 WHERE job_id = ?1",
            [job_id],
        )?;
        Ok(())
    }
}

fn timestamp() -> String {
    Utc::now().to_rfc3339_opts(SecondsFormat::Millis, true)
}

fn parse_time(value: String) -> rusqlite::Result<DateTime<Utc>> {
    DateTime::parse_from_rfc3339(&value)
        .map(|time| time.with_timezone(&Utc))
        .map_err(|error| {
            rusqlite::Error::FromSqlConversionFailure(
                0,
                rusqlite::types::Type::Text,
                Box::new(error),
            )
        })
}

fn row_to_book(row: &rusqlite::Row<'_>) -> rusqlite::Result<Book> {
    let status: String = row.get(3)?;
    Ok(Book {
        id: row.get(0)?,
        path: row.get(1)?,
        format: row.get(2)?,
        status: BookStatus::parse(&status).map_err(|error| {
            rusqlite::Error::FromSqlConversionFailure(3, rusqlite::types::Type::Text, error.into())
        })?,
        title: row.get(4)?,
        publication_date: row.get(5)?,
        description: row.get(6)?,
        file_size: row.get(7)?,
        send_to_kindle: row.get::<_, i64>(8)? != 0,
        integrity_state: row.get(9)?,
        created_at: parse_time(row.get(10)?)?,
        updated_at: parse_time(row.get(11)?)?,
    })
}

fn row_to_job(row: &rusqlite::Row<'_>) -> rusqlite::Result<Job> {
    let state: String = row.get(3)?;
    let payload: String = row.get(6)?;
    Ok(Job {
        id: row.get(0)?,
        kind: row.get(1)?,
        label: row.get(2)?,
        state: JobState::parse(&state).map_err(|error| {
            rusqlite::Error::FromSqlConversionFailure(3, rusqlite::types::Type::Text, error.into())
        })?,
        progress: row.get(4)?,
        activity: row.get(5)?,
        payload: serde_json::from_str::<Value>(&payload).map_err(|error| {
            rusqlite::Error::FromSqlConversionFailure(
                6,
                rusqlite::types::Type::Text,
                Box::new(error),
            )
        })?,
        error: row.get(7)?,
        created_at: parse_time(row.get(8)?)?,
        updated_at: parse_time(row.get(9)?)?,
        completed_at: row
            .get::<_, Option<String>>(10)?
            .map(parse_time)
            .transpose()?,
    })
}

fn row_to_audit(row: &rusqlite::Row<'_>) -> rusqlite::Result<AuditEvent> {
    let details: String = row.get(5)?;
    Ok(AuditEvent {
        id: row.get(0)?,
        entity_type: row.get(1)?,
        entity_id: row.get(2)?,
        action: row.get(3)?,
        summary: row.get(4)?,
        details: serde_json::from_str(&details).map_err(|error| {
            rusqlite::Error::FromSqlConversionFailure(
                5,
                rusqlite::types::Type::Text,
                Box::new(error),
            )
        })?,
        created_at: parse_time(row.get(6)?)?,
    })
}

fn migrations() -> Vec<(i64, &'static str, &'static str)> {
    vec![
        (
            1,
            "initial_exlibre_schema",
            r#"
        CREATE TABLE books (
            id TEXT PRIMARY KEY,
            path TEXT NOT NULL,
            format TEXT NOT NULL,
            status TEXT NOT NULL,
            title TEXT NOT NULL,
            publication_date TEXT,
            description TEXT,
            file_size INTEGER NOT NULL DEFAULT 0,
            send_to_kindle INTEGER NOT NULL DEFAULT 0,
            integrity_state TEXT NOT NULL DEFAULT 'unknown',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        CREATE INDEX books_status_idx ON books(status);
        CREATE INDEX books_title_idx ON books(title);

        CREATE TABLE authors (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL UNIQUE,
            sort_name TEXT
        );
        CREATE TABLE book_authors (
            book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
            author_id TEXT NOT NULL REFERENCES authors(id) ON DELETE CASCADE,
            position INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY(book_id, author_id)
        );
        CREATE TABLE subjects (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL UNIQUE
        );
        CREATE TABLE book_subjects (
            book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
            subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
            PRIMARY KEY(book_id, subject_id)
        );
        CREATE TABLE series (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL UNIQUE
        );
        CREATE TABLE book_series (
            book_id TEXT PRIMARY KEY REFERENCES books(id) ON DELETE CASCADE,
            series_id TEXT NOT NULL REFERENCES series(id) ON DELETE CASCADE,
            position REAL
        );

        CREATE TABLE jobs (
            id TEXT PRIMARY KEY,
            kind TEXT NOT NULL,
            label TEXT NOT NULL,
            state TEXT NOT NULL,
            progress REAL NOT NULL DEFAULT 0,
            activity TEXT,
            payload TEXT NOT NULL DEFAULT '{}',
            error TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            completed_at TEXT
        );
        CREATE INDEX jobs_state_created_idx ON jobs(state, created_at DESC);

        CREATE TABLE audit_events (
            id TEXT PRIMARY KEY,
            entity_type TEXT NOT NULL,
            entity_id TEXT,
            action TEXT NOT NULL,
            summary TEXT NOT NULL,
            details TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL
        );
        CREATE INDEX audit_events_created_idx ON audit_events(created_at DESC);

        CREATE TABLE app_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        CREATE TABLE kindle_devices (
            id TEXT PRIMARY KEY,
            label TEXT NOT NULL,
            mount_hint TEXT,
            last_seen_at TEXT,
            created_at TEXT NOT NULL
        );
        CREATE TABLE kindle_device_books (
            device_id TEXT NOT NULL REFERENCES kindle_devices(id) ON DELETE CASCADE,
            book_id TEXT REFERENCES books(id) ON DELETE SET NULL,
            device_path TEXT NOT NULL,
            title TEXT NOT NULL,
            author TEXT,
            file_size INTEGER NOT NULL DEFAULT 0,
            fingerprint TEXT,
            last_seen_at TEXT NOT NULL,
            PRIMARY KEY(device_id, device_path)
        );
        "#,
        ),
        (
            2,
            "import_job_tracking",
            r#"
        ALTER TABLE books ADD COLUMN original_path TEXT;
        ALTER TABLE books ADD COLUMN source_job_id TEXT REFERENCES jobs(id);
        CREATE INDEX books_source_job_idx ON books(source_job_id);

        CREATE TABLE job_metrics (
            job_id TEXT PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE,
            planned_total INTEGER NOT NULL DEFAULT 0,
            completed_total INTEGER NOT NULL DEFAULT 0,
            failed_total INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE job_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
            sequence INTEGER NOT NULL,
            source_path TEXT NOT NULL,
            result_book_id TEXT REFERENCES books(id) ON DELETE SET NULL,
            state TEXT NOT NULL,
            error TEXT,
            created_at TEXT NOT NULL,
            UNIQUE(job_id, sequence)
        );
        CREATE INDEX job_items_job_idx ON job_items(job_id, sequence);
        "#,
        ),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    use tempfile::tempdir;

    #[test]
    fn initializes_schema_and_reports_empty_dashboard() {
        let directory = tempdir().unwrap();
        let database = Database::open(&directory.path().join("exlibre.db")).unwrap();
        let summary = database.dashboard_summary().unwrap();
        assert_eq!(summary.approved_books, 0);
        assert_eq!(summary.active_jobs, 0);
        assert_eq!(database.migrate().unwrap().applied.len(), 0);
    }

    #[test]
    fn persists_job_and_audit_event() {
        let directory = tempdir().unwrap();
        let database = Database::open(&directory.path().join("exlibre.db")).unwrap();
        let job = database
            .enqueue_job(NewJob {
                kind: "scan".into(),
                label: "Scan library".into(),
                payload: json!({"root": "/books"}),
            })
            .unwrap();
        assert_eq!(job.state, JobState::Queued);
        assert_eq!(database.list_jobs(10).unwrap().len(), 1);

        let audit = database
            .record_audit(NewAuditEvent {
                entity_type: "job".into(),
                entity_id: Some(job.id),
                action: "queued".into(),
                summary: "Queued library scan".into(),
                details: json!({"source": "test"}),
            })
            .unwrap();
        assert_eq!(audit.action, "queued");
    }
}
