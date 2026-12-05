import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {
  documentation: [
    { type: 'doc', id: 'docs/index', label: 'Документация' },
    {
      type: 'category',
      label: 'Клиент',
      link: { type: 'doc', id: 'docs/client/index' },
      items: [
        {
          type: 'category',
          label: 'Архитектура',
          link: { type: 'doc', id: 'docs/client/architecture/index' },
          items: [
            'docs/client/architecture/sections/architecture',
            'docs/client/architecture/rules/dependencies',
            'docs/client/architecture/sections/networking',
          ],
        },
        {
          type: 'category',
          label: 'Игровой дизайн',
          link: { type: 'doc', id: 'docs/client/game/index' },
          items: ['docs/client/game/sections/game-design', 'docs/client/game/sections/game-mechanics'],
        },
        {
          type: 'category',
          label: 'Интерфейс',
          link: { type: 'doc', id: 'docs/client/interface/index' },
          items: ['docs/client/interface/sections/design-system'],
        },
        {
          type: 'category',
          label: 'Стиль кода',
          link: { type: 'doc', id: 'docs/client/code/index' },
          items: ['docs/client/code/rules/code-style'],
        },
        {
          type: 'category',
          label: 'Тестирование',
          link: { type: 'doc', id: 'docs/client/testing/index' },
          items: ['docs/client/testing/sections/testing'],
        },
        'docs/client/projectSetup/index',
        {
          type: 'category',
          label: 'Состояние проекта',
          link: { type: 'doc', id: 'docs/client/projectState/index' },
          items: [
            'docs/client/projectState/sections/project-state',
            'docs/client/projectState/sections/known-issues',
            'docs/client/projectState/sections/roadmap',
          ],
        },
      ],
    },
    {
      type: 'category',
      label: 'Процесс работы',
      link: { type: 'doc', id: 'docs/workflow/index' },
      items: [
        'CONTRIBUTING',
        'docs/workflow/rules/documentation',
        'docs/workflow/sections/decisions',
        'docs/workflow/sections/deployment',
        'CHANGELOG',
      ],
    },
    {
      type: 'category',
      label: 'AI-агенты',
      link: { type: 'doc', id: 'docs/agents/index' },
      items: [
        'docs/agents/rules/agent-work',
        'docs/agents/rules/skills',
        'docs/agents/sections/client-skills',
        'AGENTS',
        'apps/client/AGENTS',
        'apps/documentation/AGENTS',
      ],
    },
    'docs/documentation/index',
    { type: 'doc', id: 'README', label: 'О проекте' },
  ],
};

export default sidebars;
