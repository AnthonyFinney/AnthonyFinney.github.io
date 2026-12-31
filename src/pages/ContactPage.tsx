import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import RollingText from "@/components/RollingText";
import { SITE_IDENTITY } from "@/data/portfolio";

gsap.registerPlugin(useGSAP);

export default function ContactPage() {
    const [copied, setCopied] = useState(false);
    const pageRef = useRef<HTMLElement>(null);
    const copiedRef = useRef<HTMLSpanElement>(null);
    const timeoutRef = useRef<number | null>(null);

    useEffect(() => {
        document.title = `Contact — ${SITE_IDENTITY.name}`;
        return () => {
            if (timeoutRef.current !== null) {
                window.clearTimeout(timeoutRef.current);
            }
        };
    }, []);

    useGSAP(
        () => {
            if (!pageRef.current) return;
            const reduced =
                typeof window !== "undefined" &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (reduced) return;

            const items = pageRef.current.querySelectorAll("[data-contact-reveal]");
            gsap.fromTo(
                items,
                { opacity: 0, y: 14 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.72,
                    stagger: 0.08,
                    ease: "power3.out",
                }
            );
        },
        { scope: pageRef }
    );

    useGSAP(
        () => {
            if (!copiedRef.current) return;
            gsap.to(copiedRef.current, {
                opacity: copied ? 1 : 0,
                x: copied ? 0 : -4,
                duration: 0.28,
                ease: "power2.out",
                overwrite: "auto",
            });
        },
        { scope: pageRef, dependencies: [copied] }
    );

    const handleCopyEmail = async () => {
        try {
            await navigator.clipboard.writeText(SITE_IDENTITY.email);
        } catch {
            // Fallback when clipboard API is unavailable
            const input = document.createElement("textarea");
            input.value = SITE_IDENTITY.email;
            input.setAttribute("readonly", "");
            input.style.position = "absolute";
            input.style.left = "-9999px";
            document.body.appendChild(input);
            input.select();
            document.execCommand("copy");
            document.body.removeChild(input);
        }

        setCopied(true);
        if (timeoutRef.current !== null) {
            window.clearTimeout(timeoutRef.current);
        }
        timeoutRef.current = window.setTimeout(() => {
            setCopied(false);
        }, 2000);
    };

    return (
        <main ref={pageRef} className="centered-page bg-white px-6 text-black">
            <section
                aria-label="Contact information"
                className="flex flex-col items-center text-center"
            >
                <div data-contact-reveal="" className="mb-10 will-change-transform">
                    <h1 className="type-display m-0 text-black">
                        Start a conversation.
                    </h1>
                </div>

                <div className="flex flex-col items-center gap-3">
                    <div
                        data-contact-reveal=""
                        className="relative inline-flex items-center will-change-transform"
                    >
                        <RollingText
                            as="button"
                            label={SITE_IDENTITY.email}
                            ariaLabel={`Copy ${SITE_IDENTITY.email}`}
                            onClick={handleCopyEmail}
                        />
                        <span
                            ref={copiedRef}
                            role="status"
                            aria-live="polite"
                            aria-hidden={!copied}
                            className="type-body pointer-events-none absolute top-0 left-[calc(100%+12px)] whitespace-nowrap text-black opacity-0"
                        >
                            Copied!
                        </span>
                    </div>

                    {SITE_IDENTITY.socials.map((social) => (
                        <div
                            key={social.label}
                            data-contact-reveal=""
                            className="will-change-transform"
                        >
                            <RollingText
                                as="a"
                                href={social.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                label={social.label}
                                ariaLabel={social.label}
                            />
                        </div>
                    ))}
                </div>
            </section>
        </main>
    );
}
