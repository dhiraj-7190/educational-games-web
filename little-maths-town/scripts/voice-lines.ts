import { writeFileSync, mkdirSync } from 'node:fs';
import { allLines } from '../src/content/lines';
import { voiceFile } from '../src/core/voiceKey';

const lines = allLines();
mkdirSync('scripts/out', { recursive: true });
writeFileSync('scripts/out/lines.json', JSON.stringify(lines.map((text) => ({ text, file: voiceFile(text) })), null, 1));
console.log(`${lines.length} voice lines written to scripts/out/lines.json`);
