import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { build } from 'vite';

const outDir = 'dist-yandex';
const result = await build({ mode: 'yandex', build: { outDir } });
// Берём только файлы текущей сборки, даже если на диске остались старые версии.
const files = result.output.map(file => file.fileName);
for (const entry of readdirSync('public', { recursive: true, withFileTypes: true })) {
  if (entry.isFile()) files.push(relative('public', join(entry.parentPath, entry.name)).replaceAll(sep, '/'));
}
execFileSync('tar', ['-a', '-cf', 'beat-mice-yandex.zip', '-C', outDir, ...files]);
