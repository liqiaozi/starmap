import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import styles from './index.module.css';

const ArrowIcon = () => (
    <svg
        className={styles.cardLinkArrow}
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true">
        <path
            d="M4 12L12 4M12 4H5.6M12 4V10.4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

const CardGroups = [
    {
        title: '开始使用',
        links: [
            {label: 'Tutorial 入门', to: '/docs/tutorial/intro'},
            {label: '博客文章', to: '/blog'},
            {label: '大模型指南', to: '/docs/agent-guide/intro'},
        ],
    },
    {
        title: '大模型精进',
        links: [
            {label: '大模型基础', to: '/docs/agent-guide/01-基础/1.1 大模型基础'},
            {label: '提示词工程', to: '/docs/agent-guide/02-提示词与上下文/2.1 提示词工程'},
            {label: '推理决策', to: '/docs/agent-guide/03-推理决策/3.1 ReAct'},
            {label: '记忆与 RAG', to: '/docs/agent-guide/04-记忆与RAG/4.1 记忆系统'},
        ],
    },
    {
        title: '工具系统',
        links: [
            {label: 'Function Calling', to: '/docs/agent-guide/05-工具系统/5.1 Function-Calling'},
            {label: 'MCP', to: '/docs/agent-guide/05-工具系统/5.4 MCP'},
            {label: 'Skills', to: '/docs/agent-guide/05-工具系统/5.5 Skills'},
            {label: '运行时', to: '/docs/agent-guide/06-运行时/6.1 Loop引擎'},
        ],
    },
    {
        title: '安全与运维',
        links: [
            {label: '安全控制', to: '/docs/agent-guide/08-安全控制/8.1 安全防御'},
            {label: '评估体系', to: '/docs/agent-guide/09-评估运维/9.1 评估体系'},
            {label: '可观测性', to: '/docs/agent-guide/09-评估运维/9.2 可观测性'},
            {label: '部署与运维', to: '/docs/agent-guide/09-评估运维/9.3 部署与运维'},
        ],
    },
    {
        title: '资源',
        links: [
            {
                label: 'GitHub 仓库',
                href: 'https://github.com/liqiaozi/starmap',
                external: true,
            },
            {label: 'Agent 指南', to: '/docs/agent-guide/intro'},
            {label: '多 Agent 协作', to: '/docs/agent-guide/07-多Agent/7.1 多Agent协作'},
        ],
    },
];

const WhyCards = [
    {
        label: '知识沉淀',
        description: '在学习与实践中积累经验，打磨扎实的技术内功',
        icon: (
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path
                    d="M17.3337 3.99902V13.3324H25.3337L14.667 27.999V18.6657H6.66699L17.3337 3.99902Z"
                    className={styles.whyIconPath}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        ),
    },
    {
        label: '分享 & 开放',
        description: '将思考与解决方案开源共享，助力他人，也照亮自己',
        icon: (
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M12.5664 12H15.5996" className={styles.whyIconPath} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M12.5664 17.333H22.5171" className={styles.whyIconPath} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M12.5664 22.667H22.5171" className={styles.whyIconPath} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="8.76855" y="3.67871" width="20.6312" height="24.6722" rx="2" className={styles.whyIconPath} strokeWidth="2" />
                <path d="M8.60445 17.6113L3.21655 17.6113C3.09911 17.6113 3.00391 17.7065 3.00391 17.824V25.4746C3.00391 27.0627 4.29131 28.3501 5.87941 28.3501V28.3501C7.46751 28.3501 8.75492 27.0627 8.75492 25.4746V23.1274" className={styles.whyIconPath} strokeWidth="2" strokeLinecap="round" />
                <path d="M6.20703 28.3496H13.3685" className={styles.whyIconPath} strokeWidth="2" strokeLinecap="round" />
            </svg>
        ),
    },
    {
        label: '成长提升',
        description: '持续迭代自我，在技术更新、业务演进中不断成长',
        icon: (
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M16 20.0007H7.33333C6.44928 20.0007 5.60143 19.6495 4.97631 19.0243C4.35119 18.3992 4 17.5514 4 16.6673C4 15.7833 4.35119 14.9354 4.97631 14.3103C5.60143 13.6852 6.44928 13.334 7.33333 13.334H8" className={styles.whyIconPath} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M20.0002 16V24.6667C20.0002 25.5507 19.649 26.3986 19.0239 27.0237C18.3987 27.6488 17.5509 28 16.6668 28C15.7828 28 14.9349 27.6488 14.3098 27.0237C13.6847 26.3986 13.3335 25.5507 13.3335 24.6667V24" className={styles.whyIconPath} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M16 12H24.6667C25.5507 12 26.3986 12.3512 27.0237 12.9763C27.6488 13.6014 28 14.4493 28 15.3333C28 16.2174 27.6488 17.0652 27.0237 17.6904C26.3986 18.3155 25.5507 18.6667 24.6667 18.6667H24" className={styles.whyIconPath} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M12 16V7.33333C12 6.44928 12.3512 5.60143 12.9763 4.97631C13.6014 4.35119 14.4493 4 15.3333 4C16.2174 4 17.0652 4.35119 17.6904 4.97631C18.3155 5.60143 18.6667 6.44928 18.6667 7.33333V8" className={styles.whyIconPath} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        ),
    },
    {
        label: '开放工具链',
        description: '以开放的工具链与协作方式，让知识在流动中产生更大的价值',
        icon: (
            <svg width="32" height="33" viewBox="0 0 32 33" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <rect x="4.21191" y="5.48926" width="9.42373" height="9.42373" rx="2" className={styles.whyIconPath} strokeWidth="2" />
                <rect x="16.4422" y="8.47931" width="9.42373" height="9.42373" rx="2" transform="rotate(-30 16.4422 8.47931)" className={styles.whyIconPath} strokeWidth="2" />
                <rect x="4.21191" y="19.4453" width="9.42373" height="9.42373" rx="2" className={styles.whyIconPath} strokeWidth="2" />
                <rect x="18.166" y="19.4453" width="9.42373" height="9.42373" rx="2" className={styles.whyIconPath} strokeWidth="2" />
            </svg>
        ),
    },
];

const WhyParagraphs = [
    {
        title: '知识沉淀',
        content:
            '在学习与实践中积累经验，打磨扎实的技术内功。把零散的思考整理成体系化的文档，让每一次踩坑都成为下一次的垫脚石。',
    },
    {
        title: '分享 & 开放',
        content:
            '将思考与解决方案开源共享，助力他人，也照亮自己。开放的工具链与协作方式，让知识在流动中产生更大的价值。',
    },
    {
        title: '成长提升',
        content:
            '持续迭代自我，在技术更新、业务演进中不断成长。以工程化的方式审视大模型的每一次进化，让探索有迹可循。',
    },
];

function HomeCard({title, links}) {
    return (
        <div className={styles.cardGridItem}>
            <div className={styles.card}>
                <a href="#" className={styles.cardTitle} onClick={(e) => e.preventDefault()}>
                    {title}
                </a>
                <div className={styles.cardLinks}>
                    {links.map((link) =>
                        link.external ? (
                            <a
                                key={link.label}
                                href={link.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.cardLink}>
                                {link.label}
                                <ArrowIcon />
                            </a>
                        ) : (
                            <Link key={link.label} to={link.to} className={styles.cardLink}>
                                {link.label}
                                <ArrowIcon />
                            </Link>
                        ),
                    )}
                </div>
            </div>
        </div>
    );
}

function HomepageHero() {
    const {siteConfig} = useDocusaurusContext();
    return (
        <div className={styles.heroContainer}>
            <div className={styles.heroText}>
                <Heading as="h1" className={styles.heroTitle}>
                    {siteConfig.title}
                </Heading>
                <p className={styles.heroSubtitle}>
                    {siteConfig.tagline}
                </p>
            </div>
        </div>
    );
}

function CardGrid() {
    return (
        <div className={styles.cardGrid}>
            {CardGroups.map((group) => (
                <HomeCard key={group.title} {...group} />
            ))}
            <div className={styles.cardGridItem}>
                <div className={styles.cardCta}>
                    <h3 className={styles.cardCtaTitle}>开始探索星图</h3>
                    <Link className={styles.ctaButton} to="/docs/agent-guide/intro">
                        立即开始
                    </Link>
                </div>
            </div>
        </div>
    );
}

function WhySection() {
    const blocksImg = useBaseUrl('/img/home/blocks.png');
    return (
        <>
            <div className={styles.sectionHeader}>
                <Heading as="h2" className={styles.sectionTitle}>
                    Why StarMap?
                </Heading>
                <p className={styles.sectionSubtitle}>
                    探索无界，逻辑有形 —— 记录、沉淀与分享大模型工程的实践之路
                </p>
            </div>
            <div className={styles.why}>
                <div className={styles.whyImgCard}>
                    <img src={blocksImg} alt="装饰图像" />
                </div>
                <div className={styles.whyCards}>
                    {WhyCards.map((card) => (
                        <div key={card.label} className={styles.whyCard}>
                            <div className={styles.whyCardHeader}>
                                {card.icon}
                                <span className={styles.whyCardTitle}>{card.label}</span>
                            </div>
                            <p className={styles.whyCardDesc}>{card.description}</p>
                        </div>
                    ))}
                </div>
            </div>
            <div className={styles.twoColParagraph}>
                {WhyParagraphs.map((item) => (
                    <div key={item.title} className={styles.twoColItem}>
                        <span>{item.title}</span>
                        <p>{item.content}</p>
                    </div>
                ))}
            </div>
        </>
    );
}

export default function Home() {
    const {siteConfig} = useDocusaurusContext();
    return (
        <Layout
            title={`Hello from ${siteConfig.title}`}
            description="Description will go into a meta tag in <head />">
            <div className={clsx(styles.pageWrapper)}>
                <HomepageHero />
                <CardGrid />
                <WhySection />
            </div>
        </Layout>
    );
}
