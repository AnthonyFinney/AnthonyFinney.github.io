import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import NavigationOverlay from "@/components/NavigationOverlay";
import SiteChrome from "@/components/SiteChrome";
import { ShellProvider } from "@/context/ShellContext";
import AboutPage from "@/pages/AboutPage";
import ContactPage from "@/pages/ContactPage";
import GitHubPage from "@/pages/GitHubPage";
import HomePage from "@/pages/HomePage";
import ProjectDetailPage from "@/pages/ProjectDetailPage";
import WorksPage from "@/pages/WorksPage";

export default function App() {
    return (
        <BrowserRouter>
            <ShellProvider>
                <div className="relative min-h-dvh w-full">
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
