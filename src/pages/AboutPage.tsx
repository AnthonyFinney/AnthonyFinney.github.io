import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { SITE_IDENTITY } from "@/data/portfolio";

gsap.registerPlugin(useGSAP);

export default function AboutPage() {
    const pageRef = useRef<HTMLElement>(null);

    useEffect(() => {
        document.title = `About — ${SITE_IDENTITY.name}`;
    }, []);

    useGSAP(
        () => {
            if (!pageRef.current) return;
            const reduced =
                typeof window !== "undefined" &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (reduced) return;

            const blocks = pageRef.current.querySelectorAll("[data-about-reveal]");
            gsap.fromTo(
                blocks,
                { opacity: 0, y: 18 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.78,
                    stagger: 0.12,
                    ease: "power3.out",
                }
            );
        },
        { scope: pageRef }
    );

    return (
        <main ref={pageRef} className="centered-page bg-white px-6 text-black">
            <section
                aria-label={`About ${SITE_IDENTITY.fullName}`}
                className="flex max-w-[540px] flex-col items-center text-center"
            >
                <h1
                    data-about-reveal=""
                    className="type-display mb-10 text-black will-change-transform"
                >
                    {SITE_IDENTITY.about.headingLines.map((line) => (
                        <span key={line} className="block md:whitespace-nowrap">
                            {line}
                        </span>
                    ))}
                </h1>

                {SITE_IDENTITY.about.paragraphs.map((paragraph, index) => (
                    <p
                        key={paragraph}
                        data-about-reveal=""
                        className={`type-body max-w-[416px] text-black will-change-transform ${
                            index === 0 ? "mb-5" : "m-0"
                        }`}
                    >
                        {paragraph}
                    </p>
                ))}
            </section>
        </main>
    );
}
