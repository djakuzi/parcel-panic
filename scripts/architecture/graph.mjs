import { posix } from 'node:path';
import ts from 'typescript';
import { parse } from 'vue/compiler-sfc';
import { checkEdge, checkExternal } from './policy.mjs';

function literal(node) {
  return node && ts.isStringLiteralLike(node) ? node.text : null;
}

function allNamedTypes(clause) {
  return (
    !!clause &&
    ts.isNamedImports(clause) &&
    clause.elements.length > 0 &&
    clause.elements.every((element) => element.isTypeOnly)
  );
}

export function scanImports(path, source) {
  const dependencies = [];
  const errors = [];
  const add = (specifier, typeOnly = false) => {
    if (specifier === null) errors.push(path + ': non-literal module dependency');
    else dependencies.push({ specifier, typeOnly });
  };

  function scan(code) {
    const ast = ts.createSourceFile(
      path + '.ts',
      code,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TS,
    );
    function visit(node) {
      if (ts.isImportDeclaration(node)) {
        const clause = node.importClause;
        add(
          literal(node.moduleSpecifier),
          !!clause && (clause.isTypeOnly || (!clause.name && allNamedTypes(clause.namedBindings))),
        );
      } else if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
        add(
          literal(node.moduleSpecifier),
          node.isTypeOnly ||
            (!!node.exportClause &&
              ts.isNamedExports(node.exportClause) &&
              node.exportClause.elements.length > 0 &&
              node.exportClause.elements.every((element) => element.isTypeOnly)),
        );
      } else if (
        ts.isImportEqualsDeclaration(node) &&
        ts.isExternalModuleReference(node.moduleReference)
      ) {
        add(literal(node.moduleReference.expression), node.isTypeOnly);
      } else if (ts.isImportTypeNode(node)) {
        add(ts.isLiteralTypeNode(node.argument) ? literal(node.argument.literal) : null, true);
      } else if (ts.isCallExpression(node)) {
        const expression = node.expression;
        if (
          expression.kind === ts.SyntaxKind.ImportKeyword ||
          (ts.isIdentifier(expression) && expression.text === 'require')
        ) {
          add(literal(node.arguments[0]));
        } else if (
          ts.isPropertyAccessExpression(expression) &&
          expression.expression.getText(ast) === 'import.meta' &&
          expression.name.text.startsWith('glob')
        ) {
          errors.push(path + ': import.meta.glob requires an explicit architecture policy');
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(ast);
  }

  if (path.endsWith('.vue')) {
    const result = parse(source, { filename: path });
    for (const error of result.errors) errors.push(path + ': ' + String(error));
    for (const block of [result.descriptor.script, result.descriptor.scriptSetup]) {
      if (!block) continue;
      if (block.src) add(block.src);
      scan(block.content);
    }
  } else if (path.endsWith('.ts') || path.endsWith('.js')) {
    scan(source);
  }

  return { dependencies, errors };
}

function resolveLocal(from, specifier, modules) {
  const path = posix.normalize(posix.join(posix.dirname(from), specifier));
  const candidates = [path.replace(/\.js$/, '.ts'), path, path + '.ts', path + '/index.ts'];
  return candidates.find((candidate) => modules.has(candidate));
}

export function checkModules(modules) {
  const errors = [];
  const graph = new Map();
  for (const [from, source] of modules) {
    graph.set(from, []);
    const scanned = scanImports(from, source);
    errors.push(...scanned.errors);
    for (const { specifier, typeOnly } of scanned.dependencies) {
      const packages = {
        '@parcel-panic/game': 'game/src/index.ts',
        '@parcel-panic/engine': 'engine/src/index.ts',
        '@parcel-panic/engine/browser': 'engine/src/browser/index.ts',
      };
      if (!specifier.startsWith('.') && !Object.hasOwn(packages, specifier)) {
        const reason = checkExternal(from, specifier);
        if (reason) errors.push(from + ' -> ' + specifier + ': ' + reason);
        continue;
      }
      const to = Object.hasOwn(packages, specifier)
        ? modules.has(packages[specifier])
          ? packages[specifier]
          : undefined
        : resolveLocal(from, specifier, modules);
      if (!to) {
        errors.push(from + ' -> ' + specifier + ': unresolved local dependency');
        continue;
      }
      graph.get(from).push(to);
      const reason = checkEdge(from, to, typeOnly, specifier);
      if (reason) errors.push(from + ' -> ' + to + ': ' + reason);
    }
  }

  const active = new Set();
  const done = new Set();
  const stack = [];
  function visit(path) {
    if (done.has(path)) return;
    if (active.has(path)) {
      errors.push('dependency cycle: ' + [...stack.slice(stack.indexOf(path)), path].join(' -> '));
      return;
    }
    active.add(path);
    stack.push(path);
    for (const target of graph.get(path) ?? []) visit(target);
    stack.pop();
    active.delete(path);
    done.add(path);
  }
  for (const path of graph.keys()) visit(path);
  return {
    errors: [...new Set(errors)],
    edges: [...graph.values()].reduce((n, edges) => n + edges.length, 0),
  };
}
