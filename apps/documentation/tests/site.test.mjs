import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const html = (route) => readFileSync('build/' + route + 'index.html', 'utf8');
test('documentation routes are generated from original markdown', () => {
  for (const route of [
    '', 'client/', 'client/architecture/', 'client/architecture/rules/dependencies/',
    'client/game/sections/game-mechanics/', 'engine/', 'client/architecture/sections/match-flow/', 'code/', 'agents/game/', 'agents/engine/', 'client/projectState/sections/project-state/',
    'workflow/sections/decisions/', 'agents/general/', 'agents/client/',
    'agents/documentation/', 'documentation/', 'about/', 'changelog/',
  ]) {
    assert.ok(html(route).includes('Parcel Panic'), route);
  }
});
test('production base URL and local assets are present', () => {
  const page = html('');
  assert.match(page, /\/parcel-panic\/docs\/(?:development\/)?assets\//);
  assert.ok(existsSync('build/img/favicon.svg'));
  assert.ok(existsSync('build/404.html'));
});
test('local search index is generated', () => {
  assert.ok(readdirSync('build').some((name) => /^search-index.*\.json$/.test(name)));
});

test('document manifest includes source and branch-specific routes',()=>{const m=JSON.parse(readFileSync('build/pp-documents.json','utf8')); assert.ok(m.documents['engine/AGENTS'].text.includes('Engine')); assert.ok(m.documents['docs/game/sections/game-flow'].route.includes('/game/sections/game-flow/')); assert.ok(m.revision);});
