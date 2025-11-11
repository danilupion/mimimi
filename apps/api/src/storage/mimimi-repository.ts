import type { MimimiLanguage, TransformStats } from '@mimimi/core';

import type { SqliteDatabase } from './database.js';

export interface MimimiRecord {
  id: string;
  shortCode: string;
  language: MimimiLanguage;
  originalText: string;
  transformedText: string;
  audioFilename: string;
  durationMs: number;
  stats: TransformStats;
  createdAt: string;
}

export interface CreateRecordPayload {
  id: string;
  shortCode: string;
  language: MimimiLanguage;
  originalText: string;
  transformedText: string;
  stats: TransformStats;
  audioFilename: string;
  durationMs: number;
  createdAt: string;
}

const mapRow = (row: any): MimimiRecord | undefined => {
  if (!row) {
    return undefined;
  }

  return {
    id: row.id,
    shortCode: row.short_code,
    language: row.language,
    originalText: row.original_text,
    transformedText: row.transformed_text,
    audioFilename: row.audio_filename,
    durationMs: row.duration_ms,
    stats: {
      replacements: row.replacements,
      originalLength: row.original_text.length,
      replacementRatio: row.ratio,
    },
    createdAt: row.created_at,
  };
};

export class MimimiRepository {
  constructor(private readonly db: SqliteDatabase) {}

  create(payload: CreateRecordPayload): MimimiRecord {
    this.db
      .prepare(
        `INSERT INTO mimimi_entries(
          id,
          short_code,
          language,
          original_text,
          transformed_text,
          replacements,
          ratio,
          audio_filename,
          duration_ms,
          created_at
        ) VALUES (@id, @short_code, @language, @original_text, @transformed_text, @replacements, @ratio, @audio_filename, @duration_ms, @created_at)`
      )
      .run({
        id: payload.id,
        short_code: payload.shortCode,
        language: payload.language,
        original_text: payload.originalText,
        transformed_text: payload.transformedText,
        replacements: payload.stats.replacements,
        ratio: payload.stats.replacementRatio,
        audio_filename: payload.audioFilename,
        duration_ms: payload.durationMs,
        created_at: payload.createdAt,
      });

    return this.findById(payload.id)!;
  }

  existsByShortCode(shortCode: string): boolean {
    const row = this.db
      .prepare('SELECT 1 FROM mimimi_entries WHERE short_code = ? LIMIT 1')
      .get(shortCode);
    return Boolean(row);
  }

  findByCode(shortCode: string): MimimiRecord | undefined {
    const row = this.db
      .prepare('SELECT * FROM mimimi_entries WHERE short_code = ? LIMIT 1')
      .get(shortCode);
    return mapRow(row);
  }

  private findById(id: string): MimimiRecord | undefined {
    const row = this.db.prepare('SELECT * FROM mimimi_entries WHERE id = ? LIMIT 1').get(id);
    return mapRow(row);
  }
}
