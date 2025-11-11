import type { TransformStats } from '@mimimi/core';

import { formatDuration, formatPercentage } from '../lib/format.ts';

interface StatsListProps {
  stats: TransformStats;
  durationMs?: number;
}

export function StatsList({ stats, durationMs }: StatsListProps) {
  return (
    <dl className="stats-grid">
      <div>
        <dt>Replacements</dt>
        <dd>{stats.replacements}</dd>
      </div>
      <div>
        <dt>Intensity</dt>
        <dd>{formatPercentage(stats.replacementRatio)}</dd>
      </div>
      {typeof durationMs === 'number' && durationMs > 0 && (
        <div>
          <dt>Audio length</dt>
          <dd>{formatDuration(durationMs)}</dd>
        </div>
      )}
    </dl>
  );
}
