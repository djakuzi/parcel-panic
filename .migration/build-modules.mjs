import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const {readFileSync:read,writeFileSync:write,mkdirSync:mkdir,existsSync:exists,rmSync:rm}=fs;
const get=p=>read(p,'utf8');
const put=(p,s)=>{mkdir(path.dirname(p),{recursive:true});write(p,s.trimEnd()+'\n')};
const json=(p,v)=>put(p,JSON.stringify(v,null,2));
const walk=(dir)=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
const move=(a,b)=>{mkdir(path.dirname(b),{recursive:true});fs.renameSync(a,b)};
const C='apps/client/', S=C+'src/';
const all=walk(S).filter(p=>/\.(ts|vue|css)$/.test(p));
const target=p=>{
  if(p===S+'engine/index.ts'||p===S+'game/index.ts')return null;
  if(p===S+'engine/loop/frameLoop.ts')return 'engine/src/browser/frameLoop.ts';
  if(p.startsWith(S+'engine/'))return p.replace(S+'engine/','engine/src/');
  if(p===S+'config/configs/game.ts')return 'game/src/config/game.ts';
  if(p.startsWith(S+'game/network/'))return p.replace(S+'game/',S+'match/');
  if(p===S+'game/session/authoritative.ts')return S+'match/authority/authoritative.ts';
  if(p===S+'game/session/runtime.ts')return S+'match/runtime/runtime.ts';
  if(p===S+'game/presentation/interpolate.ts')return S+'match/synchronization/interpolate.ts';
  if(p.startsWith(S+'game/presentation/'))return p.replace(S+'game/',S+'match/');
  if(p.startsWith(S+'game/'))return p.replace(S+'game/','game/src/');
  if(p.startsWith(S+'app/domain/session/'))return p.replace(S+'app/domain/session/',S+'match/session/');
  if(p===S+'app/features/matchInput/controls.ts')return S+'match/input/controls.ts';
  if(p===S+'app/providers/sessionController.ts')return S+'match/session/controller.ts';
  return p;
};
const map=new Map(all.map(p=>[p,target(p)]));
const relative=(from,to)=>{let r=path.posix.relative(path.posix.dirname(from),to).replace(/\.ts$/,'.js');return r.startsWith('.')?r:'./'+r};
const pkg='@parcel-panic/';
const packageSpec=(from,to,old)=>{
  if(old===S+'engine/index.ts'){
    if(from.startsWith(S+'match/runtime/'))return pkg+'engine'; // split runtime import below
    if(from.startsWith(S+'match/presentation/'))return pkg+'engine/browser';
    return pkg+'engine';
  }
  if(old===S+'game/index.ts')return from.startsWith(S+'app/')?relative(from,S+'match/index.ts'):pkg+'game';
  if(to?.startsWith('game/src/')&&!from.startsWith('game/src/'))return from.startsWith(S+'app/')?relative(from,S+'match/index.ts'):pkg+'game';
  if(to?.startsWith('engine/src/')&&!from.startsWith('engine/src/'))return pkg+'engine';
  if(to?.startsWith(S+'match/')&&from.startsWith(S+'app/'))return relative(from,S+'match/index.ts');
  return relative(from,to);
};
for(const old of all){
  const dest=map.get(old);
  if(!dest)continue;
  let code=get(old);
  if(/\.(ts|vue)$/.test(old))code=code.replace(/(['"])(\.\.?\/[^'"\n]+)\1/g,(full,q,spec)=>{
    const normalized=path.posix.normalize(path.posix.join(path.posix.dirname(old),spec));
    const key=[normalized,normalized.replace(/\.js$/,'.ts'),normalized+'/index.ts'].find(p=>map.has(p));
    if(!key)return full;
    return q+packageSpec(dest,map.get(key),key)+q;
  });
  if(dest!==old)rm(old);
  put(dest,code);
}
rm(S+'engine',{recursive:true,force:true});rm(S+'game',{recursive:true,force:true});
rm(S+'app/domain/session',{recursive:true,force:true});rm(S+'app/features/matchInput',{recursive:true,force:true});
put('engine/src/index.ts',[
  "export { FixedStep } from './loop/fixedStep.js';",
  "export { integrate, type PhysicsBody } from './physics/body.js';",
  "export { bound, collide, dist } from './physics/collision.js';",
  "export { blendBody } from './interpolation/blendBody.js';"
].join('\n'));
put('engine/src/browser/index.ts',[
  "export { FrameLoop } from './frameLoop.js';",
  "export { Renderer } from '../renderer/renderer.js';",
  "export type { BoxCommand, Color, RenderScene } from '../renderer/types.js';"
].join('\n'));
put('game/src/index.ts',[
  "export { EMPTY_INPUT, type Input, type Player } from './entities/player.js';",
  "export type { Parcel } from './entities/parcel.js';",
  "export type { World } from './world/types.js';",
  "export { createWorld } from './world/createWorld.js';",
  "export { step } from './world/step.js';",
  "export { BOUNDS, TERMINALS } from './scenes/sector07.js';",
  "export * from './config/game.js';"
].join('\n'));
json('engine/package.json',{name:pkg+'engine',version:'0.1.0',private:true,type:'module',exports:{'.':'./src/index.ts','./browser':'./src/browser/index.ts'}});
json('game/package.json',{name:pkg+'game',version:'0.1.0',private:true,type:'module',exports:{'.':'./src/index.ts'},dependencies:{[pkg+'engine']:'file:../engine'}});
let runtime=get(S+'match/runtime/runtime.ts');
runtime=runtime.replace("import { FixedStep, FrameLoop, Renderer } from '@parcel-panic/engine';","import { FixedStep } from '@parcel-panic/engine';\nimport { FrameLoop, Renderer } from '@parcel-panic/engine/browser';");
put(S+'match/runtime/runtime.ts',runtime);
let ctl=get(S+'match/session/controller.ts');
ctl=ctl.replace(/import \{[\s\S]*?\} from '@parcel-panic\/game';/, "import { EMPTY_INPUT, createWorld, type Input, type World } from '@parcel-panic/game';\nimport { createGameRuntime } from '../runtime/runtime.js';\nimport { neutralInput } from '../authority/authoritative.js';\nimport { Network, roomCode, validCode } from '../network/session.js';\nimport type { Message } from '../network/protocol.js';");
ctl=ctl.replace(/import type \{ usePreferencesStore \} from '[^']+';\n/,'').replace(/import type \{ useSessionUiStore \} from '[^']+';\n/,'');
ctl=ctl.replace('ui: ReturnType<typeof useSessionUiStore>,','ui: MatchUi,').replace('preferences: ReturnType<typeof usePreferencesStore>,','preferences: MatchPreferences,');
ctl=ctl.replace(/import type \{ SessionRole, View \} from '[^']+';/,"import type { SessionRole, View, MatchUi, MatchPreferences } from './types.js';");
ctl=ctl.replace('export function createSessionController(','export function createMatch(');
put(S+'match/session/controller.ts',ctl);
put(S+'match/session/types.ts',get(S+'match/session/types.ts')+[
  "",
  "import type { Difficulty } from '@parcel-panic/game';",
  "import type { HudSnapshot } from './hud.js';",
  "export interface MatchUi {",
  "  view: View; role: SessionRole; difficulty: Difficulty; connected: boolean;",
  "  roomCode: string; roomInfo: string; error: string; linkStatus: string;",
  "  hudVisible: boolean; hud: HudSnapshot; result: MatchResult | null;",
  "}",
  "export interface MatchPreferences { settings: { quality: number; sound: boolean }; saveScore(score: number): void; }"
].join('\n'));
// Avoid a type-only cycle: HudSnapshot is declared in types and implemented by projectHud.
let hud=get(S+'match/session/hud.ts');
hud=hud.replace("export type HudSnapshot = ReturnType<typeof projectHud>;",'').replace("import type { SessionRole } from './types.js';","import type { SessionRole, HudSnapshot } from './types.js';").replace('remotePaused: boolean) {','remotePaused: boolean): HudSnapshot {');
put(S+'match/session/hud.ts',hud);
put(S+'match/session/types.ts',get(S+'match/session/types.ts').replace("import type { HudSnapshot } from './hud.js';",[
  "export interface HudSnapshot {",
  "  quota: string; integrity: string; score: string; time: string;",
  "  quotaWidth: string; integrityWidth: string; energyWidth: string;",
  "  playerId: string; held: string; notice: string; event: string;",
  "}"
].join('\n')));
put(S+'match/index.ts',[
  "export { createMatch } from './session/controller.js';",
  "export type { SessionActions } from './session/actions.js';",
  "export type { View, SessionRole, MatchResult, HudSnapshot } from './session/types.js';",
  "export type { Difficulty } from '@parcel-panic/game';"
].join('\n'));
put(S+'app/providers/sessionController.ts',[
  "import { createMatch, type View } from '../../match/index.js';",
  "import type { usePreferencesStore } from '../stores/preferences.js';",
  "import type { useSessionUiStore } from '../stores/sessionUi.js';",
  "export function createSessionController(ui: ReturnType<typeof useSessionUiStore>, preferences: ReturnType<typeof usePreferencesStore>, navigate: (view: View) => void) {",
  "  return createMatch(ui, preferences, navigate);",
  "}"
].join('\n'));
// Restore bootstrap's facade dependency (the file was moved then recreated).
put(S+'app/setup/bootstrap.ts',get(S+'app/setup/bootstrap.ts').replace(/import \{ createSessionController \} from '[^']+';/,"import { createSessionController } from '../providers/sessionController.js';"));
// Match may not depend on App; all moved domain and input contracts are local.
for(const p of walk(S+'match').filter(x=>x.endsWith('.ts'))){
  const s=get(p);
  if(/from ['"][^'"]*app\//.test(s))throw Error('Unexpected Match -> App: '+p);
}
// Tooling: same dependency versions as the already validated client, no broad upgrades.
const client=JSON.parse(get(C+'package.json'));
const dev=client.devDependencies;
const tooling={name:'parcel-panic-tooling',version:'0.1.0',private:true,type:'module',engines:{node:'>=22'},scripts:{
 'lint:client':'eslint apps/client/src && npm run architecture:check',
 'lint:engine':'eslint engine/src','lint:game':'eslint game/src',
 'typecheck:engine':'tsc -p engine/tsconfig.json && tsc -p engine/tsconfig.browser.json',
 'typecheck:game':'tsc -p game/tsconfig.json',
 'format:check:engine':'prettier --check engine','format:check:game':'prettier --check game',
 'architecture:check':'node scripts/architecture/check.mjs',
 'test:architecture':'node --test scripts/architecture/architecture.test.mjs',
 'compile:headless':'node scripts/compile-headless.mjs',
 'test:engine':'npm run compile:headless && node --test engine/tests/*.test.mjs',
 'test:game':'npm run compile:headless && node --test game/tests/*.test.mjs',
 'verify:engine':'npm run typecheck:engine && npm run lint:engine && npm run format:check:engine && npm run test:engine',
 'verify:game':'npm run typecheck:game && npm run lint:game && npm run format:check:game && npm run test:game',
 'verify:client':'npm --prefix apps/client run format:check && npm --prefix apps/client run lint && npm --prefix apps/client run typecheck && npm --prefix apps/client test && npm --prefix apps/client run build && npm --prefix apps/client run build:offline',
 'verify':'npm run verify:engine && npm run verify:game && npm run verify:client'
},devDependencies:{[pkg+'engine']:'file:engine',[pkg+'game']:'file:game',eslint:dev.eslint,'eslint-plugin-vue':dev['eslint-plugin-vue'],prettier:dev.prettier,typescript:dev.typescript,'typescript-eslint':dev['typescript-eslint'],'vue-eslint-parser':dev['vue-eslint-parser'],vue:client.dependencies.vue}};
json('package.json',tooling);
client.dependencies[pkg+'engine']='file:../../engine';client.dependencies[pkg+'game']='file:../../game';
for(const n of ['eslint','eslint-plugin-vue','prettier','typescript-eslint','vue-eslint-parser'])delete dev[n];
client.scripts.lint='npm --prefix ../.. run lint:client';
client.scripts.format=client.scripts.format.replace(' *.mjs','');
client.scripts['format:check']=client.scripts['format:check'].replace(' *.mjs','');
client.scripts['architecture:check']='npm --prefix ../.. run architecture:check';
client.scripts['test:architecture']='npm --prefix ../.. run test:architecture';
json(C+'package.json',client);
let lint=get(C+'eslint.config.mjs').replace("['dist/**', 'dist-standalone/**', 'node_modules/**']","['**/dist/**', '**/dist-standalone/**', '**/node_modules/**', '.headless/**', 'apps/documentation/**']").replaceAll("'src/**/*.vue'","'apps/client/src/**/*.vue'").replaceAll("'src/**/*.ts'","'**/src/**/*.ts'");
put('eslint.config.mjs',lint);rm(C+'eslint.config.mjs');
const fmt=JSON.parse(get(C+'.prettierrc.json'));put('prettier.config.mjs','export default '+JSON.stringify(fmt,null,2)+';');rm(C+'.prettierrc.json');
put('.prettierignore','**/node_modules/\n**/dist/\n**/build/\n**/.docusaurus/\n**/package-lock.json\n.pages-*/\n.headless/');
json('tsconfig.base.json',{compilerOptions:{target:'ES2022',module:'ES2022',moduleResolution:'Bundler',strict:true,noEmit:true,skipLibCheck:true,lib:['ES2022'],types:[],baseUrl:'.',paths:{[pkg+'engine']:['engine/src/index.ts'],[pkg+'engine/browser']:['engine/src/browser/index.ts'],[pkg+'game']:['game/src/index.ts']}}});
json('engine/tsconfig.json',{extends:'../tsconfig.base.json',include:['src/index.ts','src/physics/**/*.ts','src/interpolation/**/*.ts','src/loop/**/*.ts']});
json('engine/tsconfig.browser.json',{extends:'../tsconfig.base.json',compilerOptions:{lib:['ES2022','DOM']},include:['src/browser/**/*.ts','src/renderer/**/*.ts']});
json('game/tsconfig.json',{extends:'../tsconfig.base.json',include:['src/**/*.ts']});
json(C+'tsconfig.json',{extends:'../../tsconfig.base.json',compilerOptions:{lib:['ES2022','DOM']},include:['src/**/*.ts','src/**/*.vue']});
json(C+'tsconfig.tests.json',{extends:'./tsconfig.json',compilerOptions:{noEmit:false,rootDir:'../..',outDir:'dist/src'},include:['../../engine/src/**/*.ts','../../game/src/**/*.ts','src/config/**/*.ts','src/core/**/*.ts','src/match/**/*.ts','src/app/domain/**/*.ts']});
json('tsconfig.headless.tests.json',{extends:'./tsconfig.base.json',compilerOptions:{noEmit:false,rootDir:'.',outDir:'.headless'},include:['engine/src/index.ts','game/src/**/*.ts']});
put('scripts/rewrite-test-imports.mjs',[
"import { readdirSync, readFileSync, writeFileSync } from 'node:fs';",
"import { relative, dirname, join } from 'node:path';",
"const targets = { '@parcel-panic/engine': 'engine/src/index.js', '@parcel-panic/engine/browser': 'engine/src/browser/index.js', '@parcel-panic/game': 'game/src/index.js' };",
"export function rewrite(root) {",
"  function walk(dir) {",
"    for (const e of readdirSync(dir, { withFileTypes: true })) {",
"      const file = join(dir, e.name);",
"      if (e.isDirectory()) walk(file);",
"      else if (e.name.endsWith('.js')) {",
"        let code = readFileSync(file, 'utf8');",
"        for (const [pkg, target] of Object.entries(targets)) {",
"          let spec = relative(dirname(file), join(root, target)).replaceAll('\\\\', '/');",
"          if (!spec.startsWith('.')) spec = './' + spec;",
"          code = code.replaceAll(\"'\" + pkg + \"'\", \"'\" + spec + \"'\").replaceAll('\"' + pkg + '\"', '\"' + spec + '\"');",
"        }",
"        writeFileSync(file, code);",
"      }",
"    }",
"  }",
"  walk(root);",
"}"
].join('\n'));
put('scripts/compile-headless.mjs',[
"import { execFileSync } from 'node:child_process';",
"import { rmSync } from 'node:fs';",
"import { rewrite } from './rewrite-test-imports.mjs';",
"rmSync('.headless', { recursive: true, force: true });",
"execFileSync('tsc', ['-p', 'tsconfig.headless.tests.json'], { stdio: 'inherit', shell: process.platform === 'win32' });",
"rewrite('.headless');"
].join('\n'));
put(C+'scripts/compile-tests.mjs',get(C+'scripts/compile-tests.mjs')+"\nrewrite('dist/src');\n".replace(/^/,""));
put(C+'scripts/compile-tests.mjs',"import { rewrite } from '../../../scripts/rewrite-test-imports.mjs';\n"+get(C+'scripts/compile-tests.mjs'));
let cases=get(C+'tests/cases.mjs').replace(/(['"])\.\.\/dist\/src\/([^'"]+)\1/g,(m,q,p)=>{
 const old=S+p.replace(/\.js$/,'.ts');const t=map.get(old);if(!t)throw Error('test source not mapped: '+p);return q+'../dist/src/'+t.replace(/\.ts$/,'.js')+q;
});
put(C+'tests/cases.mjs',cases);
put('engine/tests/headless.test.mjs',[
"import assert from 'node:assert/strict';",
"import { test } from 'node:test';",
"import { FixedStep, integrate, collide } from '../../.headless/engine/src/index.js';",
"test('headless engine integrates and collides without DOM', () => {",
"  assert.equal(typeof globalThis.document, 'undefined');",
"  const a = { x: 0, z: 0, vx: 1, vz: 0 };",
"  const b = { x: 1, z: 0, vx: 0, vz: 0 };",
"  const clock = new FixedStep(0.25);",
"  clock.advance(0.5, () => integrate(a, 0.25));",
"  assert.equal(a.x, 0.5);",
"  collide(a, b, 0.5, 0.5, 1, 1);",
"  assert.ok(Number.isFinite(a.x) && b.x > a.x);",
"});"
].join('\n'));
put('game/tests/headless.test.mjs',[
"import assert from 'node:assert/strict';",
"import { test } from 'node:test';",
"import { createWorld, step, EMPTY_INPUT, DT } from '../../.headless/game/src/index.js';",
"test('seeded headless matches reproduce complete state and terminate', () => {",
"  assert.equal(typeof globalThis.document, 'undefined');",
"  const a = createWorld(2, 'rookie', 42), b = createWorld(2, 'rookie', 42);",
"  for (let i = 0; i < 7500; i++) { step(a, [EMPTY_INPUT, EMPTY_INPUT], DT); step(b, [EMPTY_INPUT, EMPTY_INPUT], DT); }",
"  assert.deepEqual(a, b);",
"  assert.notEqual(a.status, 'running');",
"  assert.ok(Number.isFinite(a.score));",
"});"
].join('\n'));
put('.gitignore',get('.gitignore')+'\n.headless/\n');
