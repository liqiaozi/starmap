// @ts-check
// `@type` JSDoc annotations allow editor autocompletion and type checking
// (when paired with `@ts-check`).
// There are various equivalent ways to declare your Docusaurus config.
// See: https://docusaurus.io/docs/api/docusaurus-config

import {themes as prismThemes} from 'prism-react-renderer';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

/** @type {import('@docusaurus/types').Config} */
const config = {
    // 网站标题
    title: 'StarMap',
    // 网站标语
    tagline: '探索无界，逻辑有形',
    // 网站图标
    favicon: 'img/favicon.ico',

    // 域名
    url: 'https://liqiaozi.github.io',
    // 上下文路径
    baseUrl: '/starmap/',

    future: {
        v4: true, // Improve compatibility with the upcoming Docusaurus v4
    },

    organizationName: 'liqiaozi', // Usually your GitHub org/user name.
    projectName: 'starmap', // Usually your repo name.

    onBrokenLinks: 'ignore',
    onBrokenMarkdownLinks: 'ignore',

    // Even if you don't use internationalization, you can use this field to set
    // useful metadata like html lang. For example, if your site is Chinese, you
    // may want to replace "en" with "zh-Hans".
    i18n: {
        defaultLocale: 'zh-Hans',
        locales: ['zh-Hans'],
    },

    presets: [
        [
            'classic',
            /** @type {import('@docusaurus/preset-classic').Options} */
            ({
                docs: {
                    sidebarPath: './sidebars.js',
                    showLastUpdateTime: true,
                    // Please change this to your repo.
                    // Remove this to remove the "edit this page" links.
                    editUrl:
                        'https://github.com/liqiaozi/starmap/tree/main/',
                },
                blog: {
                    showReadingTime: true,
                    feedOptions: {
                        type: ['rss', 'atom'],
                        xslt: true,
                    },
                    // Please change this to your repo.
                    // Remove this to remove the "edit this page" links.
                    editUrl:
                        'https://github.com/liqiaozi/starmap/tree/main/',
                    // Useful options to enforce blogging best practices
                    onInlineTags: 'warn',
                    onInlineAuthors: 'warn',
                    onUntruncatedBlogPosts: 'warn',
                },
                theme: {
                    customCss: './src/css/custom.css',
                },
            }),
        ],
    ],

    themes: [
        [
            require.resolve('@easyops-cn/docusaurus-search-local'),
            {
                hashed: true,
                language: ['zh', 'en'],
                indexBlog: false,
                docsRouteBasePath: '/',
            },
        ],
    ],
    themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
        ({
            // Replace with your project's social card
            // image: 'img/docusaurus-social-card.jpg',
            colorMode: {
                respectPrefersColorScheme: true,
            },
            navbar: {
                title: 'StarMap-星图',
                logo: {
                    alt: 'My Site Logo',
                    src: 'img/logo.svg',
                },
                items: [
                    {
                        type: 'docSidebar',
                        label: 'Tutorial',
                        sidebarId: 'tutorialSidebar',
                        position: 'left',

                    },
                    {
                        label: 'Blog',
                        to: '/blog',
                        position: 'left'
                    },
                    {
                        type: 'dropdown',
                        label: '大模型',
                        position: 'left',
                        items: [
                            {
                                type: 'docSidebar',
                                label: 'Agent',
                                sidebarId: 'agentSidebar'
                            },
                            {
                                type: 'docSidebar',
                                label: 'Tutorial',
                                sidebarId: 'tutorialSidebar'

                            },
                            {
                                label: 'Harness工程',
                                href: 'https://github.com/liqiaozi/starmap',
                            }
                            // ... more items
                        ],
                    },
                    {
                        type: 'search',
                        position: 'right',
                    },
                ],
            },
            footer: {
                logo: {
                    alt: 'My Site Logo',
                    src: 'img/logo.svg',
                    width: 38,
                    height: 38,
                },
                style: 'light',
                copyright: `Copyright © ${new Date().getFullYear()} StarMap, All rights reserved. Built with Docusaurus.`,
            },
            prism: {
                theme: prismThemes.github,
                darkTheme: prismThemes.dracula,
            },
        }),
};

export default config;
