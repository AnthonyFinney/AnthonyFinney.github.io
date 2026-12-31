export interface ProjectItem {
    slug: string;
    title: string;
    titleLines: string[];
    summary: string;
    description: string;
    imageSrc: string;
    imageAlt: string;
    aspectRatio: number;
    objectPosition: string;
    studioBackdrop: string;
    revealDurationMs: number;
    tech: string[];
    codeLink: string;
    liveLink: string;
}

export const SITE_IDENTITY = {
    name: "Soshie Finney",
    fullName: "Soshie Anthony Finney",
    role: "Full-Stack Developer",
    homeTitle: "Soshie Finney · Full-Stack Developer",
    brandCopyright: "© Soshie Finney",
    email: "anthonyrockfinnie0@gmail.com",
    location: "Dhaka, Bangladesh",
    githubUsername: "AnthonyFinney",
    githubUrl: "https://github.com/AnthonyFinney",
    fallbackAvatarUrl: "/assets/profile_pic_2.webp",
    cvUrl: "/assets/Soshie_Finney_Full_Stack_Developer_CV.pdf",
    socials: [
        {
            label: "LinkedIn",
            href: "https://www.linkedin.com/in/soshie-finney-557361233/",
        },
        {
            label: "GitHub",
            href: "https://github.com/AnthonyFinney",
        },
        {
            label: "Resume",
            href: "/assets/Soshie_Finney_Full_Stack_Developer_CV.pdf",
        },
    ],
    about: {
        headingLines: ["Precision refined", "through code."],
        paragraphs: [
            "My name is Soshie Anthony Finney. I'm a full-stack developer based in Dhaka, Bangladesh, focused on TypeScript, React, Next.js, ASP.NET Core, and interactive web engineering.",
            "I value clarity, deliberate motion, and structural discipline merging reliable backend architecture with minimalist interfaces that feel effortless across every screen.",
        ],
    },
} as const;

