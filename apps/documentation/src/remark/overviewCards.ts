import { relative, sep } from 'node:path';

interface Node {
  type: string;
  ordered?: boolean;
  children?: Node[];
  data?: { hProperties?: Record<string, unknown> };
}

export default function overviewCards({ repositoryRoot }: { repositoryRoot: string }) {
  const pages = new Set([
    'README.md',
    'CONTRIBUTING.md',
    'docs/project/workflow/index.md',
    'docs/project/agents/index.md',
  ]);
  return (tree: Node, file: { path: string }) => {
    const path = relative(repositoryRoot, file.path).split(sep).join('/');
    if (!pages.has(path)) return;
    for (const node of tree.children ?? []) {
      if (
        node.type !== 'list' ||
        node.ordered ||
        !node.children?.length ||
        !node.children.every((item) => item.children?.[0]?.children?.[0]?.type === 'link')
      ) continue;
      node.data = {
        ...node.data,
        hProperties: { ...node.data?.hProperties, className: ['pp-overview-cards'] },
      };
    }
  };
}
