import { relative, resolve, sep } from 'node:path';
import type { Config } from '@docusaurus/types';
import type { Options, ThemeConfig } from '@docusaurus/preset-classic';
import { themes as prismThemes } from 'prism-react-renderer';

const repositoryRoot = resolve(__dirname, '../..');
const repositoryUrl = 'https://github.com/djakuzi/parcel-panic';
const sourceRef = process.env.DOCS_SOURCE_REF || 'development';
const rootDocuments = [
  'README.md',
  'CONTRIBUTING.md',
  'CHANGELOG.md',
  'AGENTS.md',
  'apps/client/AGENTS.md',
  'apps/documentation/AGENTS.md',
];

const config: Config = {
  title: 'Parcel Panic',
  tagline: 'Sector 07 — техническая документация',
  url: 'https://djakuzi.github.io',
  baseUrl: '/parcel-panic/docs/',
  trailingSlash: true,
  favicon: 'img/favicon.svg',
  organizationName: 'djakuzi',
  projectName: 'parcel-panic',
  onBrokenLinks: 'throw',
  i18n: { defaultLocale: 'ru', locales: ['ru'] },
  markdown: {
    format: 'md',
    mermaid: true,
    hooks: { onBrokenMarkdownLinks: 'throw' },
    async parseFrontMatter(params) {
      const result = await params.defaultParseFrontMatter(params);
      const path = relative(repositoryRoot, resolve(params.filePath)).split(sep).join('/');
      const rootSlugs: Record<string, string> = {
        'README.md': '/about',
        'CONTRIBUTING.md': '/contributing',
        'CHANGELOG.md': '/changelog',
        'AGENTS.md': '/agents/general',
        'apps/client/AGENTS.md': '/agents/client',
        'apps/documentation/AGENTS.md': '/agents/documentation',
      };
      if (rootSlugs[path]) result.frontMatter.slug = rootSlugs[path];
      else if (path.startsWith('docs/') && !result.frontMatter.slug) {
        result.frontMatter.slug = '/' + path.slice(5).replace(/(?:\/index)?\.md$/, '');
      }
      return result;
    },
  },
  presets: [
    [
      'classic',
      {
        docs: {
          path: '../..',
          include: ['docs/**/*.md', ...rootDocuments],
          routeBasePath: '/',
          sidebarPath: './sidebars.ts',
          editUrl: repositoryUrl + '/edit/' + sourceRef + '/',
          sidebarCollapsed: true,
        },
        blog: false,
        pages: false,
        theme: { customCss: './src/css/custom.css' },
      } satisfies Options,
    ],
  ],
  themes: [
    '@docusaurus/theme-mermaid',
    [
      '@easyops-cn/docusaurus-search-local',
      {
        hashed: true,
        docsDir: '../../docs',
        indexDocs: true,
        indexBlog: false,
        indexPages: false,
        docsRouteBasePath: '/',
        language: ['en', 'ru'],
      },
    ],
  ],
  themeConfig: {
    colorMode: { defaultMode: 'dark', respectPrefersColorScheme: true },
    navbar: {
      title: 'PP / 07',
      logo: { alt: 'Parcel Panic', src: 'img/favicon.svg' },
      items: [
        { to: '/', label: 'Документация', position: 'left', exact: true },
        { to: '/client/', label: 'Клиент', position: 'left' },
        { href: 'https://djakuzi.github.io/parcel-panic/', label: 'Играть', position: 'right' },
        { href: repositoryUrl, label: 'GitHub', position: 'right' },
      ],
    },
    footer: {
      style: 'dark',
      copyright: 'PARCEL PANIC / SECTOR 07 — ANOMALY LOGISTICS DIVISION',
    },
    prism: { theme: prismThemes.github, darkTheme: prismThemes.dracula, additionalLanguages: ['bash', 'json'] },
  } satisfies ThemeConfig,
};

export default config;
