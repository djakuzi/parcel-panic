import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, relative, sep, join } from 'node:path';
import { pathToFileURL } from 'node:url';

function inside(parent, child) {
  const rel = relative(parent, child);
  return rel === '' || (!rel.startsWith('..' + sep) && rel !== '..' && !resolve(parent, rel).startsWith(parent + sep + '..'));
}

function inspectTree(root) {
  if (!lstatSync(root).isDirectory()) throw Error('Expected directory: ' + root);
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) inspectTree(path);
    else if (!entry.isFile()) throw Error('Unsupported artifact entry: ' + path);
  }
}

function requireFile(root, path) {
  const target = join(root, path);
  if (!existsSync(target) || !lstatSync(target).isFile()) throw Error('Missing artifact file: ' + target);
}

export function assemblePages(clientPath, docsPath, outputPath, developmentPath) {
  const client = resolve(clientPath), docs = resolve(docsPath), output = resolve(outputPath);
  for (const [a, b] of [[client, docs], [client, output], [docs, output]]) {
    if (inside(a, b) || inside(b, a)) throw Error('Artifact directories must be disjoint.');
  }
  const development = developmentPath ? resolve(developmentPath) : null;
  if (development) {
    for (const dir of [client, docs, output]) if (inside(dir, development) || inside(development, dir)) throw Error('Development artifact must be disjoint.');
    inspectTree(development);
    for (const file of ['index.html','404.html','client/index.html','pp-documents.json']) requireFile(development,file);
    if (!readFileSync(join(development,'index.html'),'utf8').includes('/parcel-panic/docs/development/assets/')) throw Error('Invalid development base URL.');
    if (existsSync(join(docs,'development'))) throw Error('Documentation development mount collision.');
  }
  inspectTree(client);
  inspectTree(docs);
  for (const file of ['index.html', 'standalone.html']) requireFile(client, file);
  for (const file of ['index.html', '404.html', 'client/index.html', 'img/favicon.svg']) requireFile(docs, file);
  if (!readFileSync(join(docs, 'index.html'), 'utf8').includes('/parcel-panic/docs/assets/')) {
    throw Error('Documentation base URL must be /parcel-panic/docs/.');
  }
  if (!readdirSync(docs).some(name => /^search-index.*\.json$/.test(name))) throw Error('Missing documentation search index.');
  if (existsSync(join(client, 'docs'))) throw Error('Client artifact collides with docs mount.');
  if (existsSync(output)) throw Error('Pages output must not exist.');
  mkdirSync(output, { recursive: true });
  cpSync(client, output, { recursive: true, errorOnExist: true, force: false });
  cpSync(docs, join(output, 'docs'), { recursive: true, errorOnExist: true, force: false });
  if (development) cpSync(development, join(output, 'docs/development'), { recursive: true, errorOnExist: true, force: false });
  writeFileSync(join(output, '.nojekyll'), '');
  console.log('Assembled game at /parcel-panic/ and documentation at /parcel-panic/docs/.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.length !== 3 && args.length !== 4) throw Error('Usage: node assemble-pages.mjs CLIENT DOCS OUTPUT [DEVELOPMENT]');
  assemblePages(...args);
}
