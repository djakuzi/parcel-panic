import { readFileSync, writeFileSync } from 'node:fs';
const read = (p) => readFileSync(p, 'utf8');
const code = ['world', 'protocol', 'renderer', 'network', 'main']
  .map((n) =>
    read(`dist/src/${n}.js`)
      .replace(/^import\s+[\s\S]*?;\r?\n/gm, '')
      .replace(/^export\s+(?=(const|function|class)\b)/gm, '')
      .replace("import('trystero')", "import('https://esm.sh/trystero@0.27.0')"),
  )
  .join('\n');
const html = read('index.html')
  .replace(
    /<link\s+rel="stylesheet"\s+href="\.\/style\.css"\s*\/?>/,
    `<style>${read('style.css')}</style>`,
  )
  .replace(
    '<script type="module" src="./src/main.ts"></script>',
    `<script type="module">\n${code}\n</script>`,
  );
writeFileSync('dist/standalone.html', html);
