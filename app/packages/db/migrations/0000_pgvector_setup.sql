-- Enable pgvector extension for similarity search.
-- This must run BEFORE the document_chunk table is created.
--
-- After Drizzle generates the initial migration with `pnpm db:generate`,
-- copy the contents of this file to the TOP of the generated migration
-- (before any CREATE TABLE statements).
--
-- Alternative: keep this file as 0000_pgvector_setup.sql and the generated
-- migration as 0001_...sql — Drizzle applies them in alphabetical order.

CREATE EXTENSION IF NOT EXISTS vector;

-- The document_chunk.embedding column will be added by the generated
-- migration as `text`. We can ALTER it to `vector(1024)` after running
-- the generated migration:
--
--   ALTER TABLE document_chunk ADD COLUMN embedding vector(1024);
--   CREATE INDEX document_chunk_embedding_idx
--     ON document_chunk USING ivfflat (embedding vector_cosine_ops)
--     WITH (lists = 100);
--
-- This is intentionally deferred until Phase 5 when embeddings are first
-- generated. Premature index creation hurts insert performance.
