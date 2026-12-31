import { useRef } from "react";
import { useLocation } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import RollingText from "@/components/RollingText";
import { useShell } from "@/context/useShell";
import { SITE_IDENTITY } from "@/data/portfolio";

gsap.registerPlugin(useGSAP);

export default function SiteChrome() {
    const { pathname } = useLocation();
    const { openMenu, menuOpen, homeChromeReady } = useShell();
    const chromeRef = useRef<HTMLDivElement>(null);

    const isHome = pathname === "/";
    const isProjectDetail = pathname.startsWith("/works/") && pathname !== "/works/";
    const isVisible = !menuOpen && (!isHome || homeChromeReady);

    useGSAP(
        () => {
            if (!chromeRef.current) return;
            gsap.to(chromeRef.current, {
                opacity: isVisible ? 1 : 0,
                duration: isVisible ? 0.55 : 0.3,
                ease: "power2.out",
                overwrite: "auto",
            });
        },
        { scope: chromeRef, dependencies: [isVisible, pathname] }
    );

    const slotInteractive = isVisible ? "pointer-events-auto" : "pointer-events-none";

    // Home route chrome: white text over pure black morphing 3D sculpture scene
    if (isHome) {
        return (
            <div
                ref={chromeRef}
                data-site-chrome="true"
                aria-hidden={!isVisible}
                className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-between px-6 py-14 text-white opacity-0 md:flex-row md:items-center md:justify-between md:px-[72px] md:py-0"
            >
                <div className={slotInteractive}>
                    <h1 className="type-body m-0 font-normal text-white">
                        {SITE_IDENTITY.homeTitle}
                    </h1>
                </div>

                <div className={slotInteractive}>
                    <RollingText
                        as="button"
                        label="Click here to explore"
                        ariaLabel="Open navigation"
                        tabIndex={isVisible ? 0 : -1}
                        onClick={openMenu}
                        className="-mx-3 -my-3 px-3 py-3 text-white"
                    />
                </div>
            </div>
        );
    }

    // Project detail route: on desktop, ProjectDetailPage renders its own top-left Back button;
    // on mobile, show minimal top bar (Soshie Finney | Back) matching shanzhy.io/works/genesis mobile
    if (isProjectDetail) {
        return (
            <div
                ref={chromeRef}
                data-site-chrome="true"
                aria-hidden={!isVisible}
                className="pointer-events-none fixed top-0 right-0 left-0 z-50 flex items-center justify-between px-6 py-6 text-black md:hidden"
            >
                <div className={slotInteractive}>
                    <RollingText
                        as="link"
                        to="/"
                        label={SITE_IDENTITY.name}
                        ariaLabel="Home"
                        tabIndex={isVisible ? 0 : -1}
                        className="-mx-3 -my-3 px-3 py-3"
                    />
                </div>
                <div className={slotInteractive}>
                    <RollingText
                        as="link"
                        to="/works"
                        label="Back"
                        ariaLabel="Back to works"
                        tabIndex={isVisible ? 0 : -1}
                        className="-mx-3 -my-3 px-3 py-3"
                    />
                </div>
            </div>
        );
    }

    // Light routes (/works, /github, /about, /contact): black text on pure white paper
    // Mobile: top bar; Desktop: vertically centered left/right gutter chrome
    return (
        <div
            ref={chromeRef}
            data-site-chrome="true"
            aria-hidden={!isVisible}
            className="pointer-events-none fixed inset-0 z-50 flex items-start justify-between px-6 py-6 text-black md:items-center md:px-[72px] md:py-0"
        >
            <div className={slotInteractive}>
                <span className="hidden md:inline-block">
                    <RollingText
                        as="link"
                        to="/"
                        label={SITE_IDENTITY.brandCopyright}
                        ariaLabel="Home"
                        tabIndex={isVisible ? 0 : -1}
                        className="-mx-3 -my-3 px-3 py-3"
                    />
                </span>
                <span className="inline-block md:hidden">
                    <RollingText
                        as="link"
                        to="/"
                        label={SITE_IDENTITY.name}
                        ariaLabel="Home"
                        tabIndex={isVisible ? 0 : -1}
                        className="-mx-3 -my-3 px-3 py-3"
                    />
                </span>
            </div>

            <div className={slotInteractive}>
                <RollingText
                    as="button"
                    label="Menu"
                    ariaLabel="Open navigation"
                    tabIndex={isVisible ? 0 : -1}
                    className="-mx-3 -my-3 px-3 py-3"
                    onClick={openMenu}
                />
            </div>
        </div>
    );
}
