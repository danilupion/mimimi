#!/usr/bin/env node
// Downloads the models of the voices enabled in voices.json into VOICES_DIR (default: .data/voices, in the
// repository), checking each against its checksum. Files already there and right are left alone.
//
// No dependencies and no TypeScript: the image runs it on its own, in a layer that changes only with voices.json.
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const dir = process.env.VOICES_DIR || here('../../../.data/voices');
const { source, voices, models } = JSON.parse(await readFile(here('../voices.json'), 'utf8'));

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

const fetchFile = async (url, file, expected) => {
  const path = join(dir, file);
  const present = await readFile(path).catch(() => undefined);
  if (present && sha256(present) === expected) {
    console.log(`${file}: already here`);
    return;
  }
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url}: HTTP ${response.status}`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  const actual = sha256(bytes);
  if (actual !== expected) {
    throw new Error(`${file}: its SHA-256 is ${actual}, not voices.json's ${expected}`);
  }
  // In place only once whole.
  await writeFile(`${path}.partial`, bytes);
  await rename(`${path}.partial`, path);
  console.log(`${file}: ${(bytes.length / 1e6).toFixed(0)} MB`);
};

await mkdir(dir, { recursive: true });
const wanted = new Set(voices.filter((voice) => voice.enabled).map((voice) => voice.model));
await Promise.all(
  [...wanted].flatMap((name) => {
    const model = models[name];
    if (!model) {
      throw new Error(`voices.json has no model called ${name}`);
    }
    const url = `${source}/${model.path}/${name}.onnx`;
    return [
      fetchFile(url, `${name}.onnx`, model.sha256),
      fetchFile(`${url}.json`, `${name}.onnx.json`, model.configSha256),
    ];
  }),
);
