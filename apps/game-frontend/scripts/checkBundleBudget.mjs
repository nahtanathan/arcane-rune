import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST_ASSETS_DIR = join(process.cwd(), 'dist', 'assets');
const JS_BUDGET_BYTES = 700 * 1024;

function collectJsBytes(directory) {
  let total = 0;
  const entries = readdirSync(directory, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      total += collectJsBytes(fullPath);
      continue;
    }
    if (entry.isFile() && entry.name.endsWith('.js')) {
      total += statSync(fullPath).size;
    }
  }
  return total;
}

const totalJsBytes = collectJsBytes(DIST_ASSETS_DIR);
if (totalJsBytes > JS_BUDGET_BYTES) {
  // eslint-disable-next-line no-console
  console.error(
    `Bundle budget exceeded: ${(totalJsBytes / 1024).toFixed(1)}KB > ${(JS_BUDGET_BYTES / 1024).toFixed(1)}KB`,
  );
  process.exit(1);
}

// eslint-disable-next-line no-console
console.log(`Bundle budget OK: ${(totalJsBytes / 1024).toFixed(1)}KB`);
