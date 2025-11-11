import { get, post, withJsonBody } from '@slango/ristretto/abortable';
import type { CreateMimimiRequest, MimimiEntryResponse } from '@mimimi/types';

const apiBase = (import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? '') as string;
const buildPath = (suffix = '') => `${apiBase}/api/mimimi${suffix}`;

const createEndpoint = post<MimimiEntryResponse>(buildPath());
const getEndpoint = (code: string) => get<MimimiEntryResponse>(buildPath(`/${code}`));

export const createMimimi = (payload: CreateMimimiRequest) =>
  withJsonBody<CreateMimimiRequest>(payload)(createEndpoint)();

export const fetchMimimi = (code: string) => {
  const normalized = code.trim().toUpperCase();
  return getEndpoint(normalized)();
};
