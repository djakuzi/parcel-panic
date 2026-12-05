const layers = {
  app: ['app', 'match', 'core', 'config'],
  match: ['match', 'game', 'engine', 'core', 'config'],
  game: ['game', 'engine'],
  engine: ['engine'],
  core: ['core', 'config'],
  config: ['config'],
};

const appLayers = {
  setup: ['setup', 'layouts', 'router', 'providers', 'stores', 'domain', 'shared'],
  router: ['router', 'view', 'overlay', 'domain', 'shared'],
  layouts: ['layouts', 'view', 'overlay', 'features', 'providers', 'stores', 'domain', 'shared'],
  view: ['view', 'features', 'providers', 'stores', 'domain', 'shared'],
  overlay: ['overlay', 'features', 'providers', 'stores', 'domain', 'shared'],
  providers: ['providers', 'features', 'stores', 'domain', 'shared'],
  features: ['features', 'stores', 'domain', 'shared'],
  stores: ['stores', 'domain', 'shared'],
  domain: ['domain'],
  shared: ['shared'],
};

export function checkEdge(from, to, typeOnly = false, specifier = '') {
  const physicalFrom = from,
    physicalTo = to;
  const normal = (p) =>
    p.replace(/^apps\/client\/src\//, '').replace(/^(game|engine)\/src\//, '$1/');
  from = normal(from);
  to = normal(to);
  if (from.startsWith('game/') && to.startsWith('engine/') && to !== 'engine/index.ts')
    return 'headless Game cannot import browser or private Engine API';
  if (
    from.startsWith('engine/') &&
    !from.startsWith('engine/browser/') &&
    !from.startsWith('engine/renderer/') &&
    (to.startsWith('engine/browser/') || to.startsWith('engine/renderer/'))
  )
    return 'headless Engine cannot import browser code';
  if (
    /^(game|engine)\/src\//.test(physicalTo) &&
    physicalFrom.split('/')[0] !== physicalTo.split('/')[0] &&
    specifier.startsWith('.')
  )
    return 'cross-package imports must use public package exports';
  if (from === 'main.ts') {
    return to === 'app/setup/bootstrap.ts' ? null : 'main may only import bootstrap';
  }

  const [source, area, feature] = from.split('/');
  const [target, targetArea, targetFeature] = to.split('/');
  if (!layers[source]?.includes(target)) return 'forbidden layer dependency';

  if (source !== target && ['game', 'engine', 'core', 'match'].includes(target)) {
    if (to !== target + '/index.ts' && !(source === 'match' && to === 'engine/browser/index.ts'))
      return 'use the target layer public index.ts';
  }

  if (source !== 'app') return null;

  if (!appLayers[area]) return 'unknown App area';

  if (target === 'match') {
    if (from === 'app/providers/sessionController.ts') return null;
    if (typeOnly) return null;
    return 'only the session provider and type imports may access Match';
  }

  if (target === 'core' && !['providers', 'features', 'stores', 'shared', 'setup'].includes(area)) {
    return 'App presentation and domain must not access Core directly';
  }

  if (target !== 'app') return null;
  if (!appLayers[area].includes(targetArea)) return 'forbidden App area dependency';

  if (area === 'features' && targetArea === 'features' && feature !== targetFeature) {
    return 'features must not import other features';
  }

  if (['view', 'overlay', 'layouts'].includes(area) && targetArea === 'providers') {
    if (to !== 'app/providers/sessionActions.ts') return 'use injected SessionActions only';
  }

  return null;
}

export function checkExternal(from, specifier) {
  from = from.replace(/^apps\/client\/src\//, '').replace(/^(game|engine)\/src\//, '$1/');
  const layer = from.split('/')[0];
  const allowed = {
    app: ['vue', 'pinia', 'vue-router'],
    core: from.startsWith('core/network/adapters/trystero/') ? ['trystero'] : [],
  };
  if (!allowed[layer]?.includes(specifier)) return 'external dependency is not allowed here';
  if (layer === 'app' && from.startsWith('app/domain/')) return 'domain must be framework-free';
  return null;
}
