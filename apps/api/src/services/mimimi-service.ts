import { randomUUID } from 'node:crypto';
import { join } from 'node:path';

import { SUPPORTED_LANGUAGES, type MimimiLanguage, transformPhrase } from '@mimimi/core';
import type { CreateMimimiRequest } from '@mimimi/types';
import { customAlphabet } from 'nanoid';

import type { AudioRenderer } from '../audio/index.js';
import { NotFoundError, ValidationError } from '../errors.js';
import type { MimimiRecord, MimimiRepository } from '../storage/mimimi-repository.js';

const CODE_ALPHABET = '346789BCDFGHJKLMNPQRSTVWXYZ';
const nanoid = customAlphabet(CODE_ALPHABET, 6);
const MAX_CHARACTERS = 320;

export type CreateMimimiPayload = CreateMimimiRequest;

interface ServiceDeps {
  repository: MimimiRepository;
  audioRenderer: AudioRenderer;
  audioDir: string;
}

export class MimimiService {
  constructor(private readonly deps: ServiceDeps) {}

  async createEntry(payload: CreateMimimiPayload): Promise<MimimiRecord> {
    const sanitized = payload.text?.trim();

    if (!sanitized) {
      throw new ValidationError('Phrase cannot be empty');
    }

    if (sanitized.length > MAX_CHARACTERS) {
      throw new ValidationError(`Phrase is too long (max ${MAX_CHARACTERS} characters)`);
    }

    const transformation = transformPhrase(sanitized, { language: payload.language });
    const shortCode = await this.nextCode();
    const audioFilename = `${shortCode}.wav`;

    const renderResult = await this.deps.audioRenderer.render({
      text: transformation.transformed,
      language: transformation.language,
      voice: SUPPORTED_LANGUAGES[transformation.language].preferredVoice,
      tokens: transformation.tokens,
      outputPath: join(this.deps.audioDir, audioFilename),
    });

    return this.deps.repository.create({
      id: randomUUID(),
      shortCode,
      language: transformation.language,
      originalText: transformation.original,
      transformedText: transformation.transformed,
      stats: transformation.stats,
      audioFilename,
      durationMs: renderResult.durationMs,
      createdAt: new Date().toISOString(),
    });
  }

  async getByCode(code: string): Promise<MimimiRecord> {
    const entry = this.deps.repository.findByCode(code);
    if (!entry) {
      throw new NotFoundError('Mimimi not found');
    }
    return entry;
  }

  private async nextCode(): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = nanoid();
      if (!this.deps.repository.existsByShortCode(code)) {
        return code;
      }
    }

    return randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
  }
}
