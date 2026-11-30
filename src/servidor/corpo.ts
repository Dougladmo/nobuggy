import 'server-only';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const corpoDaHome = () => readFileSync(join(process.cwd(), 'src/home/corpo.html'), 'utf8');

export const pecasDoChat = () => corpoDaHome().match(/<svg width="0"[\s\S]*?<\/template>/)?.[0] ?? '';
