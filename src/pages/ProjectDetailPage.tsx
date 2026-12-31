import { useEffect, useRef } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import RollingText from "@/components/RollingText";
import ProjectVisual from "@/components/ProjectVisual";
import { SITE_IDENTITY, getProjectBySlug } from "@/data/portfolio";

gsap.registerPlugin(useGSAP);

export default function ProjectDetailPage() {
    const { slug } = useParams<{ slug: string }>();
    const navigate = useNavigate();
    const project = getProjectBySlug(slug);

    const pageRef = useRef<HTMLElement>(null);
    const mediaMaskRef = useRef<HTMLDivElement>(null);
    const mediaContentRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (project) {
            document.title = `${project.title} — ${SITE_IDENTITY.name}`;
        }
    }, [project]);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                navigate("/works");
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [navigate]);

    useGSAP(
        () => {
            if (!pageRef.current) return;
            const reduced =
                typeof window !== "undefined" &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (reduced) return;

            const fadeTargets = pageRef.current.querySelectorAll("[data-text-fade]");
            gsap.fromTo(
                fadeTargets,
                { opacity: 0, y: 16 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.72,
                    stagger: 0.09,
                    ease: "power3.out",
                }
            );

            if (mediaMaskRef.current && mediaContentRef.current) {
                gsap.fromTo(
                    mediaMaskRef.current,
                    { yPercent: 100 },
                    {
                        yPercent: 0,
                        duration: 0.9,
                        ease: "power4.out",
                    }
                );
                gsap.fromTo(
                    mediaContentRef.current,
                    { yPercent: -100 },
                    {
                        yPercent: 0,
                        duration: 0.9,
                        ease: "power4.out",
                    }
                );
            }
        },
        { scope: pageRef, dependencies: [slug] }
    );

    if (!project) {
        return <Navigate to="/works" replace />;
    }

    return (
        <main
            ref={pageRef}
            className="min-h-dvh w-full bg-white px-6 pt-20 pb-10 text-black md:h-dvh md:overflow-hidden md:p-[72px]"
        >
            <article
                aria-label={project.title}
                className="flex min-h-[calc(100dvh-120px)] flex-col justify-between gap-10 md:grid md:h-full md:min-h-0 md:grid-cols-[360px_1fr] md:gap-[72px]"
            >
                {/* Left editorial column (desktop) / lower text column (mobile) */}
                <div className="order-2 flex flex-col justify-between md:order-1 md:h-full">
                    {/* Fixed-feel top-left Back action on desktop */}
                    <div data-text-fade="" className="hidden md:block">
                        <RollingText
                            as="link"
                            to="/works"
                            label="Back"
                            ariaLabel="Back to works"
                        />
                    </div>

                    <div className="mt-auto flex flex-col items-center gap-8 text-center md:items-start md:gap-10 md:text-left">
                        <p
                            data-text-fade=""
                            className="type-body m-0 max-w-[360px] text-black"
                        >
                            {project.description}
                        </p>

                        <div
                            data-text-fade=""
                            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 md:justify-start"
                        >
                            {project.liveLink && (
                                <RollingText
                                    as="a"
                                    href={project.liveLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    label="View live site"
                                    ariaLabel={`View ${project.title} live site`}
                                />
                            )}
                            {project.codeLink && (
                                <RollingText
                                    as="a"
                                    href={project.codeLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    label="View project on GitHub"
                                    ariaLabel={`View ${project.title} on GitHub`}
                                />
                            )}
                        </div>
                    </div>
                </div>

                {/* Right full-height studio media frame (desktop) / top media frame (mobile) */}
                <div className="order-1 aspect-[16/10] w-full overflow-hidden md:order-2 md:aspect-auto md:h-full">
                    <div
                        ref={mediaMaskRef}
                        className="h-full w-full overflow-hidden will-change-transform"
                    >
                        <div
                            ref={mediaContentRef}
                            className="h-full w-full will-change-transform"
                        >
                            <ProjectVisual project={project} variant="detail" />
                        </div>
                    </div>
                </div>
            </article>
        </main>
    );
}
