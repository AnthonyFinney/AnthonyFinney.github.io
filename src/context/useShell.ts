import { createContext, useContext } from "react";

export interface ShellContextValue {
    menuOpen: boolean;
    openMenu: () => void;
    closeMenu: () => void;
    navigateFromMenu: (to: string) => void;
    introPlayed: boolean;
    homeChromeReady: boolean;
    markIntroComplete: () => void;
}

export const ShellContext = createContext<ShellContextValue | null>(null);

export function useShell() {
    const ctx = useContext(ShellContext);
    if (!ctx) {
        throw new Error("useShell must be used inside ShellProvider");
    }
    return ctx;
}
