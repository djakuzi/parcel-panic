import fs from 'node:fs';
import path from 'node:path';
const get=p=>fs.readFileSync(p,'utf8'),put=(p,s)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s.trimEnd()+'\n')};
const W='.github/workflows/';
const expression=s=>'$\x7b\x7b '+s+' \x7d\x7d';
const e=expression;
function header(name,inputs=''){return 'name: '+name+'\non:\n  workflow_call:\n'+(inputs?'    inputs:\n'+inputs:'')+'  workflow_dispatch:\npermissions:\n  contents: read\n';}
const refInput="      source_ref:\n        type: string\n        default: ''\n";
const node='      - uses: actions/setup-node@v4\n        with:\n          node-version: 22\n';
const checkout='      - uses: actions/checkout@v4\n        with:\n          persist-credentials: false\n          ref: '+e("inputs.source_ref || github.sha")+'\n';
for(const role of ['engine','game']){
 put(W+role+'-verify.yml',header(role[0].toUpperCase()+role.slice(1)+' / Verify',refInput)+'jobs:\n  verify:\n    runs-on: ubuntu-24.04\n    timeout-minutes: 12\n    steps:\n'+checkout+node+'          cache: npm\n          cache-dependency-path: package-lock.json\n      - run: npm ci --no-audit --no-fund\n      - run: npm run verify:'+role+'\n');
}
for(const name of ['client-verify','client-p2p','ai-verify']){
 let c=get(W+name+'.yml');
 c=c.replace(/on:\n[\s\S]*?permissions:/,'on:\n  workflow_call:\n    inputs:\n'+refInput+'  workflow_dispatch:\npermissions:');
 c=c.replace("          persist-credentials: false\n","          persist-credentials: false\n          ref: "+e("inputs.source_ref || github.sha")+"\n");
 if(name!=='ai-verify'){
  c=c.replace('cache-dependency-path: apps/client/package-lock.json','cache-dependency-path: |\n            package-lock.json\n            apps/client/package-lock.json');
  c=c.replace('      - run: npm ci --no-audit --no-fund','      - run: npm ci --no-audit --no-fund\n        working-directory: .\n      - run: npm ci --no-audit --no-fund');
  if(name==='client-verify')c=c.replace('      source_ref:\n','      artifact_name:\n        type: string\n        default: client-dist\n      source_ref:\n').replace('name: client-dist\n','name: '+e("inputs.artifact_name || 'client-dist'")+'\n');
 }
 put(W+name+'.yml',c);
}
put(W+'documentation-verify.yml',header('Documentation / Verify',refInput+'      variant:\n        type: string\n        default: main\n')+
'jobs:\n  verify:\n    runs-on: ubuntu-24.04\n    timeout-minutes: 20\n    defaults:\n      run:\n        working-directory: apps/documentation\n    steps:\n'+checkout.replace('          persist-credentials: false','          persist-credentials: false\n          fetch-depth: 0')+node+
'          cache: npm\n          cache-dependency-path: apps/documentation/package-lock.json\n      - run: npm ci --no-audit --no-fund\n      - run: npm run typecheck\n      - run: npm run build\n        env:\n          DOCS_VARIANT: '+e("inputs.variant || 'main'")+'\n          DOCS_SOURCE_REF: '+e("inputs.variant || 'main'")+'\n      - run: npm run test:site\n      - uses: actions/upload-artifact@v4\n        with:\n          name: documentation-'+e("inputs.variant || 'main'")+'\n          path: apps/documentation/build\n          if-no-files-found: error\n          retention-days: 7\n');
put(W+'pages-deploy.yml',[
'name: Pages / Verify and deploy','on:','  push:','    branches: [main, development]','  pull_request:','  workflow_dispatch:','permissions:','  contents: read','concurrency:','  group: '+e("github.event_name == 'pull_request' && format('pages-pr-{0}', github.event.pull_request.number) || (github.ref == 'refs/heads/main' || github.ref == 'refs/heads/development') && 'pages-publication' || github.ref"),'  cancel-in-progress: '+e("github.event_name == 'pull_request'"),
'jobs:',
'  resolve:','    runs-on: ubuntu-24.04','    outputs:','      stable: '+e('steps.refs.outputs.stable'),'      development: '+e('steps.refs.outputs.development'),'      candidate: '+e('steps.refs.outputs.candidate'),
'    steps:','      - uses: actions/checkout@v4','        with:','          persist-credentials: false','          fetch-depth: 0','      - id: refs','        shell: bash','        env:','          EVENT: '+e('github.event_name'),'          REF: '+e('github.ref'),'          SHA: '+e('github.sha'),'        run: |','          stable="$SHA"; development="$SHA"','          if [[ "$EVENT" != pull_request && "$REF" == refs/heads/main ]]; then development=$(git rev-parse origin/development); fi','          if [[ "$EVENT" != pull_request && "$REF" == refs/heads/development ]]; then stable=$(git rev-parse origin/main); fi','          echo "stable=$stable" >> "$GITHUB_OUTPUT"','          echo "development=$development" >> "$GITHUB_OUTPUT"','          echo "candidate=$SHA" >> "$GITHUB_OUTPUT"',
'  engine:','    uses: ./.github/workflows/engine-verify.yml',
'  game:','    uses: ./.github/workflows/game-verify.yml',
'  ai:','    uses: ./.github/workflows/ai-verify.yml',
'  client:','    needs: resolve','    uses: ./.github/workflows/client-verify.yml','    with:','      source_ref: '+e('needs.resolve.outputs.stable'),
'  p2p:','    needs: [resolve, client]','    uses: ./.github/workflows/client-p2p.yml','    with:','      source_ref: '+e('needs.resolve.outputs.stable'),
'  candidate-client:','    needs: resolve','    if: needs.resolve.outputs.candidate != needs.resolve.outputs.stable','    uses: ./.github/workflows/client-verify.yml','    with:','      source_ref: '+e('needs.resolve.outputs.candidate'),'      artifact_name: candidate-client-dist',
'  candidate-p2p:','    needs: [resolve, candidate-client]','    if: needs.resolve.outputs.candidate != needs.resolve.outputs.stable','    uses: ./.github/workflows/client-p2p.yml','    with:','      source_ref: '+e('needs.resolve.outputs.candidate'),
'  documentation:','    needs: resolve','    uses: ./.github/workflows/documentation-verify.yml','    with:','      source_ref: '+e('needs.resolve.outputs.stable'),'      variant: main',
'  documentation-development:','    needs: resolve','    uses: ./.github/workflows/documentation-verify.yml','    with:','      source_ref: '+e('needs.resolve.outputs.development'),'      variant: development',
'  assemble:','    needs: [engine, game, ai, client, p2p, candidate-client, candidate-p2p, documentation, documentation-development]',
'    if: '+e("!cancelled() && needs.engine.result == 'success' && needs.game.result == 'success' && needs.ai.result == 'success' && needs.client.result == 'success' && needs.p2p.result == 'success' && (needs.candidate-client.result == 'success' || needs.candidate-client.result == 'skipped') && (needs.candidate-p2p.result == 'success' || needs.candidate-p2p.result == 'skipped') && needs.documentation.result == 'success' && needs.documentation-development.result == 'success'"),
'    runs-on: ubuntu-24.04','    timeout-minutes: 12','    steps:','      - uses: actions/checkout@v4','        with:','          persist-credentials: false','      - uses: actions/setup-node@v4','        with:','          node-version: 22',
...['client-dist:client','documentation-main:documentation','documentation-development:development'].flatMap(s=>{const [name,dir]=s.split(':');return ['      - uses: actions/download-artifact@v4','        with:','          name: '+name,'          path: .pages-input/'+dir]}),
'      - run: node --test .github/tests/pages.test.mjs',
'      - run: node .github/scripts/assemble-pages.mjs .pages-input/client .pages-input/documentation .pages-output .pages-input/development',
'      - uses: actions/upload-artifact@v4','        with:','          name: pages-preview','          path: .pages-output','          include-hidden-files: true','          if-no-files-found: error','          retention-days: 7',
'      - uses: actions/upload-pages-artifact@v3','        if: github.event_name != \'pull_request\' && (github.ref == \'refs/heads/main\' || github.ref == \'refs/heads/development\')','        with:','          path: .pages-output',
'  smoke:','    name: Production browser smoke','    needs: assemble','    runs-on: ubuntu-24.04','    timeout-minutes: 15','    steps:','      - uses: actions/checkout@v4','        with:','          persist-credentials: false','      - uses: actions/setup-node@v4','        with:','          node-version: 22','          cache: npm','          cache-dependency-path: |','            package-lock.json','            apps/client/package-lock.json','      - uses: actions/download-artifact@v4','        with:','          name: pages-preview','          path: .pages-output','      - run: npm ci --no-audit --no-fund','      - run: npm ci --no-audit --no-fund','        working-directory: apps/client','      - run: npx playwright install --with-deps chromium','        working-directory: apps/client','      - run: node .github/scripts/smoke-pages.mjs .pages-output .pages-smoke','      - uses: actions/upload-artifact@v4','        if: always()','        with:','          name: pages-smoke-report','          path: .pages-smoke','          if-no-files-found: ignore',
'  deploy:','    name: Deploy GitHub Pages','    if: github.event_name != \'pull_request\' && (github.ref == \'refs/heads/main\' || github.ref == \'refs/heads/development\')','    needs: smoke','    runs-on: ubuntu-24.04','    permissions:','      pages: write','      id-token: write','    environment:','      name: github-pages','      url: '+e('steps.deployment.outputs.page_url'),'    steps:','      - uses: actions/configure-pages@v5','      - uses: actions/deploy-pages@v4','        id: deployment'
].join('\n'));
let assemble=get('.github/scripts/assemble-pages.mjs');
assemble=assemble.replace('export function assemblePages(clientPath, docsPath, outputPath) {','export function assemblePages(clientPath, docsPath, outputPath, developmentPath) {');
assemble=assemble.replace("  inspectTree(client);","  const development = developmentPath ? resolve(developmentPath) : null;\n  if (development) {\n    for (const dir of [client, docs, output]) if (inside(dir, development) || inside(development, dir)) throw Error('Development artifact must be disjoint.');\n    inspectTree(development);\n    for (const file of ['index.html','404.html','client/index.html','pp-documents.json']) requireFile(development,file);\n    if (!readFileSync(join(development,'index.html'),'utf8').includes('/parcel-panic/docs/development/assets/')) throw Error('Invalid development base URL.');\n    if (existsSync(join(docs,'development'))) throw Error('Documentation development mount collision.');\n  }\n  inspectTree(client);");
assemble=assemble.replace("  writeFileSync(join(output, '.nojekyll'), '');","  if (development) cpSync(development, join(output, 'docs/development'), { recursive: true, errorOnExist: true, force: false });\n  writeFileSync(join(output, '.nojekyll'), '');");
assemble=assemble.replace("if (args.length !== 3) throw Error('Usage: node assemble-pages.mjs CLIENT DOCS OUTPUT');","if (args.length !== 3 && args.length !== 4) throw Error('Usage: node assemble-pages.mjs CLIENT DOCS OUTPUT [DEVELOPMENT]');");
put('.github/scripts/assemble-pages.mjs',assemble);
let pt=get('.github/tests/pages.test.mjs');
pt+="\ntest('assemble separate development docs without replacing stable game', t => {\n  const { client, docs, output, file } = fixture(t);\n  const dev=join(dirname(client),'development');\n  file(dev,'index.html','<script src=\"/parcel-panic/docs/development/assets/a.js\"></script>');\n  file(dev,'404.html'); file(dev,'client/index.html'); file(dev,'pp-documents.json','{}');\n  assemblePages(client,docs,output,dev);\n  assert.equal(readFileSync(join(output,'index.html'),'utf8'),'game');\n  assert.match(readFileSync(join(output,'docs/development/index.html'),'utf8'),/development\\/assets/);\n});\n";
put('.github/tests/pages.test.mjs',pt);
let smoke=get('.github/scripts/smoke-pages.mjs');
smoke=smoke.replace("  console.log('Pages browser smoke: ' + (4 - failures.length) + '/4 scenarios passed.');",[
"  await scenario('documentation-version-reading', async page => {",
"    await page.goto(game + 'docs/client/architecture/');",
"    await expect(page.getByRole('button',{name:'Копировать Markdown'})).toBeVisible({timeout:15000});",
"    await page.getByRole('button',{name:'Режим чтения',exact:true}).click();",
"    await expect(page.locator('html')).toHaveClass(/pp-reading/);",
"    await page.getByRole('button',{name:'Выйти из режима чтения'}).click();",
"    await page.getByRole('button',{name:'Версия: development'}).click();",
"    await expect(page).toHaveURL(game+'docs/development/client/architecture/');",
"    await expect(page.locator('main h1')).toHaveText('Архитектура клиента');",
"    await page.getByRole('button',{name:'Версия: main'}).click();",
"    await expect(page).toHaveURL(game+'docs/client/architecture/');",
"    await page.goto(game+'docs/');",
"    await expect(page.getByText('Недавно открытые',{exact:true})).toBeVisible();",
"  });",
"  console.log('Pages browser smoke: ' + (5 - failures.length) + '/5 scenarios passed.');"
].join('\n'));
put('.github/scripts/smoke-pages.mjs',smoke);
let dep=get('.github/dependabot.yml');dep=dep.replace('updates:\n','updates:\n  - package-ecosystem: npm\n    directory: /\n    target-branch: development\n    schedule:\n      interval: weekly\n    open-pull-requests-limit: 5\n');
put('.github/dependabot.yml',dep);
put('.github/CODEOWNERS',get('.github/CODEOWNERS')+'\n/engine/ @djakuzi\n/game/ @djakuzi\n/scripts/ @djakuzi\n');
put('docs/project/workflow/sections/deployment.md','# CI/CD и публикация\n\nОдин Pages / Verify and deploy для PR, main и development. Engine/Game/AI проверяются на revision события; стабильный клиент и live P2P на точном main SHA (при PR — кандидат), при отличающемся development дополнительно проверяется его клиент и P2P. Две сборки Docusaurus: main и development, каждая из своего SHA. При PR обе из кандидата. Root tooling и приложения устанавливаются через npm ci, независимые lockfiles. Workflows reusable, публикация только после всех gates и production browser smoke. Только deploy job получает pages/id-token write. Публикации сериализуются.\n\n| Маршрут | Источник |\n|---|---|\n| /parcel-panic/ | main client |\n| /parcel-panic/standalone.html | main offline build |\n| /parcel-panic/docs/ | main docs |\n| /parcel-panic/docs/development/ | development docs |\n\nСборщик проверяет base URL, collision, symlinks и наличие файлов, сохраняет отдельные ассеты. Не публиковать docs отдельно. Preview и screenshots доступны в артефактах. См. [CI](https://github.com/djakuzi/parcel-panic/actions).\n');
put('docs/apps/documentation/index.md','# Сайт документации\n\nDocusaurus читает корневые Markdown. config — repo, branch, slug и build metadata; navigation — каталог sections, reading order, автогенерация sidebar; components/home — карточки и недавние документы; hooks/theme — режим и прогресс чтения, переключение версий, исходник и копирование Markdown. Styles разделены по ответственности. Legacy slug сохраняет прежние публичные маршруты; новые документы обнаруживаются автоматически. Никаких копий Markdown в исходниках приложения: pp-documents.json генерируется при сборке для локального копирования и поиска маршрута между ветками.\n\nЛокально: cd apps/documentation, npm ci, npm run dev, npm run typecheck, npm run build, npm run test:site. DOCS_VARIANT=development меняет base URL, не checkout; DOCS_SOURCE_REF задаёт ветку исходника. При публикации CI собирает обе ветки из зафиксированных SHA. Раздельные поисковые индексы. [Публикация](../../project/workflow/sections/deployment.md).\n');
