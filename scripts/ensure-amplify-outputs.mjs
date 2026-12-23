import { existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const outputsPath = resolve(process.cwd(), 'amplify_outputs.json');

if (!existsSync(outputsPath)) {
  const placeholder = {
    version: '1.3',
  };
  writeFileSync(outputsPath, `${JSON.stringify(placeholder, null, 2)}\n`, 'utf8');
  console.log('[ensure-outputs] Created placeholder amplify_outputs.json for local/CI build.');
} else {
  console.log('[ensure-outputs] Existing amplify_outputs.json detected; leaving untouched.');
}
