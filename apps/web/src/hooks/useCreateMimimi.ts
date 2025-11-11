import { useMutation } from '@tanstack/react-query';
import type { CreateMimimiRequest, MimimiEntryResponse } from '@mimimi/types';

import { createMimimi } from '../api/mimimi.ts';

export const useCreateMimimi = () =>
  useMutation<MimimiEntryResponse, Error, CreateMimimiRequest>({
    mutationFn: createMimimi,
  });
