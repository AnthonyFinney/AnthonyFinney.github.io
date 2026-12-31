import { useEffect } from "react";
import TesseractScene from "@/components/TesseractScene";
import { useShell } from "@/context/useShell";
import { SITE_IDENTITY } from "@/data/portfolio";

export default function HomePage() {
    const { introPlayed, markIntroComplete } = useShell();

    useEffect(() => {
        document.title = SITE_IDENTITY.name;
    }, []);

    return (
        <main className="relative h-dvh w-full overflow-hidden bg-black text-white">
            <TesseractScene
                playIntro={!introPlayed}
                onIntroComplete={markIntroComplete}
            />
        </main>
    );
}
