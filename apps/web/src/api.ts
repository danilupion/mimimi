import type { Language } from '@mimimi/domain/languages';

export interface Voice {
  id: string;
  name: string;
  language: Language;
}

export interface Creation {
  id: string;
  text: string;
  language: Language;
  voice: string;
  durationMs: number;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

const request = async <T>(path: string, body?: unknown): Promise<T> => {
  const response = await fetch(
    path,
    body === undefined
      ? {}
      : {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        },
  );
  if (!response.ok) {
    const { error } = (await response.json().catch(() => ({}))) as { error?: string };
    throw new ApiError(response.status, error ?? 'unexpected');
  }
  return (await response.json()) as T;
};

export const audioUrl = (id: string): string => `/api/creations/${id}/audio.mp3`;

export const api = {
  voices: () => request<Voice[]>('/api/voices'),
  create: (text: string, language: Language, voice: string | undefined) =>
    request<{ id: string }>('/api/creations', { text, language, voice }),
  creation: (id: string) => request<Creation>(`/api/creations/${id}`),
};
