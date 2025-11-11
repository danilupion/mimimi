import { useQuery } from '@tanstack/react-query';
import type { MimimiEntryResponse } from '@mimimi/types';

import { fetchMimimi } from '../api/mimimi.ts';

export const useMimimiEntry = (code: string, enabled = true) =>
  useQuery<MimimiEntryResponse, Error>({
    queryKey: ['mimimi', code],
    queryFn: () => fetchMimimi(code),
    enabled: enabled && Boolean(code),
    retry: false,
  });
