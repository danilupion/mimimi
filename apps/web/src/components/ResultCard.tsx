import { Link } from 'react-router-dom';
import clsx from 'clsx';
import type { MimimiEntryResponse } from '@mimimi/types';

import { formatDateTime } from '../lib/format.ts';

import { CopyButton } from './CopyButton.tsx';
import { StatsList } from './StatsList.tsx';

interface ResultCardProps {
  entry: MimimiEntryResponse;
  highlight?: boolean;
}

export function ResultCard({ entry, highlight = false }: ResultCardProps) {
  const sharePath = `/m/${entry.shortCode}`;

  return (
    <section className={clsx('card result-card', highlight && 'result-card--highlight')}>
      <header className="result-card__header">
        <div>
          <p className="muted">Generated on {formatDateTime(entry.createdAt)}</p>
          <h2>Ready for mimimi</h2>
        </div>
        <span className="shortcode" aria-label="Short code">
          {entry.shortCode}
        </span>
      </header>

      <p className="result-card__text">{entry.mimimiText}</p>

      <audio className="result-card__audio" controls preload="none" src={entry.audioUrl}>
        <track kind="captions" />
        Your browser does not support audio playback.
      </audio>

      <StatsList stats={entry.stats} durationMs={entry.durationMs} />

      <div className="result-card__actions">
        <CopyButton text={entry.shareUrl} />
        <Link className="button" to={sharePath}>
          Open share page
        </Link>
        <a className="button secondary" href={entry.audioUrl} download>
          Download audio
        </a>
      </div>
    </section>
  );
}
