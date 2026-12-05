import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const html = (route) => readFileSync('build/' + route + 'index.html', 'utf8');
test('documentation routes are generated from original markdown', () => {
  for (const route of [
    '', 'client/', 'client/architecture/', 'client/architecture/rules/dependencies/',
    'client/game/sections/game-mechanics/', 'client/projectState/sections/project-state/',
    'workflow/sections/decisions/', 'agents/general/', 'agents/client/',
    'agents/documentation/', 'documentation/', 'about/', 'changelog/',
  ]) {
    assert.ok(html(route).includes('Parcel Panic'), route);
  }
});
test('production base URL and local assets are present', () => {
  const page = html('');
  assert.match(page, /\/parcel-panic\/docs\/assets\//);
  assert.ok(existsSync('build/img/favicon.svg'));
  assert.ok(existsSync('build/404.html'));
});
test('local search index is generated', () => {
  assert.ok(readdirSync('build').some((name) => /^search-index.*\.json$/.test(name)));
});