export const PROJECTS: ProjectItem[] = [
    {
        slug: "velvet-pour",
        title: "Velvet Pour",
        titleLines: ["Velvet Pour"],
        summary: "A kinetic GSAP landing page.",
        description:
            "Velvet Pour is a responsive, scroll-choreographed landing page engineered with GSAP and React. Built around disciplined animation timing, timeline sequencing, and clean component architecture, it pairs tactile editorial typography with fluid motion across desktop and mobile viewports.",
        imageSrc: "/assets/Animated Web Landing Page (GSAP & React).webp",
        imageAlt: "Velvet Pour GSAP and React landing page preview",
        aspectRatio: 1.72,
        objectPosition: "50% 42%",
        studioBackdrop:
            "linear-gradient(135deg, #171717 0%, #0d1612 52%, #1d1a16 100%)",
        revealDurationMs: 750,
        tech: ["TypeScript", "React", "GSAP", "Tailwind CSS"],
        codeLink: "https://github.com/AnthonyFinney/gsap_learn",
        liveLink: "https://gsap-learn-pied.vercel.app/",
    },
    {
        slug: "kanza-royal",
        title: "Kanza Royal",
        titleLines: ["Kanza Royal"],
        summary: "A luxury fragrance storefront.",
        description:
            "Kanza Royal is a full-stack e-commerce platform for luxury perfumery built with Next.js, TypeScript, MongoDB, and Zod. Designed around restrained editorial presentation, it supports dynamic product filtering, authentication, cart orchestration, role-based access, and SEO-first routing.",
        imageSrc: "/assets/Perfume E-commerce Site.webp",
        imageAlt: "Kanza Royal luxury perfume e-commerce site preview",
        aspectRatio: 1.72,
        objectPosition: "50% 48%",
        studioBackdrop:
            "linear-gradient(135deg, #27221c 0%, #141210 55%, #2d2418 100%)",
        revealDurationMs: 550,
        tech: ["TypeScript", "Next.js", "MongoDB", "Zod", "Tailwind CSS"],
        codeLink: "https://github.com/AnthonyFinney/project_at",
        liveLink: "https://project-at-six.vercel.app/",
    },
    {
        slug: "cas-cal",
        title: "CAS Cal",
        titleLines: ["CAS Cal"],
        summary: "A symbolic computer algebra system.",
        description:
            "CAS Cal is a web-based Computer Algebra System engineered in TypeScript and React for students and technical workflows. It unifies symbolic manipulation, equation solving, matrix operations, interactive graphing, and Fourier visualization inside a distraction-free workspace.",
        imageSrc: "/assets/Cal.webp",
        imageAlt: "CAS Cal computer algebra system interface preview",
        aspectRatio: 1.72,
        objectPosition: "50% 48%",
        studioBackdrop:
            "linear-gradient(135deg, #1b1b1d 0%, #0e0e10 55%, #222226 100%)",
        revealDurationMs: 900,
        tech: ["TypeScript", "React", "Tailwind CSS"],
        codeLink: "https://github.com/AnthonyFinney/project-cal",
        liveLink: "https://project-cal-eta.vercel.app/",
    },
    {
        slug: "moonboard",
        title: "Moonboard",
        titleLines: ["Moonboard"],
        summary: "An analytics admin workspace.",
        description:
            "Moonboard is an open-source administrative dashboard built with Next.js 15, TypeScript, and modular UI primitives. Crafted for scalable web applications, it pairs high-contrast data visualization with accessible navigation, authentication flows, and role management.",
        imageSrc: "/assets/Board.webp",
        imageAlt: "Moonboard admin analytics dashboard preview",
        aspectRatio: 1.72,
        objectPosition: "50% 35%",
        studioBackdrop:
            "linear-gradient(135deg, #141c2c 0%, #0e1118 52%, #231730 100%)",
        revealDurationMs: 650,
        tech: ["TypeScript", "Next.js", "Tailwind CSS"],
        codeLink: "https://github.com/AnthonyFinney/project-board",
        liveLink:
            "https://project-board-gilt.vercel.app/en/dashboards/analytics",
    },
    {
        slug: "attar-prompt-studio",
        title: "Attar Prompt Studio",
        titleLines: ["Attar Prompt", "Studio"],
        summary: "An AI visual prompt generator.",
        description:
            "Attar Prompt Studio is a structured prompt authoring tool tailored for luxury perfume and attar imagery. Built with Next.js and TypeScript, it lets creative teams configure bottle geometry, camera framing, studio lighting, and atmosphere into repeatable, exportable prompts.",
        imageSrc: "/assets/Perfume & Attar Image Prompt Generator.webp",
        imageAlt: "Perfume and Attar AI image prompt generator preview",
        aspectRatio: 1.72,
        objectPosition: "42% 38%",
        studioBackdrop:
            "linear-gradient(135deg, #e8eaee 0%, #d9dde4 55%, #eceef2 100%)",
        revealDurationMs: 820,
        tech: ["TypeScript", "Next.js", "Tailwind CSS"],
        codeLink: "https://github.com/AnthonyFinney/project_ad",
        liveLink: "https://project-ad-sepia.vercel.app/",
    },
    {
        slug: "sports-store",
        title: "Sports Store",
        titleLines: ["Sports Store"],
        summary: "An ASP.NET Core commerce system.",
        description:
            "Sports Store is a full-stack e-commerce web application built with ASP.NET Core Razor Pages, C#, Entity Framework, and MySQL. Engineered with strict server-side architecture, it delivers authentication, persistent cart management, product catalog browsing, and role-gated administration.",
        imageSrc: "",
        imageAlt: "Sports Store ASP.NET Core architecture preview",
        aspectRatio: 1.6,
        objectPosition: "50% 50%",
        studioBackdrop:
            "linear-gradient(135deg, #161618 0%, #09090b 60%, #1c1c20 100%)",
        revealDurationMs: 960,
        tech: ["C#", "ASP.NET Core", "Entity Framework", "MySQL", "JavaScript"],
        codeLink: "https://github.com/AnthonyFinney/sportsstore",
        liveLink: "",
    },
];

export function getProjectBySlug(
    slug: string | undefined,
): ProjectItem | undefined {
    if (!slug) return undefined;
    return PROJECTS.find((p) => p.slug === slug);
}
