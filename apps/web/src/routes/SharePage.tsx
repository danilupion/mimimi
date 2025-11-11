import { Link, useParams } from 'react-router-dom';

import { ResultCard } from '../components/ResultCard.tsx';
import { useMimimiEntry } from '../hooks/useMimimiEntry.ts';

export function SharePage() {
  const { code = '' } = useParams();
  const normalizedCode = code.toUpperCase();
  const { data, error, isPending } = useMimimiEntry(normalizedCode, Boolean(code));

  return (
    <section className="panel">
      <div className="panel__intro">
        <h1>Mimimi code {normalizedCode}</h1>
        <p className="muted">Listen, share, or spin up your own mimimi remix.</p>
      </div>

      {isPending && <div className="card hint-card">Loading…</div>}
      {error && (
        <div className="alert alert--error" role="status">
          {error instanceof Error ? error.message : 'Unable to load this mimimi'}
        </div>
      )}

      {data && <ResultCard entry={data} />}

      <div className="button-row">
        <Link className="button secondary" to="/">
          Create your own
        </Link>
      </div>
    </section>
  );
}
