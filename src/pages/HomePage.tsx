import { useEffect } from "react";
import { SITE_IDENTITY } from "@/data/portfolio";

export default function HomePage() {
    useEffect(() => {
        document.title = SITE_IDENTITY.name;
    }, []);

    // MorphSculptureScene stays mounted persistently in App so returning to "/"
    // never recreates the WebGL context, shaders, or 327k-triangle geometry.
    return (
        <main className="pointer-events-none relative h-dvh w-full overflow-hidden bg-transparent text-white" />
    );
}
