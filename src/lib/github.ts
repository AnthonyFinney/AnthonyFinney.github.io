export interface GitHubUser {
    login: string;
    avatar_url: string;
    html_url: string;
    name: string | null;
    bio: string | null;
    public_repos: number;
    followers: number;
    following: number;
}

export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export const CONTRIBUTION_LEVEL_FILLS: Record<ContributionLevel, string> = {
    0: "#f2f2f2",
    1: "#d4d4d4",
    2: "#8c8c8c",
    3: "#404040",
    4: "#000000",
};

export interface ContributionDay {
    date: string;
    count: number;
    level: ContributionLevel;
}

export interface ContributionWeek {
    days: (ContributionDay | null)[];
}

export interface MonthLabel {
    label: string;
    weekIndex: number;
}

export interface GitHubCalendarData {
    totalContributions: number;
    contributions: ContributionDay[];
}

export interface GitHubStatusPayload {
    user: GitHubUser | null;
    calendar: GitHubCalendarData | null;
    fetchedAt: number;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const MONTH_NAMES = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
] as const;

function getCacheKey(username: string) {
    return `portfolio_github_status_v1_${username.toLowerCase()}`;
}

export function readCachedGitHubStatus(
    username: string
): GitHubStatusPayload | null {
    if (typeof window === "undefined") return null;
    try {
        const raw = window.sessionStorage.getItem(getCacheKey(username));
        if (!raw) return null;
        const parsed = JSON.parse(raw) as GitHubStatusPayload;
        if (!parsed || typeof parsed.fetchedAt !== "number") return null;
        if (Date.now() - parsed.fetchedAt > CACHE_TTL_MS) {
            window.sessionStorage.removeItem(getCacheKey(username));
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
}

function writeCachedGitHubStatus(
    username: string,
    payload: GitHubStatusPayload
) {
    if (typeof window === "undefined") return;
    try {
        window.sessionStorage.setItem(
            getCacheKey(username),
            JSON.stringify(payload)
        );
    } catch {
        // Ignore storage quota or private-mode errors
    }
}

function parseIsoDateUtc(dateStr: string): Date {
    const [year, month, day] = dateStr.split("-").map(Number);
    return new Date(Date.UTC(year, (month || 1) - 1, day || 1));
}

export function formatContributionDate(dateStr: string): string {
    const date = parseIsoDateUtc(dateStr);
    return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
    }).format(date);
}

export function buildCalendarWeeks(contributions: ContributionDay[]): {
    weeks: ContributionWeek[];
    monthLabels: MonthLabel[];
} {
    if (contributions.length === 0) {
        return { weeks: [], monthLabels: [] };
    }

    const weeks: ContributionWeek[] = [];
    const firstDate = parseIsoDateUtc(contributions[0].date);
    const leadingEmpty = firstDate.getUTCDay(); // 0 = Sunday

    let currentWeek: (ContributionDay | null)[] = Array.from(
        { length: leadingEmpty },
        () => null
    );

    for (const day of contributions) {
        currentWeek.push(day);
        if (currentWeek.length === 7) {
            weeks.push({ days: currentWeek });
            currentWeek = [];
        }
    }

    if (currentWeek.length > 0) {
        while (currentWeek.length < 7) {
            currentWeek.push(null);
        }
        weeks.push({ days: currentWeek });
    }

    const monthLabels: MonthLabel[] = [];
    let lastMonth = -1;
    let lastLabeledWeek = -4;

    weeks.forEach((week, weekIndex) => {
        const firstDayOfWeek = week.days.find((d) => d !== null);
        if (!firstDayOfWeek) return;

        const month = parseIsoDateUtc(firstDayOfWeek.date).getUTCMonth();
        if (month !== lastMonth) {
            lastMonth = month;
            // Skip placing overlapping labels too close to the previous month label
            if (weekIndex - lastLabeledWeek >= 3) {
                monthLabels.push({
                    label: MONTH_NAMES[month],
                    weekIndex,
                });
                lastLabeledWeek = weekIndex;
            }
        }
    });

    return { weeks, monthLabels };
}

export async function fetchGitHubStatus(
    username: string,
    options?: { bypassCache?: boolean; signal?: AbortSignal }
): Promise<GitHubStatusPayload> {
    if (!options?.bypassCache) {
        const cached = readCachedGitHubStatus(username);
        if (cached && (cached.user || cached.calendar)) {
            return cached;
        }
    }

    const encoded = encodeURIComponent(username);
    const [userResult, calendarResult] = await Promise.allSettled([
        fetch(`https://api.github.com/users/${encoded}`, {
            headers: { Accept: "application/vnd.github+json" },
            signal: options?.signal,
        }),
        fetch(
            `https://github-contributions-api.jogruber.de/v4/${encoded}?y=last`,
            {
                headers: { Accept: "application/json" },
                signal: options?.signal,
            }
        ),
    ]);

    let user: GitHubUser | null = null;
    if (userResult.status === "fulfilled" && userResult.value.ok) {
        const rawUser = (await userResult.value.json()) as Partial<GitHubUser>;
        if (rawUser && typeof rawUser.login === "string") {
            user = {
                login: rawUser.login,
                avatar_url: rawUser.avatar_url ?? "",
                html_url:
                    rawUser.html_url ?? `https://github.com/${rawUser.login}`,
                name: rawUser.name ?? null,
                bio: rawUser.bio ?? null,
                public_repos: Number(rawUser.public_repos ?? 0),
                followers: Number(rawUser.followers ?? 0),
                following: Number(rawUser.following ?? 0),
            };
        }
    }

    let calendar: GitHubCalendarData | null = null;
    if (calendarResult.status === "fulfilled" && calendarResult.value.ok) {
        const rawCalendar = (await calendarResult.value.json()) as {
            total?: Record<string, number>;
            contributions?: Array<{
                date: string;
                count: number;
                level: number;
            }>;
        };

        if (Array.isArray(rawCalendar.contributions)) {
            const contributions: ContributionDay[] =
                rawCalendar.contributions.map((entry) => ({
                    date: entry.date,
                    count: Number(entry.count ?? 0),
                    level: Math.max(
                        0,
                        Math.min(4, Number(entry.level ?? 0))
                    ) as ContributionLevel,
                }));

            const computedTotal = contributions.reduce(
                (acc, day) => acc + day.count,
                0
            );
            const totalContributions =
                typeof rawCalendar.total?.lastYear === "number"
                    ? rawCalendar.total.lastYear
                    : computedTotal;

            calendar = {
                totalContributions,
                contributions,
            };
        }
    }

    const payload: GitHubStatusPayload = {
        user,
        calendar,
        fetchedAt: Date.now(),
    };

    if (user || calendar) {
        writeCachedGitHubStatus(username, payload);
    }

    return payload;
}
