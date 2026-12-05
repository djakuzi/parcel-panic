const layers = {
  app: ['app', 'game', 'core', 'config'],
  game: ['game', 'engine', 'core', 'config'],
  engine: ['engine', 'core', 'config'],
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

export function checkEdge(from, to, typeOnly = false) {
  if (from === 'main.ts') {
    return to === 'app/setup/bootstrap.ts' ? null : 'main may only import bootstrap';
  }

  const [source, area, feature] = from.split('/');
  const [target, targetArea, targetFeature] = to.split('/');
  if (!layers[source]?.includes(target)) return 'forbidden layer dependency';

  if (source !== target && ['game', 'engine', 'core'].includes(target)) {
    if (to !== target + '/index.ts') return 'use the target layer public index.ts';
  }

  if (source !== 'app') return null;

  if (!appLayers[area]) return 'unknown App area';

  if (target === 'game') {
    if (from === 'app/providers/sessionController.ts') return null;
    if (area === 'domain' && typeOnly) return null;
    return 'only session controller or domain type imports may access Game';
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
  const layer = from.split('/')[0];
  const allowed = {
    app: ['vue', 'pinia', 'vue-router'],
    core: from.startsWith('core/network/adapters/trystero/') ? ['trystero'] : [],
  };
  if (!allowed[layer]?.includes(specifier)) return 'external dependency is not allowed here';
  if (layer === 'app' && from.startsWith('app/domain/')) return 'domain must be framework-free';
  return null;
}
