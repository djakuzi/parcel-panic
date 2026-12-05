import { relative, resolve, sep } from 'node:path';
import type { Config } from '@docusaurus/types';
import type { Options, ThemeConfig } from '@docusaurus/preset-classic';
import { themes as prismThemes } from 'prism-react-renderer';

import { repositoryRoot, repositoryUrl, siteUrl } from './src/config/repository';
import { baseUrls, variant, sourceRef } from './src/config/branches';
import { rootDocuments, getDocumentSlug } from './src/config/documents';
import { generateSidebarItems } from './src/navigation/generateSidebarItems';
import buildMetadata from './src/config/buildMetadata';
import overviewCards from './src/remark/overviewCards';
const config: Config = {
  title: 'Parcel Panic',
  tagline: 'Sector 07 — техническая документация',
  url: siteUrl,
  baseUrl: baseUrls[variant],
  plugins: [buildMetadata],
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
      const slug = getDocumentSlug(path);
      if (slug) result.frontMatter.slug = slug;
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
          sidebarItemsGenerator: generateSidebarItems,
          beforeDefaultRemarkPlugins: [[overviewCards, { repositoryRoot }]],
          editUrl: repositoryUrl + '/edit/' + sourceRef + '/',
          sidebarCollapsed: true,
        },
        blog: false,
        pages: false,
        theme: { customCss: './src/styles/index.css' },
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
