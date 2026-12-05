import fs from 'node:fs';
import path from 'node:path';
const A='apps/documentation/',get=p=>fs.readFileSync(p,'utf8'),put=(p,s)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s.trimEnd()+'\n')},json=(p,v)=>put(p,JSON.stringify(v,null,2));
const legacy=JSON.parse(get(A+'src/config/legacy-slugs.json'));fs.rmSync(A+'src/config/legacy-slugs.json');
put(A+'src/config/repository.ts',[
"import { resolve } from 'node:path';",
"export const repositoryRoot = resolve(__dirname, '../../../..');",
"export const repositoryUrl = 'https://github.com/djakuzi/parcel-panic';",
"export const siteUrl = 'https://djakuzi.github.io';"
].join('\n'));
put(A+'src/config/branches.ts',[
"export const baseUrls = { main: '/parcel-panic/docs/', development: '/parcel-panic/docs/development/' } as const;",
"export const variant = process.env.DOCS_VARIANT === 'development' ? 'development' : 'main';",
"export const sourceRef = process.env.DOCS_SOURCE_REF || variant;"
].join('\n'));
put(A+'src/config/documents.ts',[
"export const rootSlugs: Record<string, string> = { 'README.md': '/about', 'CONTRIBUTING.md': '/contributing', 'CHANGELOG.md': '/changelog', 'AGENTS.md': '/agents/general', 'apps/client/AGENTS.md': '/agents/client', 'apps/documentation/AGENTS.md': '/agents/documentation', 'engine/AGENTS.md': '/agents/engine', 'game/AGENTS.md': '/agents/game' };",
"export const rootDocuments = Object.keys(rootSlugs);",
"const legacy: Record<string,string> = "+JSON.stringify(legacy,null,2)+";",
"export function getDocumentSlug(path: string): string | undefined {",
"  if (path === 'docs/index.md') return '/';",
"  if (rootSlugs[path]) return rootSlugs[path];",
"  if (legacy[path]) return legacy[path];",
"  if (!path.startsWith('docs/') || !path.endsWith('.md')) return undefined;",
"  return '/' + path.slice(5).replace(/^(apps|project)\\//, '').replace(/(?:\\/index)?\\.md$/, '');",
"}"
].join('\n'));
put(A+'src/navigation/sections.ts',[
"export const sections = [",
"  { dir: 'docs/apps/client', title: 'Клиент', group: 'Приложения', description: 'Vue, Core, Match и интерфейс' },",
"  { dir: 'docs/apps/documentation', title: 'Сайт документации', group: 'Приложения', description: 'Docusaurus и публикация' },",
"  { dir: 'docs/engine', title: 'Engine', group: 'Игровые модули', description: 'Физика, время и рендеринг' },",
"  { dir: 'docs/game', title: 'Game', group: 'Игровые модули', description: 'Симуляция, механики и баланс' },",
"  { dir: 'docs/project/code', title: 'Код проекта', group: 'Разработка', description: 'Общий tooling и проверки' },",
"  { dir: 'docs/project/workflow', title: 'Процесс работы', group: 'Разработка', description: 'Git, ADR, CI/CD' },",
"  { dir: 'docs/project/agents', title: 'AI-агенты', group: 'Разработка', description: 'Три плагина и инструкции' },",
"  { dir: 'docs/project/projectState', title: 'Состояние проекта', group: 'Разработка', description: 'Результаты, ограничения и roadmap' },",
"];",
"export const groups = [...new Set(sections.map(s => s.group))];"
].join('\n'));
put(A+'src/navigation/readingOrder.ts',"export const readingOrder = ['architecture', 'interface', 'code', 'testing', 'projectSetup', 'engine-flow', 'game-flow', 'verification'];");
put(A+'src/navigation/generateSidebarItems.ts',[
"import type { Options } from '@docusaurus/plugin-content-docs';",
"import { readingOrder } from './readingOrder';",
"type Generator = NonNullable<Options['sidebarItemsGenerator']>;",
"export const generateSidebarItems: Generator = async ({defaultSidebarItemsGenerator,...args}) => {",
"  const items = await defaultSidebarItemsGenerator(args);",
"  type Items = typeof items;",
"  const position = (item: Items[number]) => {",
"    const id = item.type === 'doc' ? item.id : item.type === 'category' ? item.label : '';",
"    const rank = readingOrder.findIndex(value => id.toLowerCase().includes(value.toLowerCase()));",
"    return rank < 0 ? readingOrder.length : rank;",
"  };",
"  const flatten = (children: Items): Items => children.flatMap<Items[number]>(item => {",
"    if (item.type !== 'category') return [item];",
"    const nested = flatten(item.items);",
"    if (!item.link && ['rules','sections'].includes(item.label.toLowerCase())) return nested;",
"    return [{...item,items:nested}];",
"  }).sort((a,b)=>position(a)-position(b));",
"  return flatten(items).filter(item => item.type !== 'doc' || item.id !== args.item.dirName+'/index');",
"};"
].join('\n'));
put(A+'sidebars.ts',[
"import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';",
"import { sections, groups } from './src/navigation/sections';",
"const sidebars: SidebarsConfig = { documentation: [",
"  {type:'doc', id:'docs/index',label:'Документация'},",
"  ...groups.flatMap(group => [",
"    {type:'html' as const,value:'<span class=\"pp-sidebar-heading\">'+group+'</span>',defaultStyle:false},",
"    ...sections.filter(s=>s.group===group).map(s=>({type:'category' as const,label:s.title,link:{type:'doc' as const,id:s.dir+'/index'},items:[{type:'autogenerated' as const,dirName:s.dir}]})),",
"  ]),",
"  {type:'category',label:'Инструкции агентов',items:['AGENTS','apps/client/AGENTS','engine/AGENTS','game/AGENTS','apps/documentation/AGENTS']},",
"  'README','CONTRIBUTING','CHANGELOG',",
"] };",
"export default sidebars;"
].join('\n'));
put(A+'src/config/buildMetadata.ts',[
"import type { Plugin } from '@docusaurus/types';",
"import { execFileSync } from 'node:child_process';",
"import { readdirSync, readFileSync, writeFileSync } from 'node:fs';",
"import { resolve, relative } from 'node:path';",
"import { repositoryRoot } from './repository';",
"import { rootDocuments, getDocumentSlug } from './documents';",
"import { sourceRef, baseUrls, variant } from './branches';",
"function git(args: string[],fallback='') { try {return execFileSync('git',args,{cwd:repositoryRoot,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()||fallback;}catch{return fallback;} }",
"export const revision = git(['rev-parse','HEAD'],sourceRef);",
"function walk(dir: string): string[] {return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const p=resolve(dir,e.name);return e.isDirectory()?walk(p):e.name.endsWith('.md')?[p]:[];});}",
"export default function buildMetadata(): Plugin { return { name:'pp-build-metadata', async postBuild({outDir}) {",
"  const files=[...walk(resolve(repositoryRoot,'docs')),...rootDocuments.map(p=>resolve(repositoryRoot,p))];",
"  const documents=Object.fromEntries(files.map(file=>{const p=relative(repositoryRoot,file).replaceAll('\\\\','/'); const slug=getDocumentSlug(p);return [p.replace(/\\.md$/,''),{text:readFileSync(file,'utf8'),path:p,date:git(['log','-1','--format=%cs','--',p]),route:baseUrls[variant]+(slug==='/'?'':slug?.slice(1)+'/')}];}));",
"  writeFileSync(resolve(outDir,'pp-documents.json'),JSON.stringify({revision,sourceRef,documents}));",
"} }; }"
].join('\n'));
put(A+'src/hooks/useReadingMode.ts',[
"import {useEffect,useState} from 'react';",
"export function useReadingMode(){const [reading,setReading]=useState(false);useEffect(()=>{try{setReading(sessionStorage.getItem('pp:reading')==='true')}catch{}},[]);useEffect(()=>{document.documentElement.classList.toggle('pp-reading',reading);return()=>document.documentElement.classList.remove('pp-reading')},[reading]);return{reading,toggle(){setReading(!reading);try{sessionStorage.setItem('pp:reading',String(!reading))}catch{}}};}"
].join('\n'));
put(A+'src/hooks/useReadingProgress.ts',[
"import {useEffect,useState} from 'react';",
"export function useReadingProgress(route:string){const [progress,setProgress]=useState(0);useEffect(()=>{const update=()=>{const el=document.querySelector('.theme-doc-markdown');if(!el)return;const rect=el.getBoundingClientRect();const distance=Math.max(1,rect.height-window.innerHeight+80);setProgress(Math.max(0,Math.min(1,(80-rect.top)/distance)));};update();window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);return()=>{window.removeEventListener('scroll',update);window.removeEventListener('resize',update)};},[route]);return progress;}"
].join('\n'));
put(A+'src/navigation/recentDocuments.ts',[
"export type RecentDocument={route:string;title:string};",
"const key=(base:string)=>'pp:recent:'+base;",
"export function getRecent(base:string):RecentDocument[]{try{const v=JSON.parse(localStorage.getItem(key(base))||'[]');return Array.isArray(v)?v.filter(x=>typeof x?.route==='string'&&x.route.startsWith(base)&&typeof x.title==='string').slice(0,5):[]}catch{return[]}}",
"export function recordRecent(base:string,route:string,title:string){if(route===base)return;try{localStorage.setItem(key(base),JSON.stringify([{route,title},...getRecent(base).filter(x=>x.route!==route)].slice(0,5)))}catch{}}",
"export function clearRecent(base:string){try{localStorage.removeItem(key(base))}catch{}}"
].join('\n'));
put(A+'src/hooks/useDocumentInfo.ts',[
"import {useEffect,useState} from 'react';",
"export type DocInfo={text:string;path:string;date:string;route:string};",
"type Manifest={revision:string;sourceRef:string;documents:Record<string,DocInfo>};",
"export async function loadManifest(base:string):Promise<Manifest>{const r=await fetch(base+'pp-documents.json');if(!r.ok)throw Error('Document metadata unavailable');return r.json()}",
"export function useDocumentInfo(base:string,id:string){const [info,setInfo]=useState<{doc:DocInfo;revision:string;sourceRef:string}|null>(null);useEffect(()=>{let active=true;setInfo(null);void loadManifest(base).then(m=>{if(active&&m.documents[id])setInfo({doc:m.documents[id],revision:m.revision,sourceRef:m.sourceRef})}).catch(()=>{});return()=>{active=false}},[base,id]);return info;}"
].join('\n'));
put(A+'src/hooks/useBranchNavigation.ts',[
"import {useState} from 'react';",
"import {loadManifest} from './useDocumentInfo';",
"const main='/parcel-panic/docs/',dev=main+'development/';",
"export function useBranchNavigation(base:string,id:string){const [busy,setBusy]=useState(false);const other=base===dev?main:dev;return{busy,other,label:other===dev?'development':'main',async switchBranch(){setBusy(true);try{const manifest=await loadManifest(other);const route=manifest.documents[id]?.route;window.location.assign(route&&route.startsWith(other)?route:other)}catch{window.location.assign(other)}}};}"
].join('\n'));
put(A+'src/components/home/SectionCards.tsx',[
"import Link from '@docusaurus/Link';",
"import {sections,groups} from '../../navigation/sections';",
"import {getDocumentSlug} from '../../config/documents';",
"export default function SectionCards(){return <div className=\"pp-sections\">{groups.map(group=><section key={group}><h2>{group}</h2><div className=\"pp-section-grid\">{sections.filter(s=>s.group===group).map(s=><Link key={s.dir} to={getDocumentSlug(s.dir+'/index.md')||'/'} className=\"pp-section-card\"><strong>{s.title}</strong><span>{s.description}</span></Link>)}</div></section>)}</div>}"
].join('\n'));
put(A+'src/components/home/RecentDocuments.tsx',[
"import {useEffect,useState} from 'react';",
"import {getRecent,clearRecent,type RecentDocument} from '../../navigation/recentDocuments';",
"export default function RecentDocuments({base}:{base:string}){const [items,setItems]=useState<RecentDocument[]>([]);useEffect(()=>setItems(getRecent(base)),[base]);return items.length?<section className=\"pp-recent\"><h2>Недавно открытые</h2><ul>{items.map(item=><li key={item.route}><a href={item.route}>{item.title}</a></li>)}</ul><button type=\"button\" onClick={()=>{clearRecent(base);setItems([])}}>Очистить историю</button></section>:null}"
].join('\n'));
put(A+'src/theme/DocItem/Content/original.d.ts',"declare module '@theme-original/DocItem/Content' { import type {ComponentType} from 'react'; import type {Props} from '@theme/DocItem/Content'; const Content:ComponentType<Props>; export default Content; }");
put(A+'src/theme/DocItem/Content/index.tsx',[
"import {useEffect,useState} from 'react';",
"import useDocusaurusContext from '@docusaurus/useDocusaurusContext';",
"import {useDoc} from '@docusaurus/plugin-content-docs/client';",
"import type {Props} from '@theme/DocItem/Content';",
"import OriginalContent from '@theme-original/DocItem/Content';",
"import {useReadingMode} from '../../../hooks/useReadingMode';",
"import {useReadingProgress} from '../../../hooks/useReadingProgress';",
"import {useDocumentInfo} from '../../../hooks/useDocumentInfo';",
"import {useBranchNavigation} from '../../../hooks/useBranchNavigation';",
"import {recordRecent} from '../../../navigation/recentDocuments';",
"import SectionCards from '../../../components/home/SectionCards';",
"import RecentDocuments from '../../../components/home/RecentDocuments';",
"export default function DocItemContent(props:Props){",
" const {metadata}=useDoc(); const {siteConfig}=useDocusaurusContext(); const base=siteConfig.baseUrl;",
" const {reading,toggle}=useReadingMode(); const progress=useReadingProgress(metadata.permalink); const info=useDocumentInfo(base,metadata.id); const branch=useBranchNavigation(base,metadata.id); const [copied,setCopied]=useState('');",
" useEffect(()=>{recordRecent(base,metadata.permalink,metadata.title);setCopied('')},[base,metadata.permalink,metadata.title]);",
" return <><div className=\"pp-reading-progress\" aria-hidden=\"true\" style={{transform:'scaleX('+progress+')'}}/><div className=\"pp-doc-toolbar\"><button type=\"button\" aria-pressed={reading} onClick={toggle}>{reading?'Выйти из режима чтения':'Режим чтения'}</button><button type=\"button\" disabled={branch.busy} onClick={()=>void branch.switchBranch()}>Версия: {branch.label}</button></div><OriginalContent {...props}/>{metadata.id==='docs/index'&&<><SectionCards/><RecentDocuments base={base}/></>}{info&&<footer className=\"pp-doc-info\">Ветка: {info.sourceRef}{info.doc.date&&' · Обновлено: '+info.doc.date} · <a href={'https://github.com/djakuzi/parcel-panic/blob/'+info.revision+'/'+info.doc.path}>Исходник</a> · <button type=\"button\" onClick={async()=>{try{await navigator.clipboard.writeText(info.doc.text);setCopied('Скопировано')}catch{setCopied('Не удалось скопировать')}}}>Копировать Markdown</button><span role=\"status\"> {copied}</span></footer>}</>;",
"}"
].join('\n'));
let css=get(A+'src/css/custom.css');
const split=css.indexOf('.navbar__brand');
put(A+'src/styles/tokens.css',css.slice(0,split));
put(A+'src/styles/navbar.css',css.slice(split).split('\n').filter(l=>l.includes('.navbar__brand')||l.includes('.footer__copyright')).join('\n'));
put(A+'src/styles/markdown.css',css.slice(split).split('\n').filter(l=>l.includes('.markdown h1')).join('\n'));
put(A+'src/styles/sidebar.css',".theme-doc-sidebar-container { font-size: 0.94rem; }\n.pp-sidebar-heading {display:block;padding:.7rem .8rem .3rem; font-size:.72rem; text-transform:uppercase; letter-spacing:.08em; opacity:.7;}");
put(A+'src/styles/mermaid.css',".docusaurus-mermaid-container { overflow-x:auto; }");
put(A+'src/styles/reading.css',".pp-reading .theme-doc-sidebar-container,.pp-reading .theme-doc-toc-desktop,.pp-reading .theme-doc-toc-mobile { display:none!important; }\n.pp-reading .theme-doc-markdown {max-width:56rem;margin:auto;}\n.pp-reading-progress {position:fixed;top:0;left:0;width:100%;height:3px;z-index:1000;background:var(--ifm-color-primary);transform-origin:left;pointer-events:none;}\n.pp-doc-toolbar,.pp-doc-info {display:flex;flex-wrap:wrap;gap:.65rem;align-items:center;margin:.8rem 0;font-size:.85rem;}\n.pp-doc-toolbar button,.pp-doc-info button,.pp-recent button {background:var(--ifm-background-surface-color);color:var(--ifm-font-color-base);border:1px solid var(--ifm-color-emphasis-300);border-radius:5px;padding:.35rem .65rem;cursor:pointer;}");
put(A+'src/styles/navigation.css',".pp-section-grid {display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:.8rem;margin-bottom:1rem;}\n.pp-section-card {display:flex;flex-direction:column;gap:.4rem;padding:1rem;border:1px solid var(--ifm-color-emphasis-300);border-radius:6px;color:var(--ifm-font-color-base);}\n.pp-section-card span {font-size:.9rem;opacity:.8;}\n.pp-doc-info {border-top:1px solid var(--ifm-color-emphasis-300);padding-top:1rem;}");
put(A+'src/styles/index.css', ['tokens','navbar','sidebar','markdown','mermaid','reading','navigation'].map(s=>"@import './"+s+".css';").join('\n'));
fs.rmSync(A+'src/css',{recursive:true});
let config=get(A+'docusaurus.config.ts');
config=config.replace(/const repositoryRoot = resolve\(__dirname, '\.\.\/\.\.'\);[\s\S]*?const config: Config = \{/,[
"import { repositoryRoot, repositoryUrl, siteUrl } from './src/config/repository';",
"import { baseUrls, variant, sourceRef } from './src/config/branches';",
"import { rootDocuments, getDocumentSlug } from './src/config/documents';",
"import { generateSidebarItems } from './src/navigation/generateSidebarItems';",
"import buildMetadata from './src/config/buildMetadata';",
"const config: Config = {"
].join('\n'));
config=config.replace("url: 'https://djakuzi.github.io',","url: siteUrl,").replace("baseUrl: '/parcel-panic/docs/',","baseUrl: baseUrls[variant],\n  plugins: [buildMetadata],").replace(/      const rootSlugs: Record<string, string> = \{[\s\S]*?      return result;/,"      const slug = getDocumentSlug(path);\n      if (slug) result.frontMatter.slug = slug;\n      return result;");
config=config.replace("sidebarPath: './sidebars.ts',","sidebarPath: './sidebars.ts',\n          sidebarItemsGenerator: generateSidebarItems,").replace("./src/css/custom.css","./src/styles/index.css");
put(A+'docusaurus.config.ts',config);
json(A+'tsconfig.json',{extends:'@docusaurus/tsconfig',compilerOptions:{strict:true,noEmit:true},include:['**/*.ts','**/*.tsx'],exclude:['node_modules','build','.docusaurus']});
let test=get(A+'tests/site.test.mjs').replace("/\\/parcel-panic\\/docs\\/assets\\//","/\\/parcel-panic\\/docs\\/(?:development\\/)?assets\\//");
test=test.replace("'client/game/sections/game-mechanics/',","'client/game/sections/game-mechanics/', 'engine/', 'client/architecture/sections/match-flow/', 'code/', 'agents/game/', 'agents/engine/',");
test += "\ntest('document manifest includes source and branch-specific routes',()=>{const m=JSON.parse(readFileSync('build/pp-documents.json','utf8')); assert.ok(m.documents['engine/AGENTS'].text.includes('Engine')); assert.ok(m.documents['docs/game/sections/game-flow'].route.includes('/game/sections/game-flow/')); assert.ok(m.revision);});\n";
put(A+'tests/site.test.mjs',test);
