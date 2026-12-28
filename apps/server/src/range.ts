/**
 * One byte range of a file, from a Range header: Safari plays no audio from a server that can't serve ranges.
 * Undefined: no range asked for (or several, which may be ignored), send it whole. Null: it can't be satisfied.
 */
export const byteRange = (
  header: string | undefined,
  size: number,
): { start: number; end: number } | null | undefined => {
  const match = /^bytes=(\d*)-(\d*)$/u.exec(header ?? '');
  const [, from = '', to = ''] = match ?? [];
  if (!match || (from === '' && to === '')) {
    return undefined;
  }
  // `-500` is the last 500 bytes; `500-` everything from there.
  const start = from === '' ? Math.max(0, size - Number(to)) : Number(from);
  const end = from === '' || to === '' ? size - 1 : Math.min(Number(to), size - 1);
  return start > end || start >= size ? null : { start, end };
};
