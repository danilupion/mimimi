const durationFormatter = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const percentageFormatter = new Intl.NumberFormat(undefined, {
  style: 'percent',
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const formatDuration = (ms: number): string => {
  if (!Number.isFinite(ms) || ms <= 0) {
    return '0.0s';
  }
  return `${durationFormatter.format(ms / 1000)}s`;
};

export const formatPercentage = (value: number): string => {
  if (!Number.isFinite(value) || value <= 0) {
    return '0%';
  }
  return percentageFormatter.format(value);
};

export const formatDateTime = (isoDate: string): string => {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'just now';
  }
  return dateFormatter.format(date);
};
