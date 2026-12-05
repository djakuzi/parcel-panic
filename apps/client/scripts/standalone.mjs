import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'vite';

const temporary = 'dist-standalone';
try {
  await build({
    build: {
      outDir: temporary,
      emptyOutDir: true,
      cssCodeSplit: false,
      assetsInlineLimit: 100000000,
      rollupOptions: { output: { inlineDynamicImports: true } },
    },
  });
  let html = readFileSync(resolve(temporary, 'index.html'), 'utf8');
  let scripts = 0;
  html = html.replace(
    /<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g,
    (_, src) => {
      const code = readFileSync(resolve(temporary, src), 'utf8');
      execFileSync(process.execPath, ['--input-type=module', '--check'], { input: code });
      scripts++;
      return '<script type="module">' + code.replace(/<\/script/gi, '<\\/script') + '</script>';
    },
  );
  html = html.replace(
    /<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/g,
    (_, href) => '<style>' + readFileSync(resolve(temporary, href), 'utf8') + '</style>',
  );
  if (scripts !== 1 || /<script\b[^>]*\bsrc=|<link\b[^>]*\brel="stylesheet"/i.test(html)) {
    throw Error('Standalone must contain one inline module and no external stylesheet.');
  }
  mkdirSync('dist', { recursive: true });
  writeFileSync('dist/standalone.html', html);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
