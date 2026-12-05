import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const root = fileURLToPath(new URL('../../', import.meta.url));
const pluginDir = '.ai-core/client';
const skillsDir = pluginDir + '/skills';
const plugin = 'parcel-panic-client';
const market = 'parcel-panic-local';
const expected = [
  'game-architecture',
  'game-design',
  'game-networking',
  'game-physics',
  'game-rendering',
  'ui-animation',
  'ui-ux-design',
  'visual-review',
];

const read = (path) => readFileSync(resolve(root, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const skills = () =>
  readdirSync(resolve(root, skillsDir), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

function checkPath(path) {
  const target = resolve(root, path);
  const rel = relative(root, target);
  assert.ok(rel !== '..' && !rel.startsWith('..' + sep), 'path escapes repository: ' + path);
  assert.ok(existsSync(target), 'missing reference: ' + path);
}

test('Claude and Codex manifests agree on identity and version', () => {
  const claude = json(pluginDir + '/.claude-plugin/plugin.json');
  const codex = json(pluginDir + '/.codex-plugin/plugin.json');
  assert.equal(claude.name, plugin);
  assert.equal(codex.name, plugin);
  assert.match(claude.version, /^\d+\.\d+\.\d+$/);
  assert.equal(codex.version, claude.version);
  assert.equal(codex.skills, './skills/');
  assert.equal(codex.interface.displayName, 'Parcel Panic Client Skills');
  assert.ok(claude.description && codex.description);
  assert.equal(claude.description, codex.description);
});

test('local marketplaces resolve to the same client plugin', () => {
  const claude = json('.ai-core/.claude-plugin/marketplace.json');
  const codex = json('.agents/plugins/marketplace.json');
  assert.equal(claude.name, market);
  assert.equal(codex.name, market);
  assert.equal(claude.plugins.length, 1);
  assert.equal(codex.plugins.length, 1);
  assert.equal(claude.plugins[0].name, plugin);
  assert.equal(codex.plugins[0].name, plugin);
  assert.equal(resolve(root, '.ai-core', claude.plugins[0].source), resolve(root, pluginDir));
  assert.equal(codex.plugins[0].source.source, 'local');
  assert.equal(resolve(root, codex.plugins[0].source.path), resolve(root, pluginDir));
  checkPath(pluginDir + '/.claude-plugin/plugin.json');
  checkPath(pluginDir + '/.codex-plugin/plugin.json');
});

test('application settings refer to the local plugin', () => {
  const claude = json('apps/client/.claude/settings.json');
  const source = claude.extraKnownMarketplaces[market].source;
  assert.equal(source.source, 'directory');
  assert.equal(resolve(root, source.path), resolve(root, '.ai-core'));
  assert.equal(claude.enabledPlugins[plugin + '@' + market], true);
  const codex = read('apps/client/.codex/config.toml');
  assert.ok(codex.includes('[plugins."' + plugin + '@' + market + '"]'));
  assert.match(codex, /^enabled = true$/m);
});

test('all eight skills have valid names, descriptions and substantive sections', () => {
  assert.deepEqual(skills(), expected);
  const descriptions = new Set();
  for (const name of skills()) {
    const path = skillsDir + '/' + name + '/SKILL.md';
    const text = read(path);
    const frontmatter = text.match(/^---\r?\nname: ([a-z][a-z0-9-]*)\r?\ndescription: >-\r?\n  (.+)\r?\n---\r?\n/);
    assert.ok(frontmatter, 'invalid frontmatter: ' + path);
    assert.equal(frontmatter[1], name);
    assert.ok(frontmatter[2].length >= 30 && frontmatter[2].length <= 1024);
    assert.ok(!descriptions.has(frontmatter[2]), 'duplicate description');
    descriptions.add(frontmatter[2]);
    for (const section of ['## Источники', '## Порядок работы', '## Проверка результата', '## Связанные skills']) {
      assert.ok(text.includes(section), 'missing section in ' + name + ': ' + section);
    }
    assert.ok(text.length >= 1000);
    assert.ok(statSync(resolve(root, path)).isFile());
  }
});

test('all referenced repository paths and related skills exist', () => {
  const names = new Set(skills());
  for (const name of names) {
    const text = read(skillsDir + '/' + name + '/SKILL.md');
    const references = [...text.matchAll(/`((?:docs\/|apps\/client\/|AGENTS\.md)[^`]*)`/g)];
    assert.ok(references.length >= 5, 'insufficient project references: ' + name);
    for (const match of references) checkPath(match[1]);
    const related = text.split('## Связанные skills')[1];
    const links = [...related.matchAll(/^- ([a-z][a-z0-9-]*) — /gm)];
    assert.ok(links.length > 0);
    for (const link of links) {
      assert.ok(names.has(link[1]), 'unknown related skill: ' + link[1]);
      assert.notEqual(link[1], name);
    }
  }
});

test('agent documentation and sidebar list all skills and their rules', () => {
  const agents = read('apps/client/AGENTS.md');
  const docs = read('docs/agents/sections/client-skills.md');
  for (const name of skills()) {
    assert.ok(agents.includes('|' + ' `' + name + '` |') || agents.includes('`' + name + '`'));
    assert.ok(docs.includes('| `' + name + '` |'));
  }
  checkPath('docs/agents/rules/skills.md');
  const sidebar = read('apps/documentation/sidebars.ts');
  assert.ok(sidebar.includes('docs/agents/rules/skills'));
  assert.ok(sidebar.includes('docs/agents/sections/client-skills'));
});
