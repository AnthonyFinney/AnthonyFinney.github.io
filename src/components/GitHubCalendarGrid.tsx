import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
    CONTRIBUTION_LEVEL_FILLS,
    buildCalendarWeeks,
    formatContributionDate,
    type ContributionDay,
} from "@/lib/github";

gsap.registerPlugin(useGSAP);

const CELL_SIZE = 10;
const CELL_GAP = 3;
const STEP = CELL_SIZE + CELL_GAP;
const MONTH_LABEL_HEIGHT = 18;
const GRID_HEIGHT = MONTH_LABEL_HEIGHT + 7 * STEP - CELL_GAP;
const DEFAULT_WEEKS = 53;

interface GitHubCalendarGridProps {
    contributions: ContributionDay[];
    onActiveDayChange: (day: ContributionDay | null) => void;
}

export function GitHubCalendarSkeleton() {
    const svgWidth = DEFAULT_WEEKS * STEP - CELL_GAP;

    return (
        <div
            aria-hidden="true"
            className="no-scrollbar w-full overflow-x-auto pb-1 md:overflow-visible md:pb-0"
        >
            <svg
                viewBox={`0 0 ${svgWidth} ${GRID_HEIGHT}`}
                className="block h-auto w-full min-w-[640px] animate-pulse md:min-w-0"
                role="presentation"
            >
                {Array.from({ length: DEFAULT_WEEKS }).map((_, weekIdx) => (
                    <g key={weekIdx} transform={`translate(${weekIdx * STEP}, 0)`}>
                        {Array.from({ length: 7 }).map((__, dayIdx) => (
                            <rect
                                key={dayIdx}
                                x={0}
                                y={MONTH_LABEL_HEIGHT + dayIdx * STEP}
                                width={CELL_SIZE}
                                height={CELL_SIZE}
                                rx={1.5}
                                fill="#f2f2f2"
                            />
                        ))}
                    </g>
                ))}
            </svg>
        </div>
    );
}

export default function GitHubCalendarGrid({
    contributions,
    onActiveDayChange,
}: GitHubCalendarGridProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const [activeDate, setActiveDate] = useState<string | null>(null);

    const { weeks, monthLabels } = useMemo(
        () => buildCalendarWeeks(contributions),
        [contributions]
    );

    const weekCount = Math.max(weeks.length, 1);
    const svgWidth = weekCount * STEP - CELL_GAP;

    // On mobile viewports, start scrolled to the most recent weeks on the right
    useEffect(() => {
        const el = scrollRef.current;
        if (!el) return;
        if (el.scrollWidth > el.clientWidth) {
            el.scrollLeft = el.scrollWidth - el.clientWidth;
        }
    }, [weekCount]);

    // GSAP column-by-column architectural reveal
    useGSAP(
        () => {
            if (!containerRef.current || weeks.length === 0) return;
            const reduced =
                typeof window !== "undefined" &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (reduced) return;

            const weekColumns =
                containerRef.current.querySelectorAll("[data-week-col]");
            const labels =
                containerRef.current.querySelectorAll("[data-month-label]");

            gsap.fromTo(
                weekColumns,
                { opacity: 0, y: 6 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.48,
                    stagger: 0.01,
                    ease: "power3.out",
                    overwrite: "auto",
                }
            );

            gsap.fromTo(
                labels,
                { opacity: 0 },
                {
                    opacity: 1,
                    duration: 0.45,
                    stagger: 0.025,
                    delay: 0.12,
                    ease: "power2.out",
                    overwrite: "auto",
                }
            );
        },
        { scope: containerRef, dependencies: [contributions] }
    );

    const handleSelectDay = (day: ContributionDay | null) => {
        setActiveDate(day ? day.date : null);
        onActiveDayChange(day);
    };

    return (
        <div
            ref={containerRef}
            className="w-full"
            onPointerLeave={() => handleSelectDay(null)}
        >
            <div
                ref={scrollRef}
                className="no-scrollbar w-full overflow-x-auto pb-1 md:overflow-visible md:pb-0"
            >
                <svg
                    viewBox={`0 0 ${svgWidth} ${GRID_HEIGHT}`}
                    className="block h-auto w-full min-w-[640px] select-none md:min-w-0"
                    role="img"
                    aria-label="GitHub contribution heatmap for the last 12 months"
                >
                    {/* Month labels */}
                    {monthLabels.map((month) => (
                        <text
                            key={`${month.label}-${month.weekIndex}`}
                            data-month-label=""
                            x={month.weekIndex * STEP}
                            y={10}
                            fill="rgba(0, 0, 0, 0.42)"
                            fontSize={10}
                            fontFamily="var(--font-inter)"
                            letterSpacing="-0.01em"
                        >
                            {month.label}
                        </text>
                    ))}

                    {/* Week columns */}
                    {weeks.map((week, weekIdx) => (
                        <g
                            key={weekIdx}
                            data-week-col=""
                            transform={`translate(${weekIdx * STEP}, 0)`}
                        >
                            {week.days.map((day, dayIdx) => {
                                if (!day) return null;
                                const isActive = activeDate === day.date;
                                const countLabel =
                                    day.count === 0
                                        ? "No contributions"
                                        : day.count === 1
                                          ? "1 contribution"
                                          : `${day.count} contributions`;

                                return (
                                    <rect
                                        key={day.date}
                                        x={0}
                                        y={MONTH_LABEL_HEIGHT + dayIdx * STEP}
                                        width={CELL_SIZE}
                                        height={CELL_SIZE}
                                        rx={1.5}
                                        fill={CONTRIBUTION_LEVEL_FILLS[day.level]}
                                        stroke={
                                            isActive
                                                ? "#000000"
                                                : day.level === 0
                                                  ? "rgba(0, 0, 0, 0.05)"
                                                  : "none"
                                        }
                                        strokeWidth={isActive ? 1 : 0.5}
                                        className="cursor-pointer transition-[fill,stroke] duration-150 outline-none"
                                        tabIndex={0}
                                        role="gridcell"
                                        aria-label={`${countLabel} on ${formatContributionDate(day.date)}`}
                                        onPointerEnter={() => handleSelectDay(day)}
                                        onFocus={() => handleSelectDay(day)}
                                        onBlur={() => handleSelectDay(null)}
                                    />
                                );
                            })}
                        </g>
                    ))}
                </svg>
            </div>
        </div>
    );
}
