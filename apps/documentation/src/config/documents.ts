export const rootSlugs: Record<string, string> = { 'README.md': '/about', 'CONTRIBUTING.md': '/contributing', 'CHANGELOG.md': '/changelog', 'AGENTS.md': '/agents/general', 'apps/client/AGENTS.md': '/agents/client', 'apps/documentation/AGENTS.md': '/agents/documentation', 'engine/AGENTS.md': '/agents/engine', 'game/AGENTS.md': '/agents/game' };
export const rootDocuments = Object.keys(rootSlugs);
const legacy: Record<string,string> = {
  "docs/project/agents/index.md": "/agents",
  "docs/project/agents/rules/agent-work.md": "/agents/rules/agent-work",
  "docs/project/agents/rules/skills.md": "/agents/rules/skills",
  "docs/project/agents/sections/client-skills.md": "/agents/sections/client-skills",
  "docs/apps/client/architecture/index.md": "/client/architecture",
  "docs/apps/client/architecture/rules/dependencies.md": "/client/architecture/rules/dependencies",
  "docs/apps/client/architecture/sections/architecture.md": "/client/architecture/sections/architecture",
  "docs/apps/client/architecture/sections/networking.md": "/client/architecture/sections/networking",
  "docs/apps/client/code/index.md": "/client/code",
  "docs/apps/client/code/rules/code-style.md": "/client/code/rules/code-style",
  "docs/game/index.md": "/client/game",
  "docs/game/sections/game-design.md": "/client/game/sections/game-design",
  "docs/game/sections/game-mechanics.md": "/client/game/sections/game-mechanics",
  "docs/apps/client/index.md": "/client",
  "docs/apps/client/interface/index.md": "/client/interface",
  "docs/apps/client/interface/sections/design-system.md": "/client/interface/sections/design-system",
  "docs/apps/client/projectSetup/index.md": "/client/projectSetup",
  "docs/project/projectState/index.md": "/client/projectState",
  "docs/project/projectState/sections/known-issues.md": "/client/projectState/sections/known-issues",
  "docs/project/projectState/sections/project-state.md": "/client/projectState/sections/project-state",
  "docs/project/projectState/sections/roadmap.md": "/client/projectState/sections/roadmap",
  "docs/apps/client/testing/index.md": "/client/testing",
  "docs/apps/client/testing/sections/testing.md": "/client/testing/sections/testing",
  "docs/apps/documentation/index.md": "/documentation",
  "docs/project/workflow/index.md": "/workflow",
  "docs/project/workflow/rules/documentation.md": "/workflow/rules/documentation",
  "docs/project/workflow/sections/decisions.md": "/workflow/sections/decisions",
  "docs/project/workflow/sections/deployment.md": "/workflow/sections/deployment"
};
export function getDocumentSlug(path: string): string | undefined {
  if (path === 'docs/index.md') return '/';
  if (rootSlugs[path]) return rootSlugs[path];
  if (legacy[path]) return legacy[path];
  if (!path.startsWith('docs/') || !path.endsWith('.md')) return undefined;
  return '/' + path.slice(5).replace(/^(apps|project)\//, '').replace(/(?:\/index)?\.md$/, '');
}
