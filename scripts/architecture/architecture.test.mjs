import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkModules, scanImports } from './graph.mjs';

const check = (modules) => checkModules(new Map(Object.entries(modules))).errors;
const empty = 'export {}';

test('architecture accepts public layer APIs and domain type imports', () => {
  assert.deepEqual(
    check({
      'main.ts': "import './app/setup/bootstrap.js'",
      'app/setup/bootstrap.ts': "import '../providers/sessionController.js'",
      'app/providers/sessionController.ts': "import '../../match/index.js'",
      'app/domain/model.ts': "import type { World } from '../../match/index.js'",
      'match/index.ts': "export { step } from '../game/index.js'",
      'game/index.ts': "export { step } from './step.js'",
      'game/step.ts': "import '../engine/index.js'",
      'engine/index.ts': empty,
    }),
    [],
  );
});

test('architecture rejects reverse imports and private layer paths', () => {
  const errors = check({
    'core/a.ts': "import '../game/index.js'",
    'game/index.ts': empty,
    'app/providers/sessionController.ts': "import '../../match/step.js'",
    'match/step.ts': empty,
    'game/step.ts': empty,
    'app/view/Screen.vue':
      "<script setup lang='ts'>import '../../engine/index.js'</script><template><div /></template>",
    'engine/index.ts': empty,
  });
  assert.equal(errors.length, 3);
  assert.ok(errors.some((error) => error.includes('public index.ts')));
});

test('architecture rejects feature coupling, shared-to-view and controller-to-view imports', () => {
  const errors = check({
    'app/features/a/index.ts': "import '../b/index.js'",
    'app/features/b/index.ts': empty,
    'app/shared/button.ts': "import '../view/screen.js'",
    'app/providers/sessionController.ts': "import '../view/screen.js'",
    'app/view/screen.ts': empty,
  });
  assert.equal(errors.length, 3);
});

test('architecture rejects view access to runtime provider and game values in domain', () => {
  const errors = check({
    'app/view/a.ts': "import '../providers/sessionController.js'",
    'app/providers/sessionController.ts': empty,
    'app/domain/model.ts': "import { createWorld } from '../../game/index.js'",
    'game/index.ts': empty,
  });
  assert.equal(errors.length, 2);
});

test('architecture detects cycles including type-only edges and re-exports', () => {
  const errors = check({
    'game/a.ts': "export type { B } from './b.js'",
    'game/b.ts': "import type { A } from './a.js'",
  });
  assert.equal(errors.length, 1);
  assert.match(errors[0], /dependency cycle/);
});

test('architecture inspects dynamic import, import types and both SFC scripts', () => {
  const scan = scanImports(
    'app/view/Test.vue',
    "<script lang='ts'>import type { A } from './a.js'</script><script setup lang='ts'>type T = import('./b.js').B; void import('./c.js')</script><template><div /></template>",
  );
  assert.deepEqual(scan.errors, []);
  assert.deepEqual(scan.dependencies, [
    { specifier: './a.js', typeOnly: true },
    { specifier: './b.js', typeOnly: true },
    { specifier: './c.js', typeOnly: false },
  ]);
});

test('architecture rejects unresolved imports and dynamic dependencies without literals', () => {
  const errors = check({
    'game/a.ts':
      "import './missing.js'; void import(name); const files = import.meta.glob('./*.ts')",
    'engine/b.ts': "import { ref } from 'vue'",
  });
  assert.equal(errors.length, 4);
});

test('architecture enforces framework-free domain and isolates Trystero', () => {
  const errors = check({
    'app/domain/a.ts': "import { ref } from 'vue'",
    'game/a.ts': "void import('trystero')",
    'core/network/adapters/trystero/a.ts': "void import('trystero')",
  });
  assert.equal(errors.length, 2);
});

test('package imports resolve across roots and browser imports are denied in headless modules', () => {
  assert.deepEqual(
    check({
      'game/src/index.ts': "import { FixedStep } from '@parcel-panic/engine'",
      'engine/src/index.ts': empty,
    }),
    [],
  );
  const errors = check({
    'game/src/index.ts':
      "import '@parcel-panic/engine/browser'; import '../../engine/src/index.js'",
    'engine/src/index.ts': empty,
    'engine/src/browser/index.ts': empty,
  });
  assert.equal(errors.length, 2);
});
