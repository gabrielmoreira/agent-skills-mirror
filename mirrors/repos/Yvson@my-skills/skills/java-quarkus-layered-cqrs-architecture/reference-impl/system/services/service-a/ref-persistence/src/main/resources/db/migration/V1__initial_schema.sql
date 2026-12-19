-- Initial schema (SKILL.md §3 Persistence): explicit types, Flyway-owned.
CREATE TABLE posts (
    id          uuid PRIMARY KEY,
    title       varchar(255) NOT NULL,
    slug        varchar(255) NOT NULL,
    summary     text NOT NULL,
    body        text NOT NULL,
    status      varchar(32) NOT NULL,
    author_id   uuid NOT NULL,
    created_at  timestamptz NOT NULL,
    updated_at  timestamptz NULL,
    deleted_at  timestamptz NULL
);
CREATE INDEX ix_posts_author_status ON posts (author_id, status);
CREATE INDEX ix_posts_status ON posts (status);
