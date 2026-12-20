-- Initial schema (SKILL.md §3 Persistence): explicit types, golang-migrate owned.
CREATE TABLE IF NOT EXISTS posts (
    id         UUID PRIMARY KEY,
    title      VARCHAR(255) NOT NULL,
    slug       VARCHAR(255) NOT NULL,
    summary    TEXT NOT NULL,
    body       TEXT NOT NULL,
    status     VARCHAR(32) NOT NULL,
    author_id  UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS ix_posts_author_status ON posts (author_id, status);
CREATE INDEX IF NOT EXISTS ix_posts_status ON posts (status);
