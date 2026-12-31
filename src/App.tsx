import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import MorphSculptureScene from "@/components/MorphSculptureScene";
import NavigationOverlay from "@/components/NavigationOverlay";
import SiteChrome from "@/components/SiteChrome";
import { ShellProvider } from "@/context/ShellContext";
import { useShell } from "@/context/useShell";
import AboutPage from "@/pages/AboutPage";
import ContactPage from "@/pages/ContactPage";
import GitHubPage from "@/pages/GitHubPage";
import HomePage from "@/pages/HomePage";
import ProjectDetailPage from "@/pages/ProjectDetailPage";
import WorksPage from "@/pages/WorksPage";

function PersistentHomeScene() {
    const { pathname } = useLocation();
    const { introPlayed, menuOpen, markIntroComplete } = useShell();
    const isHome = pathname === "/";

    return (
        <div
            aria-hidden={!isHome}
            className={
                isHome
                    ? "fixed inset-0 z-10 visible pointer-events-auto"
                    : "fixed inset-0 -z-10 invisible pointer-events-none"
            }
        >
            <MorphSculptureScene
                playIntro={!introPlayed}
                onIntroComplete={markIntroComplete}
                active={isHome}
                interactive={isHome && !menuOpen}
            />
        </div>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <ShellProvider>
                <div className="relative min-h-dvh w-full">
                    <PersistentHomeScene />
                    <SiteChrome />
                    <Routes>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/works" element={<WorksPage />} />
                        <Route path="/works/:slug" element={<ProjectDetailPage />} />
                        <Route path="/github" element={<GitHubPage />} />
                        <Route path="/about" element={<AboutPage />} />
                        <Route path="/contact" element={<ContactPage />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                    <NavigationOverlay />
                </div>
            </ShellProvider>
        </BrowserRouter>
    );
}
