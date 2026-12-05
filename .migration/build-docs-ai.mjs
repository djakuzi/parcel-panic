import fs from 'node:fs';
import path from 'node:path';
const get=p=>fs.readFileSync(p,'utf8'),put=(p,s)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s.trimEnd()+'\n')},json=(p,v)=>put(p,JSON.stringify(v,null,2));
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const move=(a,b)=>{fs.mkdirSync(path.dirname(b),{recursive:true});fs.renameSync(a,b)};
const newDoc=p=>p.replace(/^docs\/client\/game\//,'docs/game/').replace(/^docs\/client\/projectState\//,'docs/project/projectState/').replace(/^docs\/client\//,'docs/apps/client/').replace(/^docs\/(agents|workflow)\//,'docs/project/$1/').replace(/^docs\/documentation\//,'docs/apps/documentation/');
const oldDocs=walk('docs').filter(p=>p.endsWith('.md'));
const relocations=new Map(oldDocs.map(p=>[p,newDoc(p)]));
const mdFiles=[...oldDocs,'README.md','AGENTS.md','CONTRIBUTING.md','CHANGELOG.md','apps/client/AGENTS.md','apps/documentation/AGENTS.md'];
for(const old of mdFiles){
 let c=get(old),dest=newDoc(old);
 c=c.replace(/(\]\()([^\s)#]+\.md)(#[^)\s]+)?(\))/g,(all,a,link,fragment='',z)=>{
  if(/^[a-z]+:/i.test(link))return all;
  const abs=path.posix.normalize(path.posix.join(path.posix.dirname(old),link));
  const target=relocations.get(abs)||abs;
  if(!fs.existsSync(abs)&&!relocations.has(abs))return all;
  return a+path.posix.relative(path.posix.dirname(dest),target)+fragment+z;
 });
 if(old!==dest)fs.rmSync(old);
 put(dest,c);
}
for(const p of ['docs/client','docs/agents','docs/workflow','docs/documentation'])fs.rmSync(p,{recursive:true,force:true});
const D='docs/apps/client/',P='docs/project/';
put('docs/index.md',[
'---','slug: /','title: Документация Parcel Panic','---','# Parcel Panic / Sector 07','',
'Техническая документация браузерной 3D-игры. Исходники сгруппированы по владельцам; публичные адреса ранее опубликованных документов сохранены.',
'','- [Клиент](apps/client/index.md) — Vue, Core и Match.',
'- [Движок](engine/index.md) — технические алгоритмы и рендеринг.',
'- [Игра](game/index.md) — независимая симуляция, правила и баланс.',
'- [Процесс работы](project/workflow/index.md) — Git, ADR и CI.',
'- [Код проекта](project/code/index.md) — общие инструменты и проверки.',
'- [AI-агенты](project/agents/index.md) — инструкции и skills.',
'- [Состояние проекта](project/projectState/index.md).',
'- [Сайт документации](apps/documentation/index.md).',
'','[Играть онлайн](https://djakuzi.github.io/parcel-panic/)'
].join('\n'));
put(D+'index.md',[
'# Клиент','','Vue/Pinia/Vue Router, Core и Match в apps/client. Game и Engine — отдельные пакеты.','','- [Архитектура](architecture/index.md)','- [Интерфейс](interface/index.md)','- [Код клиента](code/index.md)','- [Тестирование](testing/index.md)','- [Разворачивание](projectSetup/index.md)','- [Симуляция](../../game/index.md)'
].join('\n'));
put(D+'architecture/index.md',[
'# Архитектура клиента','','- [Обзор](sections/architecture.md)','- [App](sections/app-flow.md)','- [Core](sections/core-flow.md)','- [Match](sections/match-flow.md)','- [Ввод](sections/input-flow.md)','- [Правила зависимостей](rules/dependencies.md)','- [Сетевой протокол](sections/networking.md)','',
'~~~mermaid','flowchart TD','  Main[main.ts] --> App','  App --> Match','  App --> Core','  Match --> Game','  Match --> Engine','  Match --> Core','  Game --> Engine','~~~'
].join('\n'));
put(D+'architecture/sections/architecture.md',[
'# Архитектура','','Client содержит App, Core, Config и Match; Game и Engine — самостоятельные локальные npm-пакеты. Правила симуляции сохраняются в Game, а браузер, WebRTC и UI не загружаются в headless-режиме.','',
'World — типизированные массивы Player/Parcel, последовательные системы-функции и состояние seed LCG. ECS не внедрён. Симуляция 60 Hz; Game выполняет один тик, Match координирует fixed step, снапшоты, паузу, ввод и графику. Гость не симулирует авторитетную физику. UI получает скалярные DTO, обновляемые с прежней частотой.','',
'Renderer получает RenderScene: WebGL использует ортографическую проекцию, один буфер и программу; Canvas2D — fallback с сортировкой коробок. Физическая динамика планарная XZ. AudioContext и localStorage принадлежат Core; управление сеансом и команды — Match.','',
'См. [Engine](../../../../engine/index.md), [Game](../../../../game/index.md), [Match](match-flow.md) и [границы](../rules/dependencies.md).'
].join('\n'));
put(D+'architecture/sections/app-flow.md','# App\n\nVue SFC, Pinia, memory router, views/layouts/overlays, features, domain и shared. SessionController — тонкий адаптер Pinia и навигации к createMatch. App не владеет World/Network/Renderer; SessionActions и скалярные DTO — публичная граница. #room= остаётся приглашением. Features не импортируют соседние features, view, overlay или provider.\n');
put(D+'architecture/sections/core-flow.md','# Core\n\nКлиентская инфраструктура: клавиатура, DOM, storage, clipboard, audio и Trystero transport. Core не зависит от Match, Game, Engine или App. Транспорт отвечает за соединение и сырой payload; проверка ролей, лимитов, входящих сообщений и таймаутов принадлежит Match. Trystero разрешён только внутри адаптера.\n');
put(D+'architecture/sections/match-flow.md','# Match\n\nКлиентский координатор сеанса в apps/client/src/match. Публичный createMatch принимает структурные порты MatchUi и MatchPreferences и callback навигации; не импортирует Pinia/Vue. SessionController только связывает порты с App.\n\n- session — lifecycle, команды, приглашение, HUD и результат.\n- authority — fixed step и подавление просроченного remote input.\n- network — протокол v1, Network, room code, валидация.\n- synchronization — интерполяция объектов по id без мутации снимка.\n- presentation — преобразование World в RenderScene.\n- runtime — FrameLoop, Renderer и управление ресурсами.\n- input — физические клавиши и игровые намерения.\n\nGame не импортирует Match. Сетевая семантика и тайминги сохранены. Сессия использует браузерные API, но симуляция доступна самостоятельно.\n');
put(D+'architecture/sections/input-flow.md','# Input\n\nCore KeyboardInput хранит клавиши и очищает их при blur/visibilitychange. Match input/controls преобразует WASD/стрелки в XZ, E/Q/Space — в счётчики команд; Esc управляет паузой. Поля ввода исключены. Game принимает Input независимо от клавиатуры, сети или теста. Устаревший удалённый ввод нейтрализуется без повторения действий.\n');
put(D+'architecture/rules/dependencies.md','# Границы слоёв и публичные API\n\n| Источник | Разрешённые зависимости |\n|---|---|\n| main | app/setup/bootstrap |\n| App | App, Core, Config, публичный Match (provider и типы) |\n| Match | Match, Core, Config, публичный Game и Engine |\n| Core | Core, Config |\n| Config | Config |\n| Game | Game, headless Engine |\n| Engine | Engine; headless не импортирует browser/renderer |\n\nПакеты используют @parcel-panic/game, @parcel-panic/engine и @parcel-panic/engine/browser; относительный обход межпакетных границ запрещён. Core и Match доступны через index.ts. App domain framework-free. Внутренние правила App сохранены. Проверка scripts/architecture/check.mjs охватывает все три корня исходников и Vue SFC, включая imports, re-exports, type imports, literal dynamic imports, require и циклы. CSS @import и произвольные runtime-зависимости не анализируются. Headless tsconfig не включает DOM и глобальные Node-типы.\n');
put('docs/engine/index.md','# Engine\n\nНезависимый пакет @parcel-panic/engine, техническая инфраструктура без правил Parcel Panic.\n\n- [Архитектура](sections/engine-flow.md)\n- [Физика](sections/physics.md)\n- [Рендеринг](sections/rendering.md)\n- [Проверки](sections/verification.md)\n');
put('docs/engine/sections/engine-flow.md','# Архитектура Engine\n\nengine/src/index.ts — FixedStep, PhysicsBody, integrate, collision и blendBody. Не импортирует Game, App, сеть или DOM. engine/src/browser/index.ts — FrameLoop, Renderer, RenderScene/BoxCommand/Color. Browser API не загружается headless-потребителем. Пакет локальный, ESM, exports двух точек входа; собственные tsconfig для headless и DOM. Не вводить ECS/Three.js без отдельного решения.\n');
put('docs/engine/sections/physics.md','# Физика\n\nПланарные тела XZ: координаты и скорости, интеграция, границы, радиусы и импульсы. Engine предоставляет технические операции; масса, радиус, игровые силы и порядок вызова принадлежат Game. FixedStep сохраняет аккумулятор и предел догоняющих шагов. Не менять формулы, коэффициенты и порядок при переносе.\n');
put('docs/engine/sections/rendering.md','# Рендеринг\n\nBrowser API экспортирует Renderer и FrameLoop. WebGL — ортографические коробки, Canvas2D — fallback. RenderScene не содержит World. Match строит команды, управляет временем кадра и ресурсами. GPU и cross-browser требуют отдельного измерения; существующий CI Chromium не подтверждает аппаратное ускорение.\n');
put('docs/engine/sections/verification.md','# Проверки Engine\n\nИз корня после npm ci: npm run verify:engine. TypeScript проверяет headless и browser отдельно, ESLint и Prettier — весь пакет, Node test — интеграцию, fixed step и коллизии без DOM. Регрессии существующих операций также входят в клиентские 29 cases. Изменения проверяются downstream Game и Client.\n');
put('docs/game/index.md','# Game\n\nНезависимый пакет @parcel-panic/game: игровая симуляция и согласованные правила.\n\n- [Архитектура](sections/game-flow.md)\n- [Игровой дизайн](sections/game-design.md)\n- [Механики](sections/game-mechanics.md)\n- [Проверки](sections/verification.md)\n');
put('docs/game/sections/game-flow.md','# Архитектура Game\n\nGame экспортирует createWorld, step, World, Input, Player, Parcel, игровую конфигурацию и параметры арены. Зависит только от headless Engine. Правила находятся в entities, mechanics, systems, world и scenes. Случайность хранится в seed; явный seed даёт воспроизводимый прогон. Сеть, рендерер, ввод и UI не входят в пакет. Сохранён изменяемый World и порядок систем; состояние сериализуемо. Не добавлять новые механики или менять баланс в рамках миграции.\n');
put('docs/game/sections/verification.md','# Проверки Game\n\nИз корня после npm ci: npm run verify:game. TypeScript без DOM, ESLint, форматирование и Node test полного seeded headless-прогона. Исходные регрессионные cases и live P2P остаются обязательными для клиентского потребителя.\n');
put(P+'code/index.md','# Общие правила кода\n\n- [Стиль](rules/code-style.md)\n- [Форматирование](rules/code-formatting.md)\n- [Проверки](rules/code-verification.md)\n');
put(P+'code/rules/code-style.md','# Стиль TypeScript\n\nStrict TypeScript, ESM, публичные типы, unknown на сетевой границе, PascalCase для типов, camelCase для функций, UPPER_CASE для констант. Не обходить package exports или архитектурную политику. Внутренние импорты используют .js для компилируемого ESM.\n');
put(P+'code/rules/code-formatting.md','# Форматирование\n\nЕдиный prettier.config.mjs и .prettierignore в корне. ESLint flat config в корне. Форматирование отдельно от проверки; CI не изменяет исходники. Изменения lockfile фиксируются вместе с package.json.\n');
put(P+'code/rules/code-verification.md','# Проверки кода\n\nКорневой npm ci устанавливает общие инструменты и локальные пакеты. npm ci в apps/client устанавливает клиент; документация независима. npm run verify:engine, verify:game, verify:client, verify выполняются из корня. npm run architecture:check и npm run test:architecture проверяют межпакетные импорты. Browser smoke, P2P и обе сборки остаются gates публикации.\n');
put(D+'code/rules/code-style.md','# Стиль клиента\n\nVue SFC, script setup, типизированные props/emits/model. Не использовать v-html для сетевых данных. Pinia хранит скалярные DTO; Match владеет World, Network и Renderer. Не импортировать внутренности Match из представлений. Общие правила — [код проекта](../../../../project/code/index.md). Из apps/client: npm run format, format:check, lint, typecheck.\n');
put('AGENTS.md',[
'# AGENTS — репозиторий','','Parcel Panic: браузерная P2P-игра, монорепозиторий без npm Workspaces. Root — общие инструменты; Client и Docusaurus имеют собственные lockfile. Game и Engine — независимые локальные пакеты.','','- [Client](apps/client/AGENTS.md)','- [Engine](engine/AGENTS.md)','- [Game](game/AGENTS.md)','- [Documentation](apps/documentation/AGENTS.md)','- [Правила кода](docs/project/code/index.md)','- [Процесс](docs/project/workflow/index.md)','- [AI](docs/project/agents/index.md)','','1. Перед изменениями проверьте ветку и затронутый модуль; читайте соответствующий AGENTS и skill.','2. Сохраняйте поведение, протокол v1, порядок тика и текущие приглашения, если не согласовано иное. Не добавляйте сервер, ECS, Three.js и мобильные платформы без решения.','3. Только публичные API; Game не импортирует клиент или browser Engine. Match владеет сетевой сессией, App — интерфейсом.','4. npm ci в корне и затронутых приложениях; verify:engine, verify:game, verify:client и полный Pages gate. CI не пишет исходники.','5. Документация по владельцам в docs/project, docs/apps, docs/engine, docs/game. Сохраняйте публичные маршруты; обновляйте ADR и состояние по фактам.','6. Skills по областям в .ai-core/{client,game,engine}. Фактическую установку не подменяйте статическим тестом.'
].join('\n'));
put('engine/AGENTS.md','# AGENTS — Engine\n\n[Общие правила](../AGENTS.md). [Архитектура](../docs/engine/index.md), [проверки](../docs/engine/sections/verification.md). Headless API без DOM, Game, Client, сетевых SDK. Browser API отдельно. Сохраняйте физические формулы, единицы и поведение рендера. Используйте skills engine-architecture, game-physics, game-rendering. Из корня npm run verify:engine.\n');
put('game/AGENTS.md','# AGENTS — Game\n\n[Общие правила](../AGENTS.md). [Симуляция](../docs/game/index.md), [проверки](../docs/game/sections/verification.md). Game зависит только от headless Engine. Не импортировать сеть, UI, физический ввод или browser API. Сохраняйте порядок step, seed и правила. Skills game-architecture и game-design. Из корня npm run verify:game.\n');
put('apps/client/AGENTS.md','# AGENTS — Client\n\n[Общие правила](../../AGENTS.md), [архитектура](../../docs/apps/client/architecture/index.md), [проверки](../../docs/apps/client/testing/sections/testing.md). App → публичный Match, Core, Config; Match → Game и Engine через package exports, Core и Config. Match не импортирует Vue/Pinia/App. Core — транспорт, DOM, input, storage/audio/clipboard. App — интерфейс, настройки и navigation; World/Network/Renderer не реактивны. Hash #room= и memory router сохраняются. Сетевой протокол v1 и тайминги неизменны. npm ci в корне и apps/client, затем команды клиента. Skills match-architecture, game-networking, ui-ux-design, ui-animation, visual-review. При затрагивании пакетов читайте их AGENTS.\n');
put('apps/documentation/AGENTS.md','# AGENTS — Documentation\n\n[Общие правила](../../AGENTS.md), [устройство сайта](../../docs/apps/documentation/index.md), [правила](../../docs/project/workflow/rules/documentation.md). Источники — корневые Markdown без копий. Навигация автоматически обнаруживает документы по каталогу разделов; старые публичные маршруты сохраняются. Независимый npm ci, typecheck, build, test:site. Не публиковать документацию отдельным артефактом поверх игры.\n');
put('README.md',[
'# PARCEL PANIC / Sector 07','','Браузерная 3D-игра о сортировке аномальных грузов. 120 секунд, три терминала, пять классов грузов, solo или два оператора через WebRTC/Trystero.','','[Играть онлайн](https://djakuzi.github.io/parcel-panic/) · [Документация](https://djakuzi.github.io/parcel-panic/docs/) · [Исходники](https://github.com/djakuzi/parcel-panic)','','## Запуск','','~~~sh','npm ci','cd apps/client','npm ci','npm run dev','~~~','','Из apps/client: npm run build, npm run build:offline, npm run preview. Готовый dist/standalone.html запускается без сети в solo. WASD/стрелки — движение, E — захват, Q — стабилизация, Space — рывок, Esc — пауза. Для P2P используйте HTTPS, секретный код комнаты и доступные публичные реле.','','## Модули','','- engine: @parcel-panic/engine (headless) и /browser.','- game: @parcel-panic/game, независимые правила и World.','- apps/client: App, Core, Match, Config.','- apps/documentation: независимый Docusaurus.','- docs: project, apps, engine, game.','- .ai-core: три плагина skills.','','## Проверки','','Из корня: npm run verify:engine, npm run verify:game, npm run verify:client, npm run verify. Из apps/client: npx playwright install chromium, npm run test:e2e. Live P2P: PP_LIVE_P2P=1 npm run test:e2e -- --grep "two real P2P contexts". Документация: npm ci и npm run build в apps/documentation.','','[Общие правила](docs/project/code/index.md) · [Состояние](docs/project/projectState/sections/project-state.md) · [Ограничения](docs/project/projectState/sections/known-issues.md) · [Публикация](docs/project/workflow/sections/deployment.md). CI не меняет исходники. Лицензия должна быть выбрана владельцем.'
].join('\n'));
put('CONTRIBUTING.md','# Разработка\n\nРабочие изменения проверяются до интеграции. Root npm ci, отдельный npm ci в затронутых приложениях; см. [проверки](docs/project/code/rules/code-verification.md). Не менять публичные API, правила игры и протокол без тестов/ADR. Сохраняйте lockfile, обновляйте документы по владельцу и CHANGELOG. Полный Pages pipeline проверяет downstream потребителей. Не коммитьте секреты, node_modules или артефакты.\n');
put(P+'workflow/rules/documentation.md',get(P+'workflow/rules/documentation.md')+'\nГруппировка: docs/project — общий процесс; docs/apps — приложения; docs/game — симуляция; docs/engine — технический движок. Публичный URL отделён от физического пути. Новые страницы автоматически обнаруживаются в тематических разделах.\n');
put(P+'workflow/sections/decisions.md',get(P+'workflow/sections/decisions.md')+'\n- ADR-018 (уточняет ADR-007/008/009/010/013/014/015): по Blind ccf2e555 Engine и Game — самостоятельные file: пакеты без workspaces. Game headless, Engine headless/browser, Match клиентский координатор. Корневой tooling, проверка межпакетных импортов, документация по владельцу и три AI-плагина. Поведение, протокол и физические формулы не меняются. Состояние в Game, сетевые таймауты и presentation в Match. Стабильные публичные URL сохраняются.\n');
put(P+'projectState/sections/project-state.md',get(P+'projectState/sections/project-state.md')+'\nПервая миграция опубликована: production CI 47535223039, публичный HTTP CI 47536083796 (200 game, docs, standalone и ассеты). Вторая миграция по Blind ccf2e555: независимые Engine/Game, Match, общий tooling, документы по владельцу и разделение skills. Кандидат проверяется изолированным CI; не считать опубликованным до подтверждения.\n');
put('CHANGELOG.md',get('CHANGELOG.md').replace('## Unreleased — архитектурная миграция','## Unreleased — модульная архитектура\n\n- Engine/Game выделены в локальные пакеты; Match координирует браузер, P2P и состояние интерфейса. Общий tooling, независимые проверки, документация по владельцам, автоматическая навигация, три AI-плагина. Игровые правила и протокол v1 сохранены. Статус проверок — CI.\n\n## Предыдущая архитектурная миграция'));
const roles={client:['game-networking','ui-animation','ui-ux-design','visual-review'],game:['game-architecture','game-design'],engine:['game-physics','game-rendering']};
const oldSkills='.ai-core/client/skills/';
const pathMap={
 'apps/client/src/engine/loop/frameLoop.ts':'engine/src/browser/frameLoop.ts',
 'apps/client/src/engine/':'engine/src/',
 'apps/client/src/game/session/runtime.ts':'apps/client/src/match/runtime/runtime.ts',
 'apps/client/src/game/session/authoritative.ts':'apps/client/src/match/authority/authoritative.ts',
 'apps/client/src/game/network/':'apps/client/src/match/network/',
 'apps/client/src/game/presentation/scene.ts':'apps/client/src/match/presentation/scene.ts',
 'apps/client/src/game/presentation/interpolate.ts':'apps/client/src/match/synchronization/interpolate.ts',
 'apps/client/src/game/':'game/src/',
 'apps/client/src/config/configs/game.ts':'game/src/config/game.ts',
 'apps/client/src/app/domain/session/hud.ts':'apps/client/src/match/session/hud.ts',
 'apps/client/scripts/architecture/':'scripts/architecture/',
};
for(const [role,names] of Object.entries(roles))for(const name of names){
 const old=oldSkills+name+'/SKILL.md',dest='.ai-core/'+role+'/skills/'+name+'/SKILL.md';
 let s=get(old);
 for(const [a,b] of Object.entries(pathMap))s=s.replaceAll(a,b);
 for(const [a,b] of relocations)s=s.replaceAll(a,b);
 s=s.replace('Сначала прочитай '+String.fromCharCode(96)+'AGENTS.md'+String.fromCharCode(96)+' и '+String.fromCharCode(96)+'apps/client/AGENTS.md'+String.fromCharCode(96), 'Сначала прочитай AGENTS.md и инструкции затронутого модуля');
 if(name==='game-architecture')s=s.replace(/Определи владельца поведения:[^\n]+/,'Определи владельца поведения: App — интерфейс, Match — сеанс и P2P, Game — симуляция, Engine — техника, Core — клиентская инфраструктура.');
 if(name==='game-networking')s=s.replace('Game protocol','Match protocol').replace('сценарий сессии App','сценарий сессии Match');
 if(name==='game-rendering')s=s.replace('в presentation','в Match presentation').replace('game/presentation','match/presentation');
 if(old!==dest)fs.rmSync(old);
 put(dest,s);
}
function skill(role,name,desc,refs,body,checks,related){
 put('.ai-core/'+role+'/skills/'+name+'/SKILL.md',[
 '---','name: '+name,'description: >-','  '+desc,'---','','# '+name,'','Сначала прочитай AGENTS.md и инструкции затронутых модулей. Пути от корня; меняй только согласованную область.','','## Источники',...refs.map(p=>'- '+String.fromCharCode(96)+p+String.fromCharCode(96)),'','## Порядок работы',...body.map((s,i)=>(i+1)+'. '+s),'','## Проверка результата',...checks.map(s=>'- '+s),'','## Связанные skills',...related.map(s=>'- '+s+' — смежная область.')
 ].join('\n'));
}
skill('client','match-architecture','Клиентский Match: lifecycle, авторитетный хост, ввод, P2P, снимки, интерполяция и представление. Use for coordinating sessions and module boundaries.',[D+'architecture/sections/match-flow.md',D+'architecture/rules/dependencies.md','apps/client/src/match/index.ts','apps/client/src/match/session/controller.ts','apps/client/src/match/runtime/runtime.ts'],['Match принимает структурные UI и preferences порты; не импортирует Vue, Pinia или App.','Game содержит правила, Match координирует команды и сеть. Не дублируй step, не меняй v1 при рефакторинге.','Сохрани solo, host и guest, паузу, таймауты, invite URL, release ресурсов; не создавай сервер.'],['npm run architecture:check из корня, verify:client, E2E и live P2P.','Укажи фактический revision, проверенные сценарии и ограничения реальной сети.'],['game-networking','game-architecture','engine-architecture']);
skill('engine','engine-architecture','Границы headless и browser Engine, физика, fixed step, техническое время, нейтральные команды рендера. Use for engine public contracts and portability.', ['docs/engine/sections/engine-flow.md','docs/engine/sections/physics.md','docs/engine/sections/rendering.md','engine/src/index.ts','engine/src/browser/index.ts'],['Engine не знает о правилах игры, Match, App, сети или пользовательском вводе.','Headless API не загружает DOM, браузерный цикл и рендерер; browser API отделён.','Сохраняй численные формулы, тайминги, нейтральные типы и порядок ресурсов, не добавляй ECS/Three.js без решения.'],['npm run verify:engine и verify:game из корня, architecture:check.','При графических изменениях — клиентский build, E2E и отдельная проверка backend.'],['game-physics','game-rendering','game-architecture']);
roles.client.push('match-architecture');roles.engine.push('engine-architecture');
const claude=JSON.parse(get('.ai-core/.claude-plugin/marketplace.json')),codex=JSON.parse(get('.agents/plugins/marketplace.json'));
claude.plugins=[];codex.plugins=[];
for(const [role,names] of Object.entries(roles)){
 const dir='.ai-core/'+role,name='parcel-panic-'+role,description='Parcel Panic '+role+' skills: '+names.join(', '),manifest={name,version:'0.2.0',description,author:{name:'djakuzi'}};
 json(dir+'/.claude-plugin/plugin.json',manifest);
 json(dir+'/.codex-plugin/plugin.json',{...manifest,skills:'./skills/',interface:{displayName:'Parcel Panic '+role+' Skills',shortDescription:description,developerName:'djakuzi',category:'Productivity'}});
 claude.plugins.push({name,source:'./'+role,description});
 codex.plugins.push({name,source:{source:'local',path:'./'+dir},policy:{installation:'INSTALLED_BY_DEFAULT',authentication:'ON_INSTALL'},category:'Productivity'});
 const local=role==='client'?'apps/client':role;
 json(local+'/.claude/settings.json',{extraKnownMarketplaces:{'parcel-panic-local':{source:{source:'directory',path:'./.ai-core'}}},enabledPlugins:{[name+'@parcel-panic-local']:true}});
 put(local+'/.codex/config.toml','[plugins."'+name+'@parcel-panic-local"]\nenabled = true');
}
json('.ai-core/.claude-plugin/marketplace.json',claude);json('.agents/plugins/marketplace.json',codex);
put(P+'agents/sections/client-skills.md','# Skills Parcel Panic\n\nТри локальных плагина в .ai-core; marketplace parcel-panic-local. Из корня Claude Code: /plugin marketplace add ./.ai-core, /plugin install parcel-panic-client@parcel-panic-local (аналогично game и engine). Codex — локальный marketplace .agents/plugins/marketplace.json. При недоступности плагина читайте SKILL.md напрямую. Установка в конкретной версии агента не подтверждена.\n\n| Плагин | Skills |\n|---|---|\n'+Object.entries(roles).map(([k,v])=>'| parcel-panic-'+k+' | '+v.map(n=>String.fromCharCode(96)+n+String.fromCharCode(96)).join(', ')+' |').join('\n')+'\n\nПроверка: node --test .ai-core/tests/skills.test.mjs.\n');
put(P+'agents/index.md','# AI-агенты\n\nОбщие инструкции и отдельные skills Client, Game и Engine.\n\n- [Правила работы](rules/agent-work.md)\n- [Правила skills](rules/skills.md)\n- [Карта skills](sections/client-skills.md)\n');
put('.ai-core/tests/skills.test.mjs',[
"import assert from 'node:assert/strict';",
"import { test } from 'node:test';",
"import { readFileSync, readdirSync, existsSync } from 'node:fs';",
"import { resolve, relative, sep } from 'node:path';",
"const roles = "+JSON.stringify(roles)+";",
"const read = p => readFileSync(p, 'utf8'), json = p => JSON.parse(read(p));",
"const all = new Set(Object.values(roles).flat());",
"const id = role => 'parcel-panic-' + role;",
"test('three paired plugin manifests and matching versions', () => { for (const role of Object.keys(roles)) { const dir = '.ai-core/' + role; const a = json(dir+'/.claude-plugin/plugin.json'), b = json(dir+'/.codex-plugin/plugin.json'); assert.equal(a.name,id(role)); assert.equal(b.name,a.name); assert.equal(b.version,a.version); assert.match(a.version,/^\\d+\\.\\d+\\.\\d+$/); assert.equal(b.skills,'./skills/'); } });",
"test('marketplaces point to three local modules', () => { const a=json('.ai-core/.claude-plugin/marketplace.json'),b=json('.agents/plugins/marketplace.json'); assert.equal(a.plugins.length,3); assert.equal(b.plugins.length,3); for (const role of Object.keys(roles)) { assert.equal(a.plugins.find(p=>p.name===id(role)).source,'./'+role); assert.equal(b.plugins.find(p=>p.name===id(role)).source.path,'./.ai-core/'+role); } });",
"test('local module settings identify their own plugin', () => { for (const role of Object.keys(roles)) {const dir=role==='client'?'apps/client':role; assert.equal(json(dir+'/.claude/settings.json').enabledPlugins[id(role)+'@parcel-panic-local'],true); assert.ok(read(dir+'/.codex/config.toml').includes(id(role)+'@parcel-panic-local'));} });",
"test('ten unique skills have substantive metadata and correct ownership', () => {assert.equal(all.size,10); for (const [role,names] of Object.entries(roles)) {const dir='.ai-core/'+role+'/skills'; assert.deepEqual(readdirSync(dir).sort(),[...names].sort()); for (const name of names) { const s=read(dir+'/'+name+'/SKILL.md'); assert.match(s,new RegExp('^---\\\\nname: '+name+'\\\\ndescription: >-\\\\n')); assert.ok(s.length>800); for (const section of ['## Источники','## Порядок работы','## Проверка результата','## Связанные skills']) assert.ok(s.includes(section)); } } });",
"test('skill source paths and related skills exist', () => {for (const [role,names] of Object.entries(roles)) for (const name of names) {const s=read('.ai-core/'+role+'/skills/'+name+'/SKILL.md'); const refs=s.split('## Источники')[1].split('## Порядок работы')[0]; for (const m of refs.matchAll(/^- "+String.fromCharCode(96)+"([^"+String.fromCharCode(96)+"]+)"+String.fromCharCode(96)+"$/gm)) {const p=relative(process.cwd(),resolve(m[1])); assert.ok(!p.startsWith('..'+sep)&&existsSync(p),name+': '+p); } for(const m of s.split('## Связанные skills')[1].matchAll(/^- ([a-z][a-z0-9-]*) — /gm)) assert.ok(all.has(m[1]),m[1]); } });",
"test('agent instructions and docs describe each module and skill',()=>{const doc=read('docs/project/agents/sections/client-skills.md'); for(const [role,names] of Object.entries(roles)) {const agent=read((role==='client'?'apps/client':role)+'/AGENTS.md'); for(const name of names){assert.ok(doc.includes(name));assert.ok(agent.includes(name));}}});"
].join('\n'));
// Save legacy document routes without encoding technical ownership directories into public URLs.
const slugs={};
for(const [old,dest] of relocations)if(old!==dest)slugs[dest]='/'+old.slice(5).replace(/(?:\/index)?\.md$/,'');
json('apps/documentation/src/config/legacy-slugs.json',slugs);
