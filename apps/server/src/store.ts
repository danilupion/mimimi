import type { Language } from '@mimimi/domain/languages';

import { sql } from 'kysely';

import type { Database } from './db/client.js';

export interface Creation {
  id: string;
  text: string;
  language: Language;
  /** The voice's id when it was made; it may be gone from voices.json since. */
  voice: string;
  audioKey: string;
  durationMs: number;
}

/** Every query the server runs, as mimimi_app. */
export const createStore = (db: Database) => ({
  create: async (creation: Creation): Promise<void> => {
    await db
      .insertInto('app.creations')
      .values({
        id: creation.id,
        text: creation.text,
        language: creation.language,
        voice: creation.voice,
        audio_key: creation.audioKey,
        duration_ms: creation.durationMs,
      })
      .execute();
  },

  find: async (id: string): Promise<Creation | undefined> => {
    const row = await db
      .selectFrom('app.creations')
      .select(['id', 'text', 'language', 'voice', 'audio_key', 'duration_ms'])
      .where('id', '=', id)
      .executeTakeFirst();
    return (
      row && {
        id: row.id,
        text: row.text,
        // The column's CHECK allows nothing else.
        language: row.language as Language,
        voice: row.voice,
        audioKey: row.audio_key,
        durationMs: row.duration_ms,
      }
    );
  },

  /** How long the audio with this key lasts, if any creation has it. */
  durationOf: async (audioKey: string): Promise<number | undefined> => {
    const row = await db
      .selectFrom('app.creations')
      .select('duration_ms')
      .where('audio_key', '=', audioKey)
      .limit(1)
      .executeTakeFirst();
    return row?.duration_ms;
  },

  /** The server must not run as the owner, which could change or delete what's permanent. */
  connectedAsOwner: async (): Promise<boolean> => {
    const { rows } = await sql<{ owner: boolean }>`
      SELECT nspowner = current_user::regrole AS owner FROM pg_namespace WHERE nspname = 'app'
    `.execute(db);
    return rows[0]?.owner ?? false;
  },
});

export type Store = ReturnType<typeof createStore>;
