import { useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

interface BaseRollingProps {
    label: string;
    ariaLabel?: string;
    className?: string;
    tabIndex?: number;
    onClick?: () => void;
}

interface ButtonRollingProps extends BaseRollingProps {
    as?: "button";
    to?: never;
    href?: never;
    target?: never;
    rel?: never;
}

interface RouterLinkRollingProps extends BaseRollingProps {
    as: "link";
    to: string;
    href?: never;
    target?: never;
    rel?: never;
}

interface AnchorRollingProps extends BaseRollingProps {
    as: "a";
    href: string;
    target?: string;
    rel?: string;
    to?: never;
}

export type RollingTextProps =
    | ButtonRollingProps
    | RouterLinkRollingProps
    | AnchorRollingProps;

export default function RollingText(props: RollingTextProps) {
    const { label, ariaLabel, className = "", tabIndex, onClick } = props;
    const controlRef = useRef<HTMLElement>(null);
    const trackRef = useRef<HTMLSpanElement>(null);
    const stateRef = useRef<"rest" | "hovered">("rest");

    const { contextSafe } = useGSAP({ scope: controlRef });

    const prefersReducedMotion = () =>
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const handleEnter = contextSafe(() => {
        if (prefersReducedMotion() || !trackRef.current) return;
        stateRef.current = "hovered";
        gsap.killTweensOf(trackRef.current);
        gsap.fromTo(
            trackRef.current,
            { yPercent: 0 },
            {
                yPercent: -33.3333,
                duration: 0.42,
                ease: "power3.out",
                overwrite: "auto",
            }
        );
    });

    const handleLeave = contextSafe(() => {
        if (prefersReducedMotion() || !trackRef.current) return;
        if (stateRef.current !== "hovered") return;
        stateRef.current = "rest";
        gsap.killTweensOf(trackRef.current);
        gsap.to(trackRef.current, {
            yPercent: -66.6666,
            duration: 0.42,
            ease: "power3.out",
            overwrite: "auto",
            onComplete: () => {
                if (trackRef.current) {
                    gsap.set(trackRef.current, { yPercent: 0 });
                }
            },
        });
    });

    const handleClick = contextSafe(() => {
        if (trackRef.current) {
            stateRef.current = "rest";
            gsap.killTweensOf(trackRef.current);
            gsap.set(trackRef.current, { yPercent: 0 });
        }
        onClick?.();
    });

    const content = (
        <span className="rolling-mask pointer-events-none" aria-hidden="true">
            <span ref={trackRef} className="rolling-track">
                <span className="rolling-line">{label}</span>
                <span className="rolling-line">{label}</span>
                <span className="rolling-line">{label}</span>
            </span>
        </span>
    );

    const sharedHandlers = {
        onPointerEnter: handleEnter,
        onPointerLeave: handleLeave,
        onFocus: handleEnter,
        onBlur: handleLeave,
    };

    const classes = `rolling-control type-body ${className}`.trim();

    if (props.as === "link") {
        return (
            <Link
                ref={controlRef as React.RefObject<HTMLAnchorElement>}
                to={props.to}
                aria-label={ariaLabel ?? label}
                tabIndex={tabIndex}
                className={classes}
                onClick={handleClick}
                {...sharedHandlers}
            >
                {content}
            </Link>
        );
    }

    if (props.as === "a") {
        return (
            <a
                ref={controlRef as React.RefObject<HTMLAnchorElement>}
                href={props.href}
                target={props.target}
                rel={props.rel}
                aria-label={ariaLabel ?? label}
                tabIndex={tabIndex}
                className={classes}
                onClick={handleClick}
                {...sharedHandlers}
            >
                {content}
            </a>
        );
    }

    return (
        <button
            ref={controlRef as React.RefObject<HTMLButtonElement>}
            type="button"
            aria-label={ariaLabel ?? label}
            tabIndex={tabIndex}
            className={classes}
            onClick={handleClick}
            {...sharedHandlers}
        >
            {content}
        </button>
    );
}
