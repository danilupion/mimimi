import path from 'node:path';

import Database from 'better-sqlite3';

import { ensureDir } from '../utils/fs.js';

export type SqliteDatabase = Database.Database;

export const createDatabase = (filePath: string): SqliteDatabase => {
  ensureDir(path.dirname(filePath));
  const db = new Database(filePath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  applyMigrations(db);
  return db;
};

const applyMigrations = (db: SqliteDatabase) => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS mimimi_entries (
      id TEXT PRIMARY KEY,
      short_code TEXT UNIQUE NOT NULL,
      language TEXT NOT NULL,
      original_text TEXT NOT NULL,
      transformed_text TEXT NOT NULL,
      replacements INTEGER NOT NULL,
      ratio REAL NOT NULL,
      audio_filename TEXT NOT NULL,
      duration_ms INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_mimimi_entries_short_code ON mimimi_entries(short_code);
    CREATE INDEX IF NOT EXISTS idx_mimimi_entries_created_at ON mimimi_entries(created_at);
  `);
};
