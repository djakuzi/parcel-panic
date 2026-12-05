import type { Plugin } from '@docusaurus/types';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { repositoryRoot } from './repository';
import { rootDocuments, getDocumentSlug } from './documents';
import { sourceRef, baseUrls, variant } from './branches';
function git(args: string[],fallback='') { try {return execFileSync('git',args,{cwd:repositoryRoot,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()||fallback;}catch{return fallback;} }
export const revision = git(['rev-parse','HEAD'],sourceRef);
function walk(dir: string): string[] {return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const p=resolve(dir,e.name);return e.isDirectory()?walk(p):e.name.endsWith('.md')?[p]:[];});}
export default function buildMetadata(): Plugin { return { name:'pp-build-metadata', async postBuild({outDir}) {
  const files=[...walk(resolve(repositoryRoot,'docs')),...rootDocuments.map(p=>resolve(repositoryRoot,p))];
  const documents=Object.fromEntries(files.map(file=>{const p=relative(repositoryRoot,file).replaceAll('\\','/'); const slug=getDocumentSlug(p);return [p.replace(/\.md$/,''),{text:readFileSync(file,'utf8'),path:p,date:git(['log','-1','--format=%cs','--',p]),route:baseUrls[variant]+(slug==='/'?'':slug?.slice(1)+'/')}];}));
  writeFileSync(resolve(outDir,'pp-documents.json'),JSON.stringify({revision,sourceRef,documents}));
} }; }
