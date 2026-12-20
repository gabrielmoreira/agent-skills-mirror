//! Repository adapters implementing domain ports (SKILL.md §3 Persistence).
//!
//! Transaction shape: `begin()` starts a sqlx transaction shared (via `Arc`)
//! between the repository and the UnitOfWork. Writes run inside the
//! transaction; the handler commits via the UoW. Reads run on the pool.

use std::sync::Arc;
use tokio::sync::Mutex;

use async_trait::async_trait;
use ref_domain::aggregate::post::Post;
use ref_domain::errors::DomainError;
use ref_domain::port::ports::{PostRepository, UnitOfWork};
use sqlx::{PgPool, Postgres, Transaction};
use uuid::Uuid;

use crate::models::PostRow;

const POST_COLS: &str =
    "id, title, slug, summary, body, status, author_id, created_at, updated_at, deleted_at";

fn map_err(e: sqlx::Error) -> DomainError {
    DomainError::Validation(format!("persistence error: {e}"))
}

/// Shared transaction handle between repository and UoW.
pub type SharedTx = Arc<Mutex<Option<Transaction<'static, Postgres>>>>;

/// Begins a transaction and returns the shared handle.
pub async fn begin_tx(pool: &PgPool) -> Result<SharedTx, DomainError> {
    let tx = pool.begin().await.map_err(map_err)?;
    Ok(Arc::new(Mutex::new(Some(tx))))
}

/// sqlx-backed Post repository (SKILL.md §3).
#[derive(Clone)]
pub struct SqlxPostRepository {
    pool: PgPool,
    tx: Option<SharedTx>,
}

impl SqlxPostRepository {
    /// Creates a repository over a pool (reads + writes on the pool).
    pub fn new(pool: PgPool) -> Self {
        Self { pool, tx: None }
    }

    /// Creates a repository whose writes run inside the shared transaction.
    pub fn with_tx(pool: PgPool, tx: SharedTx) -> Self {
        Self {
            pool,
            tx: Some(tx),
        }
    }
}

#[async_trait]
impl PostRepository for SqlxPostRepository {
    async fn save(&self, post: &Post) -> Result<(), DomainError> {
        let row = PostRow::from_domain(post);
        let query = "INSERT INTO posts (id, title, slug, summary, body, status, author_id, created_at, updated_at, deleted_at) \
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) \
             ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title, slug=EXCLUDED.slug, \
             summary=EXCLUDED.summary, body=EXCLUDED.body, status=EXCLUDED.status, \
             updated_at=EXCLUDED.updated_at";
        let mut guard = match &self.tx {
            Some(tx) => Some(tx.lock().await),
            None => None,
        };
        let bound = sqlx::query(query)
            .bind(row.id)
            .bind(&row.title)
            .bind(&row.slug)
            .bind(&row.summary)
            .bind(&row.body)
            .bind(&row.status)
            .bind(row.author_id)
            .bind(row.created_at)
            .bind(row.updated_at)
            .bind(row.deleted_at);
        match guard.as_mut().and_then(|g| g.as_mut()) {
            Some(tx) => {
                bound.execute(&mut **tx).await.map_err(map_err)?;
            }
            None => {
                bound.execute(&self.pool).await.map_err(map_err)?;
            }
        }
        Ok(())
    }

    async fn get(&self, id: &str) -> Result<Option<Post>, DomainError> {
        let uuid = Uuid::parse_str(id)
            .map_err(|e| DomainError::Validation(format!("invalid id: {e}")))?;
        let query = format!("SELECT {POST_COLS} FROM posts WHERE id = $1");
        let row = sqlx::query_as::<_, PostRow>(&query)
            .bind(uuid)
            .fetch_optional(&self.pool)
            .await
            .map_err(map_err)?;
        match row {
            Some(r) => Ok(Some(r.to_domain()?)),
            None => Ok(None),
        }
    }

    async fn list_all(&self) -> Result<Vec<Post>, DomainError> {
        self.list(&format!("SELECT {POST_COLS} FROM posts ORDER BY created_at"), None)
            .await
    }

    async fn list_by_author(&self, author_id: &str) -> Result<Vec<Post>, DomainError> {
        let uuid = Uuid::parse_str(author_id)
            .map_err(|e| DomainError::Validation(format!("invalid author id: {e}")))?;
        self.list(
            &format!("SELECT {POST_COLS} FROM posts WHERE author_id = $1 ORDER BY created_at"),
            Some(uuid),
        )
        .await
    }

    async fn list_published(&self) -> Result<Vec<Post>, DomainError> {
        self.list(
            &format!("SELECT {POST_COLS} FROM posts WHERE status = 'PUBLISHED' ORDER BY created_at"),
            None,
        )
        .await
    }

    async fn delete(&self, post: &Post) -> Result<(), DomainError> {
        let uuid = Uuid::parse_str(post.id())
            .map_err(|e| DomainError::Validation(format!("invalid id: {e}")))?;
        sqlx::query("DELETE FROM posts WHERE id = $1")
            .bind(uuid)
            .execute(&self.pool)
            .await
            .map_err(map_err)?;
        Ok(())
    }
}

impl SqlxPostRepository {
    async fn list(&self, query: &str, author: Option<Uuid>) -> Result<Vec<Post>, DomainError> {
        let rows = match author {
            Some(uuid) => sqlx::query_as::<_, PostRow>(query)
                .bind(uuid)
                .fetch_all(&self.pool)
                .await
                .map_err(map_err)?,
            None => sqlx::query_as::<_, PostRow>(query)
                .fetch_all(&self.pool)
                .await
                .map_err(map_err)?,
        };
        rows.iter().map(|r| r.to_domain()).collect()
    }
}

/// sqlx transaction as Unit of Work (SKILL.md §3), sharing the repository tx.
#[derive(Clone)]
pub struct SqlxUnitOfWork {
    tx: SharedTx,
}

impl SqlxUnitOfWork {
    /// Creates a UoW over a shared transaction handle.
    pub fn new(tx: SharedTx) -> Self {
        Self { tx }
    }
}

#[async_trait]
impl UnitOfWork for SqlxUnitOfWork {
    async fn commit(&self) -> Result<(), DomainError> {
        let mut guard = self.tx.lock().await;
        if let Some(tx) = guard.take() {
            tx.commit().await.map_err(map_err)?;
        }
        Ok(())
    }

    async fn rollback(&self) -> Result<(), DomainError> {
        let mut guard = self.tx.lock().await;
        if let Some(tx) = guard.take() {
            tx.rollback().await.map_err(map_err)?;
        }
        Ok(())
    }
}
