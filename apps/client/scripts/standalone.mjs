import { readFileSync, writeFileSync } from 'node:fs';
const read = (p) => readFileSync(p, 'utf8');
const code = [
  'core/dom/index',
  'core/input/keyboard',
  'core/platform/tool/audio/index',
  'core/platform/tool/clipboard/index',
  'core/platform/tool/storage/index',
  'core/network/adapters/trystero/index',
  'engine/physics/body',
  'engine/physics/collision',
  'engine/interpolation/blendBody',
  'engine/loop/fixedStep',
  'engine/loop/frameLoop',
  'world',
  'protocol',
  'engine/renderer/renderer',
  'game/presentation/scene',
  'network',
  'main',
]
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
