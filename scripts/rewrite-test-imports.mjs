import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { relative, dirname, join } from 'node:path';
const targets = {
  '@parcel-panic/engine': 'engine/src/index.js',
  '@parcel-panic/engine/browser': 'engine/src/browser/index.js',
  '@parcel-panic/game': 'game/src/index.js',
};
export function rewrite(root) {
  function walk(dir) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const file = join(dir, e.name);
      if (e.isDirectory()) walk(file);
      else if (e.name.endsWith('.js')) {
        let code = readFileSync(file, 'utf8');
        for (const [pkg, target] of Object.entries(targets)) {
          let spec = relative(dirname(file), join(root, target)).replaceAll('\\', '/');
          if (!spec.startsWith('.')) spec = './' + spec;
          code = code
            .replaceAll("'" + pkg + "'", "'" + spec + "'")
            .replaceAll('"' + pkg + '"', '"' + spec + '"');
        }
        writeFileSync(file, code);
      }
    }
  }
  walk(root);
}
