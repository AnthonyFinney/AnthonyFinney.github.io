import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import ProjectVisual from "@/components/ProjectVisual";
import { PROJECTS, SITE_IDENTITY } from "@/data/portfolio";

gsap.registerPlugin(useGSAP);

const IDLE_SLIT_WIDTH = 96;
const SLIT_HEIGHT = 188;

export default function WorksPage() {
    const [activeSlug, setActiveSlug] = useState<string | null>(null);
    const pageRef = useRef<HTMLElement>(null);
    const articleRefs = useRef<(HTMLElement | null)[]>([]);
    const maskRefs = useRef<(HTMLAnchorElement | null)[]>([]);
    const maskContentRefs = useRef<(HTMLDivElement | null)[]>([]);
    const titleRefs = useRef<Record<string, HTMLSpanElement | null>>({});
    const summaryRefs = useRef<Record<string, HTMLSpanElement | null>>({});

    useEffect(() => {
        document.title = `Works — ${SITE_IDENTITY.name}`;
    }, []);

    // Entrance vertical curtain reveal per slit (matching shanzhy.io media-slide-module)
    useGSAP(
        () => {
            const reduced =
                typeof window !== "undefined" &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;

            if (reduced) return;

            PROJECTS.forEach((project, idx) => {
                const mask = maskRefs.current[idx];
                const content = maskContentRefs.current[idx];
                if (!mask || !content) return;

                const duration = project.revealDurationMs / 1000;
                gsap.fromTo(
                    mask,
                    { yPercent: 100 },
                    {
                        yPercent: 0,
                        duration,
                        ease: "power4.out",
                    }
                );
                gsap.fromTo(
                    content,
                    { yPercent: -100 },
                    {
                        yPercent: 0,
                        duration,
                        ease: "power4.out",
                    }
                );
            });
        },
        { scope: pageRef }
    );

    // Kinetic horizontal slit expansion + title/summary reveal on hover/focus (desktop)
    useGSAP(
        () => {
            const isDesktop =
                typeof window !== "undefined" &&
                window.matchMedia("(min-width: 768px)").matches;
            const reduced =
                typeof window !== "undefined" &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;

            PROJECTS.forEach((project, idx) => {
                const article = articleRefs.current[idx];
                const titleEl = titleRefs.current[project.slug];
                const summaryEl = summaryRefs.current[project.slug];
                const isActive = activeSlug === project.slug;

                if (article && isDesktop) {
                    const targetWidth = isActive
                        ? Math.round(SLIT_HEIGHT * project.aspectRatio)
                        : IDLE_SLIT_WIDTH;

                    gsap.to(article, {
                        width: targetWidth,
                        duration: reduced ? 0 : 0.56,
                        ease: "power3.out",
                        overwrite: "auto",
                    });
                }

                if (titleEl) {
                    gsap.to(titleEl, {
                        opacity: isActive ? 1 : 0,
                        y: isActive ? 0 : 12,
                        duration: reduced ? 0 : 0.36,
                        ease: "power3.out",
                        overwrite: "auto",
                    });
                }

                if (summaryEl) {
                    gsap.to(summaryEl, {
                        opacity: isActive ? 1 : 0,
                        y: isActive ? 0 : 8,
                        duration: reduced ? 0 : 0.36,
                        ease: "power3.out",
                        overwrite: "auto",
                    });
                }
            });
        },
        { scope: pageRef, dependencies: [activeSlug] }
    );

    return (
        <main ref={pageRef} className="centered-page bg-white text-black">
            <section
                aria-labelledby="works-heading"
                className="relative flex w-full flex-col items-center justify-center px-6 md:px-[72px]"
            >
                {/* Centered 60px dynamic title above the slit strip (desktop) */}
                <h1
                    id="works-heading"
                    aria-label="Works"
                    className="pointer-events-none absolute right-6 left-6 bottom-[calc(100%+36px)] hidden h-[120px] items-end justify-center md:flex"
                >
                    {PROJECTS.map((project) => (
                        <span
                            key={project.slug}
                            ref={(el) => {
                                titleRefs.current[project.slug] = el;
                            }}
                            aria-hidden="true"
                            className="type-display absolute inset-x-0 bottom-0 flex flex-col items-center text-center text-black opacity-0 will-change-transform"
                        >
                            {project.titleLines.map((line) => (
                                <span key={line} className="block">
                                    {line}
                                </span>
                            ))}
                        </span>
                    ))}
                </h1>

                {/* Horizontal expanding slit strip */}
                <div
                    data-works-projects="true"
                    className="no-scrollbar flex max-w-full items-center justify-start gap-3 overflow-x-auto px-1 py-2 md:justify-center md:overflow-visible md:px-0 md:py-0"
                    onPointerLeave={() => setActiveSlug(null)}
                >
                    {PROJECTS.map((project, idx) => {
                        const isActive = activeSlug === project.slug;
                        return (
                            <article
                                key={project.slug}
                                ref={(el) => {
                                    articleRefs.current[idx] = el;
                                }}
                                data-project-preview={project.slug}
                                data-active={isActive ? "true" : "false"}
                                className="relative h-[168px] w-[104px] shrink-0 overflow-hidden md:h-[188px] md:w-[96px]"
                                onPointerEnter={() => setActiveSlug(project.slug)}
                            >
                                <Link
                                    ref={(el) => {
                                        maskRefs.current[idx] = el;
                                    }}
                                    to={`/works/${project.slug}`}
                                    aria-label={project.title}
                                    onFocus={() => setActiveSlug(project.slug)}
                                    onBlur={() => setActiveSlug(null)}
                                    className="block h-full w-full overflow-hidden will-change-transform"
                                >
                                    <div
                                        ref={(el) => {
                                            maskContentRefs.current[idx] = el;
                                        }}
                                        className="relative h-full w-full overflow-hidden ring-1 ring-inset ring-black/[0.06] will-change-transform"
                                    >
                                        <ProjectVisual
                                            project={project}
                                            variant="slit"
                                            active={isActive}
                                        />
                                    </div>
                                </Link>
                            </article>
                        );
                    })}
                </div>

                {/* Centered 16px dynamic summary below the slit strip (desktop) */}
                <p
                    aria-hidden="true"
                    className="pointer-events-none absolute right-6 left-6 top-[calc(100%+36px)] hidden h-[24px] items-start justify-center md:flex"
                >
                    {PROJECTS.map((project) => (
                        <span
                            key={project.slug}
                            ref={(el) => {
                                summaryRefs.current[project.slug] = el;
                            }}
                            className="type-body absolute inset-x-0 top-0 text-center text-black opacity-0 will-change-transform"
                        >
                            {project.summary}
                        </span>
                    ))}
                </p>
            </section>
        </main>
    );
}
