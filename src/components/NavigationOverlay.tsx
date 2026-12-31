import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import RollingText from "@/components/RollingText";
import { useShell } from "@/context/useShell";
import { SITE_IDENTITY } from "@/data/portfolio";

gsap.registerPlugin(useGSAP);

const NAV_ITEMS = [
    { label: "Home", to: "/" },
    { label: "Works", to: "/works" },
    { label: "GitHub", to: "/github" },
    { label: "About", to: "/about" },
    { label: "Contact", to: "/contact" },
] as const;

export default function NavigationOverlay() {
    const { menuOpen, closeMenu, navigateFromMenu } = useShell();
    const { pathname } = useLocation();
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    const overlayRef = useRef<HTMLElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const chromeRef = useRef<HTMLDivElement>(null);
    const labelRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const tlRef = useRef<gsap.core.Timeline | null>(null);
    const hasOpenedRef = useRef(false);

    // Close on Escape key
    useEffect(() => {
        if (!menuOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") closeMenu();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [menuOpen, closeMenu]);

    // Safe one-time initial closed geometry (StrictMode-resilient, runs in useLayoutEffect before paint)
    const { contextSafe } = useGSAP(
        () => {
            const overlay = overlayRef.current;
            const stage = stageRef.current;
            const chrome = chromeRef.current;
            const labels = labelRefs.current.filter(Boolean) as HTMLSpanElement[];
            if (!overlay || !stage || !chrome) return;

            gsap.set(overlay, { yPercent: 100, pointerEvents: "none" });
            gsap.set(stage, { yPercent: -100 });
            gsap.set(chrome, { opacity: 0 });
            gsap.set(labels, { yPercent: 110 });

            return () => {
                tlRef.current?.kill();
                tlRef.current = null;
            };
        },
        { scope: overlayRef }
    );

    const runTransition = contextSafe((open: boolean) => {
        const overlay = overlayRef.current;
        const stage = stageRef.current;
        const chrome = chromeRef.current;
        const labels = labelRefs.current.filter(Boolean) as HTMLSpanElement[];
        if (!overlay || !stage || !chrome) return;

        const reduced =
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        // Kill any in-flight open or close timeline completely before starting the opposite transition
        tlRef.current?.kill();
        tlRef.current = null;
        gsap.killTweensOf([overlay, stage, chrome, ...labels]);

        if (open) {
            hasOpenedRef.current = true;
            setHoveredIndex(null);
            gsap.set(overlay, { pointerEvents: "auto" });

            if (reduced) {
                gsap.set(overlay, { yPercent: 0 });
                gsap.set(stage, { yPercent: 0 });
                gsap.set(chrome, { opacity: 1 });
                gsap.set(labels, { yPercent: 0 });
                return;
            }

            const tl = gsap.timeline();
            tl.to(overlay, {
                yPercent: 0,
                duration: 0.72,
                ease: "power4.inOut",
            })
                .to(
                    stage,
                    {
                        yPercent: 0,
                        duration: 0.72,
                        ease: "power4.inOut",
                    },
                    "<"
                )
                .to(
                    chrome,
                    {
                        opacity: 1,
                        duration: 0.45,
                        ease: "power2.out",
                    },
                    "-=0.35"
                )
                .to(
                    labels,
                    {
                        yPercent: 0,
                        duration: 0.6,
                        stagger: 0.055,
                        ease: "power3.out",
                    },
                    "-=0.45"
                );
            tlRef.current = tl;
        } else {
            gsap.set(overlay, { pointerEvents: "none" });

            if (reduced) {
                gsap.set(overlay, { yPercent: 100 });
                gsap.set(stage, { yPercent: -100 });
                gsap.set(chrome, { opacity: 0 });
                gsap.set(labels, { yPercent: 110 });
                return;
            }

            const tl = gsap.timeline();
            tl.to(labels, {
                yPercent: 110,
                duration: 0.35,
                stagger: 0.03,
                ease: "power2.in",
            })
                .to(
                    chrome,
                    {
                        opacity: 0,
                        duration: 0.25,
                        ease: "power2.in",
                    },
                    "<"
                )
                .to(
                    overlay,
                    {
                        yPercent: 100,
                        duration: 0.62,
                        ease: "power4.inOut",
                    },
                    "-=0.18"
                )
                .to(
                    stage,
                    {
                        yPercent: -100,
                        duration: 0.62,
                        ease: "power4.inOut",
                    },
                    "<"
                );
            tlRef.current = tl;
        }
    });

    // Drive open / close curtain transitions cleanly without accumulating stale timelines
    useEffect(() => {
        if (!menuOpen && !hasOpenedRef.current) {
            return;
        }
        runTransition(menuOpen);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [menuOpen]);

    const isRouteActive = (to: string) => {
        if (to === "/") return pathname === "/";
        return pathname === to || pathname.startsWith(`${to}/`);
    };

    return (
        <section
            ref={overlayRef}
            aria-hidden={!menuOpen}
            className="pointer-events-none fixed inset-0 z-[100] overflow-hidden bg-white text-black"
        >
            <div ref={stageRef} className="absolute inset-0">
                {/* Centered 60px Navigation Stack */}
                <div className="centered-page relative z-10">
                    <nav
                        aria-label="Main navigation"
                        className="flex flex-col items-start"
                        onPointerLeave={() => setHoveredIndex(null)}
                    >
                        {NAV_ITEMS.map((item, idx) => {
                            const active = isRouteActive(item.to);
                            const dimmed = hoveredIndex !== null && hoveredIndex !== idx;

                            return (
                                <span
                                    key={item.to}
                                    className="block overflow-hidden"
                                >
                                    <button
                                        type="button"
                                        tabIndex={menuOpen ? 0 : -1}
                                        onClick={() => navigateFromMenu(item.to)}
                                        onPointerEnter={() => setHoveredIndex(idx)}
                                        onFocus={() => setHoveredIndex(idx)}
                                        onBlur={() => setHoveredIndex(null)}
                                        aria-current={active ? "page" : undefined}
                                        className={`type-display block text-left transition-opacity duration-300 ease-out ${
                                            dimmed ? "opacity-20" : "opacity-100"
                                        }`}
                                    >
                                        <span
                                            ref={(el) => {
                                                labelRefs.current[idx] = el;
                                            }}
                                            className="block will-change-transform"
                                        >
                                            {item.label}
                                        </span>
                                    </button>
                                </span>
                            );
                        })}
                    </nav>
                </div>

                {/* Overlay Chrome rendered above nav stack inside stageRef */}
                <div
                    ref={chromeRef}
                    data-site-chrome="true"
                    className="pointer-events-none absolute inset-0 z-50 flex items-start justify-between px-6 py-6 text-black opacity-0 md:items-center md:px-[72px] md:py-0"
                >
                    <div className={menuOpen ? "pointer-events-auto" : "pointer-events-none"}>
                        <span className="hidden md:inline-block">
                            <RollingText
                                as="button"
                                label={SITE_IDENTITY.brandCopyright}
                                ariaLabel="Go to Home"
                                tabIndex={menuOpen ? 0 : -1}
                                className="-mx-3 -my-3 px-3 py-3"
                                onClick={() => navigateFromMenu("/")}
                            />
                        </span>
                        <span className="inline-block md:hidden">
                            <RollingText
                                as="button"
                                label={SITE_IDENTITY.name}
                                ariaLabel="Go to Home"
                                tabIndex={menuOpen ? 0 : -1}
                                className="-mx-3 -my-3 px-3 py-3"
                                onClick={() => navigateFromMenu("/")}
                            />
                        </span>
                    </div>

                    <div className={menuOpen ? "pointer-events-auto" : "pointer-events-none"}>
                        <RollingText
                            as="button"
                            label="Close"
                            ariaLabel="Close navigation"
                            tabIndex={menuOpen ? 0 : -1}
                            className="-mx-3 -my-3 px-3 py-3"
                            onClick={closeMenu}
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}
