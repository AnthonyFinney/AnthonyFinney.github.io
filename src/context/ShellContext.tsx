import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ShellContext } from "@/context/useShell";

export function ShellProvider({ children }: { children: ReactNode }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [introPlayed, setIntroPlayed] = useState(false);
    const [homeChromeReady, setHomeChromeReady] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    const openMenu = useCallback(() => {
        setMenuOpen(true);
    }, []);

    const closeMenu = useCallback(() => {
        if (location.pathname !== "/") {
            setIntroPlayed(true);
            setHomeChromeReady(true);
            navigate("/");
        }
        setMenuOpen(false);
    }, [location.pathname, navigate]);

    const navigateFromMenu = useCallback(
        (to: string) => {
            if (location.pathname !== to) {
                setIntroPlayed(true);
                setHomeChromeReady(true);
                navigate(to);
            }
            setMenuOpen(false);
        },
        [location.pathname, navigate]
    );

    const markIntroComplete = useCallback(() => {
        setIntroPlayed(true);
        setHomeChromeReady(true);
    }, []);

    const value = useMemo(
        () => ({
            menuOpen,
            openMenu,
            closeMenu,
            navigateFromMenu,
            introPlayed,
            homeChromeReady,
            markIntroComplete,
        }),
        [
            menuOpen,
            openMenu,
            closeMenu,
            navigateFromMenu,
            introPlayed,
            homeChromeReady,
            markIntroComplete,
        ]
    );

    return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}
