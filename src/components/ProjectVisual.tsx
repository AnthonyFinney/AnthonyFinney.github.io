import type { ProjectItem } from "@/data/portfolio";

interface ProjectVisualProps {
    project: ProjectItem;
    variant: "slit" | "detail";
    active?: boolean;
}

/**
 * Renders either the project's real screenshot or a crisp architectural fallback graphic
 * for code-first backend projects without a screenshot file.
 */
export default function ProjectVisual({
    project,
    variant,
    active = false,
}: ProjectVisualProps) {
    if (project.imageSrc) {
        if (variant === "slit") {
            return (
                <img
                    src={project.imageSrc}
                    alt={project.imageAlt}
                    loading="eager"
                    decoding="async"
                    style={{ objectPosition: project.objectPosition }}
                    className={`h-full w-full object-cover transition-[filter,transform] duration-500 ease-out ${
                        active ? "grayscale-0 scale-[1.01]" : "grayscale"
                    }`}
                />
            );
        }

        // Detail studio mat presentation matching shanzhy.io/works/genesis visual framing
        return (
            <div
                className="relative flex h-full w-full items-center justify-center overflow-hidden p-6 sm:p-10 md:p-12"
                style={{ background: project.studioBackdrop }}
            >
                <div className="relative w-full max-w-[92%] overflow-hidden border border-white/10 shadow-[0_28px_80px_rgba(0,0,0,0.42)]">
                    <img
                        src={project.imageSrc}
                        alt={project.imageAlt}
                        decoding="async"
                        className="block h-auto w-full object-contain"
                    />
                </div>
            </div>
        );
    }

    // Minimalist monochrome architectural diagram for Sports Store (ASP.NET Core / C#)
    return (
        <div
            className={`relative flex h-full w-full flex-col justify-between overflow-hidden p-6 text-white transition-[filter] duration-500 ${
                variant === "slit" && !active ? "grayscale" : ""
            }`}
            style={{ background: project.studioBackdrop }}
        >
            <svg
                className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
                viewBox="0 0 800 600"
                preserveAspectRatio="xMidYMid slice"
                aria-hidden="true"
            >
                <defs>
                    <pattern id="arch-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                        <path
                            d="M 40 0 L 0 0 0 40"
                            fill="none"
                            stroke="rgba(255,255,255,0.22)"
                            strokeWidth="0.75"
                        />
                    </pattern>
                </defs>
                <rect width="800" height="600" fill="url(#arch-grid)" />
                <rect
                    x="140"
                    y="120"
                    width="520"
                    height="360"
                    fill="none"
                    stroke="rgba(255,255,255,0.45)"
                    strokeWidth="1"
                />
                <line
                    x1="140"
                    y1="210"
                    x2="660"
                    y2="210"
                    stroke="rgba(255,255,255,0.3)"
                    strokeWidth="1"
                />
                <line
                    x1="340"
                    y1="210"
                    x2="340"
                    y2="480"
                    stroke="rgba(255,255,255,0.3)"
                    strokeWidth="1"
                />
            </svg>

            {variant === "detail" && (
                <>
                    <div className="relative z-10 flex items-center justify-between text-xs tracking-[0.04em] text-white/55">
                        <span>ASP.NET CORE · RAZOR PAGES</span>
                        <span>C# · ENTITY FRAMEWORK · MYSQL</span>
                    </div>
                    <div className="relative z-10 my-auto max-w-md space-y-4">
                        <p className="text-4xl font-medium tracking-[-0.02em] text-white">
                            Sports Store
                        </p>
                        <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-white/65">
                            <div className="border border-white/15 px-3 py-2.5">
                                Role-Gated Auth
                            </div>
                            <div className="border border-white/15 px-3 py-2.5">
                                Persistent Cart
                            </div>
                            <div className="border border-white/15 px-3 py-2.5">
                                Catalog Filtering
                            </div>
                            <div className="border border-white/15 px-3 py-2.5">
                                Admin Console
                            </div>
                        </div>
                    </div>
                    <div className="relative z-10 text-xs text-white/45">
                        github.com/AnthonyFinney/sportsstore
                    </div>
                </>
            )}

            {variant === "slit" && (
                <div className="relative z-10 m-auto text-center">
                    <span className="block whitespace-nowrap text-[11px] tracking-[0.08em] text-white/65 uppercase">
                        .NET · C#
                    </span>
                </div>
            )}
        </div>
    );
}
