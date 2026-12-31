import { useEffect } from "react";
import MorphSculptureScene from "@/components/MorphSculptureScene";
import { useShell } from "@/context/useShell";
import { SITE_IDENTITY } from "@/data/portfolio";

export default function HomePage() {
    const { introPlayed, markIntroComplete } = useShell();

    useEffect(() => {
        document.title = SITE_IDENTITY.name;
    }, []);

    return (
        <main className="relative h-dvh w-full overflow-hidden bg-black text-white">
            <MorphSculptureScene
                playIntro={!introPlayed}
                onIntroComplete={markIntroComplete}
            />
        </main>
    );
}
