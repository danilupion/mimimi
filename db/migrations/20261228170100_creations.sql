-- migrate:up

-- One row per creation, behind its own permanent link (/m/<id>). The sound is an MP3 on the audio volume, not here:
-- `audio_key` names the file, and a lost file is made again from this row.
CREATE TABLE app.creations (
  -- Random, in base58: the link is the only way to a creation, so ids can't be guessed or counted.
  id text PRIMARY KEY CHECK (id ~ '^[1-9A-HJ-NP-Za-km-z]{11}$'),
  -- What was said, as typed. The written mimimi is derived from it.
  text text NOT NULL CHECK (char_length(text) BETWEEN 1 AND 280),
  language text NOT NULL CHECK (language IN ('es', 'en')),
  -- The voice's id in apps/server/voices.json when this was made: changing the voices later doesn't change it.
  voice text NOT NULL CHECK (char_length(voice) BETWEEN 1 AND 40),
  -- SHA-256 of what the sound depends on: the same words in the same voice share one file.
  audio_key text NOT NULL CHECK (audio_key ~ '^[0-9a-f]{64}$'),
  duration_ms integer NOT NULL CHECK (duration_ms > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Whether these words were already said in this voice.
CREATE INDEX creations_audio_key ON app.creations (audio_key);

-- The server's role makes creations and reads them. It can't change or delete one: they're permanent.
GRANT SELECT, INSERT ON app.creations TO mimimi_app;

-- migrate:down
-- Forward-only: migrations are never rolled back. Recover by restoring a backup.
