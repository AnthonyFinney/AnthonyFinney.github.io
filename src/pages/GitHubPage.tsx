import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import GitHubCalendarGrid, {
    GitHubCalendarSkeleton,
} from "@/components/GitHubCalendarGrid";
import RollingText from "@/components/RollingText";
import { SITE_IDENTITY } from "@/data/portfolio";
import {
    CONTRIBUTION_LEVEL_FILLS,
    fetchGitHubStatus,
    formatContributionDate,
    readCachedGitHubStatus,
    type ContributionDay,
    type ContributionLevel,
    type GitHubCalendarData,
    type GitHubUser,
} from "@/lib/github";

gsap.registerPlugin(useGSAP);

const LEGEND_LEVELS: ContributionLevel[] = [0, 1, 2, 3, 4];

function formatActiveDayCaption(day: ContributionDay): string {
    const countText =
        day.count === 0
            ? "No contributions"
            : day.count === 1
              ? "1 contribution"
              : `${day.count.toLocaleString()} contributions`;
    return `${countText} — ${formatContributionDate(day.date)}`;
}

export default function GitHubPage() {
    const username = SITE_IDENTITY.githubUsername;
    const initialCache = readCachedGitHubStatus(username);

    const [user, setUser] = useState<GitHubUser | null>(
        initialCache?.user ?? null
    );
    const [calendar, setCalendar] = useState<GitHubCalendarData | null>(
        initialCache?.calendar ?? null
    );
    const [loading, setLoading] = useState<boolean>(!initialCache);
    const [activeDay, setActiveDay] = useState<ContributionDay | null>(null);
    const [retryToken, setRetryToken] = useState(0);
    const [avatarError, setAvatarError] = useState(false);
    const [loadedAvatarSrc, setLoadedAvatarSrc] = useState<string | null>(null);

    const pageRef = useRef<HTMLElement>(null);
    const avatarRef = useRef<HTMLImageElement>(null);
    const reposRef = useRef<HTMLSpanElement>(null);
    const followersRef = useRef<HTMLSpanElement>(null);
    const followingRef = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        document.title = `GitHub — ${SITE_IDENTITY.name}`;
    }, []);

    const loadStatus = useCallback(
        async (bypassCache: boolean, signal?: AbortSignal) => {
            if (bypassCache) {
                setLoading(true);
                setAvatarError(false);
            }
            try {
                const payload = await fetchGitHubStatus(username, {
                    bypassCache,
                    signal,
                });
                if (signal?.aborted) return;
                setUser(payload.user);
                setCalendar(payload.calendar);
            } catch {
                // Handled by graceful fallback UI
            } finally {
                if (!signal?.aborted) {
                    setLoading(false);
                }
            }
        },
        [username]
    );

    useEffect(() => {
        const controller = new AbortController();
        const bypass = retryToken > 0;
        if (!initialCache || bypass) {
            void loadStatus(bypass, controller.signal);
        }
        return () => controller.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [retryToken, loadStatus]);

    // Staggered editorial entrance matching AboutPage & ContactPage
    useGSAP(
        () => {
            if (!pageRef.current) return;
            const reduced =
                typeof window !== "undefined" &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (reduced) return;

            const blocks =
                pageRef.current.querySelectorAll("[data-github-reveal]");
            gsap.fromTo(
                blocks,
                { opacity: 0, y: 16 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.74,
                    stagger: 0.09,
                    ease: "power3.out",
                }
            );
        },
        { scope: pageRef }
    );

    // Subtle GSAP tabular count-up when live profile metrics arrive
    useGSAP(
        () => {
            if (!user) return;
            const reduced =
                typeof window !== "undefined" &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;

            const pairs: Array<[HTMLSpanElement | null, number]> = [
                [reposRef.current, user.public_repos],
                [followersRef.current, user.followers],
                [followingRef.current, user.following],
            ];

            pairs.forEach(([el, target]) => {
                if (!el) return;
                if (reduced) {
                    el.textContent = String(target);
                    return;
                }
                const counter = { value: 0 };
                gsap.to(counter, {
                    value: target,
                    duration: 0.85,
                    ease: "power3.out",
                    onUpdate: () => {
                        el.textContent = String(Math.round(counter.value));
                    },
                });
            });
        },
        { scope: pageRef, dependencies: [user] }
    );

    const displayName = user?.name || SITE_IDENTITY.fullName;
    const displayLogin = user?.login || username;
    const profileHref = user?.html_url || SITE_IDENTITY.githubUrl;
    const avatarSrc =
        user?.avatar_url && !avatarError
            ? user.avatar_url
            : !loading
              ? SITE_IDENTITY.fallbackAvatarUrl
              : null;
    const isAvatarReady = Boolean(avatarSrc && loadedAvatarSrc === avatarSrc);

    useEffect(() => {
        const img = avatarRef.current;
        if (avatarSrc && img && img.complete && img.naturalWidth > 0) {
            setLoadedAvatarSrc(avatarSrc);
        }
    }, [avatarSrc]);

    // Smooth GSAP reveal once the resolved avatar image finishes loading
    useGSAP(
        () => {
            const img = avatarRef.current;
            if (!img) return;
            if (!isAvatarReady) {
                gsap.set(img, { opacity: 0 });
                return;
            }
            const reduced =
                typeof window !== "undefined" &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (reduced) {
                gsap.set(img, { opacity: 1 });
                return;
            }
            gsap.to(img, {
                opacity: 1,
                duration: 0.35,
                ease: "power2.out",
                overwrite: "auto",
            });
        },
        { scope: pageRef, dependencies: [isAvatarReady, avatarSrc] }
    );

    const statusCaption = activeDay
        ? formatActiveDayCaption(activeDay)
        : calendar
          ? `${calendar.totalContributions.toLocaleString()} contributions in the last year`
          : loading
            ? "Loading contribution activity..."
            : "Contribution history unavailable";

    return (
        <main
            ref={pageRef}
            className="flex min-h-dvh w-full items-center justify-center bg-white px-6 pt-24 pb-12 text-black md:px-[216px] md:py-16 lg:px-[240px]"
        >
            <section
                aria-label="GitHub Status"
                className="flex w-full max-w-[720px] flex-col"
            >
                {/* Display Header */}
                <header
                    data-github-reveal=""
                    className="mb-10 text-center md:mb-12 md:text-left will-change-transform"
                >
                    <h1 className="type-display m-0 text-black">
                        GitHub Status.
                    </h1>
                </header>

                {/* Editorial Profile + Metrics Strip */}
                <div
                    data-github-reveal=""
                    className="flex flex-col items-center justify-between gap-8 border-t border-b border-black/10 py-7 md:flex-row md:gap-6 will-change-transform"
                >
                    <div className="flex flex-col items-center gap-4 text-center md:flex-row md:text-left">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-[#f2f2f2] ring-1 ring-black/10">
                            {!isAvatarReady && (
                                <span
                                    aria-hidden="true"
                                    className="absolute inset-0 block animate-pulse rounded-full bg-[#f2f2f2]"
                                />
                            )}
                            {avatarSrc && (
                                <img
                                    ref={avatarRef}
                                    src={avatarSrc}
                                    alt={displayName}
                                    width={56}
                                    height={56}
                                    onLoad={() => setLoadedAvatarSrc(avatarSrc)}
                                    onError={() => {
                                        if (
                                            avatarSrc !==
                                            SITE_IDENTITY.fallbackAvatarUrl
                                        ) {
                                            setAvatarError(true);
                                        } else {
                                            setLoadedAvatarSrc(avatarSrc);
                                        }
                                    }}
                                    className="h-full w-full object-cover opacity-0 grayscale transition-[filter] duration-500 ease-out hover:grayscale-0"
                                />
                            )}
                        </div>
                        <div className="flex flex-col items-center gap-1.5 md:items-start">
                            <span className="type-body font-medium text-black">
                                {displayName}
                            </span>
                            <RollingText
                                as="a"
                                href={profileHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                label={`@${displayLogin}`}
                                ariaLabel={`Open @${displayLogin} on GitHub`}
                                className="text-black/55 hover:text-black"
                            />
                        </div>
                    </div>

                    {/* Repos / Followers / Following */}
                    <dl className="m-0 flex items-center gap-9 md:gap-10">
                        <div className="flex flex-col items-center md:items-end">
                            <dt className="order-2 mt-1 text-[12px] tracking-[-0.01em] text-black/45">
                                Repos
                            </dt>
                            <dd className="order-1 m-0 text-[22px] font-medium leading-none tracking-[-0.02em] text-black tabular-nums">
                                <span ref={reposRef}>
                                    {user ? user.public_repos : "—"}
                                </span>
                            </dd>
                        </div>

                        <div className="flex flex-col items-center md:items-end">
                            <dt className="order-2 mt-1 text-[12px] tracking-[-0.01em] text-black/45">
                                Followers
                            </dt>
                            <dd className="order-1 m-0 text-[22px] font-medium leading-none tracking-[-0.02em] text-black tabular-nums">
                                <span ref={followersRef}>
                                    {user ? user.followers : "—"}
                                </span>
                            </dd>
                        </div>

                        <div className="flex flex-col items-center md:items-end">
                            <dt className="order-2 mt-1 text-[12px] tracking-[-0.01em] text-black/45">
                                Following
                            </dt>
                            <dd className="order-1 m-0 text-[22px] font-medium leading-none tracking-[-0.02em] text-black tabular-nums">
                                <span ref={followingRef}>
                                    {user ? user.following : "—"}
                                </span>
                            </dd>
                        </div>
                    </dl>
                </div>

                {/* Contribution Matrix */}
                <div
                    data-github-reveal=""
                    className="pt-8 will-change-transform"
                >
                    <div className="mb-4 flex flex-col items-center justify-between gap-2 sm:flex-row">
                        <p
                            aria-live="polite"
                            className="m-0 text-[13px] leading-[1.2] tracking-[-0.01em] text-black/65 tabular-nums"
                        >
                            {statusCaption}
                        </p>

                        <div
                            aria-hidden="true"
                            className="flex items-center gap-1.5 text-[11px] text-black/45"
                        >
                            <span>Less</span>
                            <span className="inline-flex items-center gap-[3px]">
                                {LEGEND_LEVELS.map((level) => (
                                    <span
                                        key={level}
                                        className="inline-block h-[9px] w-[9px] rounded-[1.5px]"
                                        style={{
                                            backgroundColor:
                                                CONTRIBUTION_LEVEL_FILLS[level],
                                            boxShadow:
                                                level === 0
                                                    ? "inset 0 0 0 0.5px rgba(0,0,0,0.08)"
                                                    : undefined,
                                        }}
                                    />
                                ))}
                            </span>
                            <span>More</span>
                        </div>
                    </div>

                    {loading ? (
                        <GitHubCalendarSkeleton />
                    ) : calendar && calendar.contributions.length > 0 ? (
                        <GitHubCalendarGrid
                            contributions={calendar.contributions}
                            onActiveDayChange={setActiveDay}
                        />
                    ) : (
                        <div className="flex flex-col items-center justify-center gap-3 border border-black/10 px-6 py-10 text-center">
                            <p className="type-body m-0 text-black/60">
                                Live GitHub activity could not be reached right
                                now.
                            </p>
                            <RollingText
                                as="button"
                                label="Try again"
                                ariaLabel="Retry loading GitHub status"
                                onClick={() => setRetryToken((t) => t + 1)}
                            />
                        </div>
                    )}
                </div>

                {/* Footer Action */}
                <div
                    data-github-reveal=""
                    className="mt-9 flex items-center justify-center md:justify-start will-change-transform"
                >
                    <RollingText
                        as="a"
                        href={profileHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        label="View profile on GitHub"
                        ariaLabel="View full profile on GitHub"
                    />
                </div>
            </section>
        </main>
    );
}
