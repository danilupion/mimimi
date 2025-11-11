import { useMemo, useState } from 'react';
import type { MimimiLanguage } from '@mimimi/core';
import { transformPhrase } from '@mimimi/core';

import { LanguageToggle } from '../components/LanguageToggle.tsx';
import { ResultCard } from '../components/ResultCard.tsx';
import { StatsList } from '../components/StatsList.tsx';
import { useCreateMimimi } from '../hooks/useCreateMimimi.ts';

const MAX_CHARACTERS = 320;

export function CreatePage() {
  const [language, setLanguage] = useState<MimimiLanguage>('es');
  const [text, setText] = useState('');
  const mutation = useCreateMimimi();

  const preview = useMemo(() => {
    if (!text.trim()) {
      return null;
    }
    return transformPhrase(text, { language });
  }, [language, text]);

  const isSubmitting = mutation.isPending;
  const isSubmitDisabled = !text.trim() || text.length > MAX_CHARACTERS || isSubmitting;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!text.trim()) {
      return;
    }
    mutation.mutate({ text, language });
  };

  const handleReset = () => {
    setText('');
    mutation.reset();
  };

  const errorMessage =
    mutation.error instanceof Error ? mutation.error.message : mutation.error ? 'Unable to generate audio' : null;

  return (
    <section className="panel">
      <div className="panel__intro">
        <h1>Say it with mimimi</h1>
        <p className="muted">
          Type a phrase in Spanish or English and we will turn every vowel sound into the iconic “mi-mi-mi”. You’ll get
          audio, a short code, and a shareable link.
        </p>
      </div>

      <form className="card form-card" onSubmit={handleSubmit}>
        <div className="form-row">
          <label className="form-label">Language</label>
          <LanguageToggle value={language} onChange={setLanguage} />
        </div>

        <label className="form-label" htmlFor="phrase">
          Phrase
        </label>
        <textarea
          id="phrase"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={MAX_CHARACTERS}
          rows={4}
          placeholder="Se acabó el drama, empieza el mimimi…"
          className="input"
          autoFocus
        />
        <div className="form-meta">
          <span className="muted">{text.length} / {MAX_CHARACTERS}</span>
          {isSubmitting && <span className="muted">Generating audio…</span>}
        </div>

        <div className="button-row">
          <button className="button" type="submit" disabled={isSubmitDisabled}>
            {isSubmitting ? 'Working on it…' : 'Generate mimimi'}
          </button>
          <button className="button secondary" type="button" onClick={handleReset} disabled={!text && !mutation.data}>
            Reset
          </button>
        </div>
      </form>

      {errorMessage && (
        <div className="alert alert--error" role="status">
          {errorMessage}
        </div>
      )}

      {mutation.data ? (
        <ResultCard entry={mutation.data} highlight />
      ) : preview ? (
        <div className="card preview-card">
          <div className="preview-card__header">
            <h2>Instant preview</h2>
            <p className="muted">This is roughly how your phrase will sound.</p>
          </div>
          <p className="preview-card__text">{preview.transformed}</p>
          <StatsList stats={preview.stats} />
        </div>
      ) : (
        <div className="card hint-card muted">
          Start typing to get a live mimimi preview and generate audio on demand.
        </div>
      )}
    </section>
  );
}
