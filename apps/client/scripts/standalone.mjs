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
  'config/configs/game',
  'config/configs/network',
  'game/scenes/sector07',
  'game/entities/player',
  'game/entities/parcel',
  'game/world/helpers',
  'game/systems/spawn',
  'game/world/createWorld',
  'game/mechanics/grab',
  'game/mechanics/dash',
  'game/mechanics/stabilize',
  'game/systems/players',
  'game/systems/parcels',
  'game/systems/collisions',
  'game/systems/delivery',
  'game/systems/match',
  'game/world/step',
  'game/presentation/interpolate',
  'game/session/authoritative',
  'game/network/protocol',
  'engine/renderer/renderer',
  'game/presentation/scene',
  'game/network/session',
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
