use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum BookStatus {
    Quarantine,
    Ready,
    Approved,
    Protected,
    Failed,
    Recoverable,
}

impl BookStatus {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Quarantine => "quarantine",
            Self::Ready => "ready",
            Self::Approved => "approved",
            Self::Protected => "protected",
            Self::Failed => "failed",
            Self::Recoverable => "recoverable",
        }
    }

    pub fn parse(value: &str) -> crate::Result<Self> {
        match value {
            "quarantine" => Ok(Self::Quarantine),
            "ready" => Ok(Self::Ready),
            "approved" => Ok(Self::Approved),
            "protected" => Ok(Self::Protected),
            "failed" => Ok(Self::Failed),
            "recoverable" => Ok(Self::Recoverable),
            _ => Err(crate::Error::InvalidState(format!(
                "unknown book status `{value}`"
            ))),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Book {
    pub id: String,
    pub path: String,
    pub format: String,
    pub status: BookStatus,
    pub title: String,
    pub publication_date: Option<String>,
    pub description: Option<String>,
    pub file_size: i64,
    pub send_to_kindle: bool,
    pub integrity_state: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum JobState {
    Queued,
    Running,
    Waiting,
    Completed,
    Failed,
    Cancelled,
}

impl JobState {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Queued => "queued",
            Self::Running => "running",
            Self::Waiting => "waiting",
            Self::Completed => "completed",
            Self::Failed => "failed",
            Self::Cancelled => "cancelled",
        }
    }

    pub fn parse(value: &str) -> crate::Result<Self> {
        match value {
            "queued" => Ok(Self::Queued),
            "running" => Ok(Self::Running),
            "waiting" => Ok(Self::Waiting),
            "completed" => Ok(Self::Completed),
            "failed" => Ok(Self::Failed),
            "cancelled" => Ok(Self::Cancelled),
            _ => Err(crate::Error::InvalidState(format!(
                "unknown job state `{value}`"
            ))),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewJob {
    pub kind: String,
    pub label: String,
    pub payload: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Job {
    pub id: String,
    pub kind: String,
    pub label: String,
    pub state: JobState,
    pub progress: f64,
    pub activity: Option<String>,
    pub payload: serde_json::Value,
    pub error: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub completed_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewAuditEvent {
    pub entity_type: String,
    pub entity_id: Option<String>,
    pub action: String,
    pub summary: String,
    pub details: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AuditEvent {
    pub id: String,
    pub entity_type: String,
    pub entity_id: Option<String>,
    pub action: String,
    pub summary: String,
    pub details: serde_json::Value,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DashboardSummary {
    pub approved_books: i64,
    pub quarantine_books: i64,
    pub ready_books: i64,
    pub failed_books: i64,
    pub active_jobs: i64,
    pub kindle_selected_books: i64,
}

pub(crate) fn new_id() -> String {
    Uuid::new_v4().to_string()
}
