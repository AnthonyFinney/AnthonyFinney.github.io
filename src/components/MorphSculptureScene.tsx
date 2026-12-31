import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
    AURA_FRAGMENT_SHADER,
    AURA_VERTEX_SHADER,
    CORE_FRAGMENT_SHADER,
    CORE_VERTEX_SHADER,
    DUST_FRAGMENT_SHADER,
    DUST_VERTEX_SHADER,
    VEIL_FRAGMENT_SHADER,
    VEIL_VERTEX_SHADER,
    buildMorphIntroSvgPath,
    createChromaticDustGeometry,
    createGeodesicSphereGeometry,
    createHarmonicVeilGeometry,
} from "@/lib/morphSculpture";

gsap.registerPlugin(useGSAP);

interface InteractionState {
    isDragging: boolean;
    downX: number;
    downY: number;
    lastX: number;
    lastY: number;
    velX: number;
    velY: number;
    rotX: number;
    rotY: number;
    pointerX: number;
    pointerY: number;
    smoothPointerX: number;
    smoothPointerY: number;
    pulse: number;
    morphBoost: number;
}

function LivingSculpture({
    interactionRef,
    reducedMotion,
}: {
    interactionRef: React.RefObject<InteractionState>;
    reducedMotion: boolean;
}) {
    const { viewport, gl } = useThree();
    const sculptureGroupRef = useRef<THREE.Group>(null);
    const dustGroupRef = useRef<THREE.Group>(null);

    const timeRef = useRef(0);
    const morphTimeRef = useRef(0.12);
    const colorTimeRef = useRef(0.25);

    const {
        coreGeometry,
        coreMaterial,
        veilGeometry,
        veilMaterial,
        dustGeometry,
        dustMaterial,
        auraGeometry,
        auraMaterial,
    } = useMemo(() => {
        const isCompact = typeof window !== "undefined" && window.innerWidth < 768;
        const cGeo = createGeodesicSphereGeometry(isCompact ? 5 : 7);
        const cMat = new THREE.ShaderMaterial({
            vertexShader: CORE_VERTEX_SHADER,
            fragmentShader: CORE_FRAGMENT_SHADER,
            uniforms: {
                uTime: { value: 0 },
                uMorphTime: { value: 0.12 },
                uColorTime: { value: 0.25 },
                uPointer: { value: new THREE.Vector2(0, 0) },
                uPulse: { value: 0 },
            },
        });

        const vGeo = createHarmonicVeilGeometry();
        const vMat = new THREE.ShaderMaterial({
            vertexShader: VEIL_VERTEX_SHADER,
            fragmentShader: VEIL_FRAGMENT_SHADER,
            uniforms: {
                uTime: { value: 0 },
                uMorphTime: { value: 0.12 },
                uColorTime: { value: 0.25 },
                uPointer: { value: new THREE.Vector2(0, 0) },
                uPulse: { value: 0 },
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        });

        const dGeo = createChromaticDustGeometry(isCompact ? 220 : 380);
        const dMat = new THREE.ShaderMaterial({
            vertexShader: DUST_VERTEX_SHADER,
            fragmentShader: DUST_FRAGMENT_SHADER,
            uniforms: {
                uTime: { value: 0 },
                uColorTime: { value: 0.25 },
                uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        });

        const aGeo = new THREE.PlaneGeometry(6.8, 6.8);
        const aMat = new THREE.ShaderMaterial({
            vertexShader: AURA_VERTEX_SHADER,
            fragmentShader: AURA_FRAGMENT_SHADER,
            uniforms: {
                uTime: { value: 0 },
                uColorTime: { value: 0.25 },
                uPulse: { value: 0 },
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        });

        return {
            coreGeometry: cGeo,
            coreMaterial: cMat,
            veilGeometry: vGeo,
            veilMaterial: vMat,
            dustGeometry: dGeo,
            dustMaterial: dMat,
            auraGeometry: aGeo,
            auraMaterial: aMat,
        };
    }, []);

    useEffect(() => {
        return () => {
            coreGeometry.dispose();
            coreMaterial.dispose();
            veilGeometry.dispose();
            veilMaterial.dispose();
            dustGeometry.dispose();
            dustMaterial.dispose();
            auraGeometry.dispose();
            auraMaterial.dispose();
        };
    }, [
        coreGeometry,
        coreMaterial,
        veilGeometry,
        veilMaterial,
        dustGeometry,
        dustMaterial,
        auraGeometry,
        auraMaterial,
    ]);

    const responsiveScale = useMemo(() => {
        const minDim = Math.min(viewport.width, viewport.height);
        return Math.min(1.18, Math.max(0.68, minDim * 0.235));
    }, [viewport.width, viewport.height]);

    useFrame((_, rawDelta) => {
        const delta = Math.min(rawDelta, 0.05);
        const inter = interactionRef.current;

        if (!reducedMotion) {
            timeRef.current += delta;
            // Distinct non-harmonic cycle speeds so shape x color pairings keep evolving
            // Full 4-shape cycle ~26s; full 4-palette cycle ~19s
            morphTimeRef.current += delta * 0.155;
            colorTimeRef.current += delta * 0.21;
        }

        if (inter) {
            // Smooth interactive morph impulse (on click) & ripple decay
            if (inter.morphBoost > 0.0005) {
                const step = inter.morphBoost * Math.min(1, delta * 3.8);
                morphTimeRef.current += step;
                colorTimeRef.current += step * 0.85;
                inter.morphBoost -= step;
            }
            inter.pulse *= Math.pow(0.08, delta);

            // Smooth pointer tracking
            const follow = 1 - Math.exp(-delta * 6.0);
            inter.smoothPointerX += (inter.pointerX - inter.smoothPointerX) * follow;
            inter.smoothPointerY += (inter.pointerY - inter.smoothPointerY) * follow;

            if (!inter.isDragging) {
                inter.rotY += inter.velX;
                inter.rotX += inter.velY;
                inter.velX *= Math.pow(0.06, delta);
                inter.velY *= Math.pow(0.06, delta);
            }
        }

        const t = timeRef.current;
        const mt = morphTimeRef.current;
        const ct = colorTimeRef.current;
        const px = inter?.smoothPointerX ?? 0;
        const py = inter?.smoothPointerY ?? 0;
        const pulse = inter?.pulse ?? 0;

        // Update core sculpture uniforms
        coreMaterial.uniforms.uTime.value = t;
        coreMaterial.uniforms.uMorphTime.value = mt;
        coreMaterial.uniforms.uColorTime.value = ct;
        coreMaterial.uniforms.uPointer.value.set(px, py);
        coreMaterial.uniforms.uPulse.value = pulse;

        // Update outer harmonic veil uniforms
        veilMaterial.uniforms.uTime.value = t;
        veilMaterial.uniforms.uMorphTime.value = mt;
        veilMaterial.uniforms.uColorTime.value = ct;
        veilMaterial.uniforms.uPointer.value.set(px, py);
        veilMaterial.uniforms.uPulse.value = pulse;

        // Update dust & aura uniforms
        dustMaterial.uniforms.uTime.value = t;
        dustMaterial.uniforms.uColorTime.value = ct;
        dustMaterial.uniforms.uPixelRatio.value = gl.getPixelRatio();

        auraMaterial.uniforms.uTime.value = t;
        auraMaterial.uniforms.uColorTime.value = ct;
        auraMaterial.uniforms.uPulse.value = pulse;

        if (sculptureGroupRef.current) {
            const autoRotY = reducedMotion ? 0.35 : t * 0.22;
            const autoRotX = reducedMotion ? 0.22 : Math.sin(t * 0.27) * 0.24 + t * 0.06;
            const autoRotZ = reducedMotion ? 0.0 : Math.cos(t * 0.19) * 0.14;

            sculptureGroupRef.current.rotation.y = autoRotY + (inter?.rotY ?? 0) + px * 0.38;
            sculptureGroupRef.current.rotation.x = autoRotX + (inter?.rotX ?? 0) + py * 0.32;
            sculptureGroupRef.current.rotation.z = autoRotZ;
        }

        if (dustGroupRef.current) {
            dustGroupRef.current.rotation.y = (inter?.rotY ?? 0) * 0.25 + px * 0.12;
            dustGroupRef.current.rotation.x = (inter?.rotX ?? 0) * 0.25 + py * 0.12;
        }
    });

    return (
        <>
            {/* Breathing ambient chromatic aura behind the sculpture */}
            <mesh position={[0, 0, -2.1]} geometry={auraGeometry} material={auraMaterial} />

            {/* Subtle orbital chromatic stardust field */}
            <group ref={dustGroupRef} scale={responsiveScale}>
                <points geometry={dustGeometry} material={dustMaterial} />
            </group>

            {/* Morphing core sculpture + phase-lagged holographic harmonic veil */}
            <group ref={sculptureGroupRef} scale={responsiveScale}>
                <mesh geometry={coreGeometry} material={coreMaterial} />
                <lineSegments geometry={veilGeometry} material={veilMaterial} />
            </group>
        </>
    );
}

interface MorphSculptureSceneProps {
    playIntro: boolean;
    onIntroComplete: () => void;
}

export default function MorphSculptureScene({
    playIntro,
    onIntroComplete,
}: MorphSculptureSceneProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const backdropRef = useRef<HTMLDivElement>(null);
    const wireframeRef = useRef<SVGSVGElement>(null);
    const wirePathRef = useRef<SVGPathElement>(null);
    const wireDotRef = useRef<SVGCircleElement>(null);
    const canvasWrapRef = useRef<HTMLDivElement>(null);

    const interactionRef = useRef<InteractionState>({
        isDragging: false,
        downX: 0,
        downY: 0,
        lastX: 0,
        lastY: 0,
        velX: 0,
        velY: 0,
        rotX: 0,
        rotY: 0,
        pointerX: 0,
        pointerY: 0,
        smoothPointerX: 0,
        smoothPointerY: 0,
        pulse: 0,
        morphBoost: 0,
    });

    const reducedMotion = useMemo(
        () =>
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        []
    );

    const wireframePath = useMemo(() => buildMorphIntroSvgPath(1440, 900, 310), []);

    useGSAP(
        () => {
            if (!playIntro || reducedMotion) {
                gsap.set(backdropRef.current, { opacity: 0, pointerEvents: "none" });
                gsap.set(wireframeRef.current, { opacity: 0, pointerEvents: "none" });
                gsap.set(canvasWrapRef.current, { opacity: 1, scale: 1 });
                onIntroComplete();
                return;
            }

            const pathEl = wirePathRef.current;
            const totalLen = pathEl ? pathEl.getTotalLength() : 4200;

            gsap.set(backdropRef.current, { opacity: 1 });
            gsap.set(canvasWrapRef.current, { opacity: 0, scale: 0.92 });
            gsap.set(wireframeRef.current, { opacity: 1, scale: 0.92 });
            gsap.set(wireDotRef.current, { opacity: 1, scale: 1 });

            if (pathEl) {
                gsap.set(pathEl, {
                    strokeDasharray: totalLen,
                    strokeDashoffset: totalLen,
                });
            }

            const tl = gsap.timeline({
                onComplete: () => {
                    onIntroComplete();
                },
            });

            tl.to(wireDotRef.current, {
                opacity: 0,
                duration: 0.25,
                ease: "power2.out",
            })
                .to(
                    pathEl,
                    {
                        strokeDashoffset: 0,
                        duration: 1.0,
                        ease: "power2.inOut",
                    },
                    "<0.05"
                )
                .to(
                    wireframeRef.current,
                    {
                        scale: 1,
                        duration: 1.0,
                        ease: "power2.out",
                    },
                    "<"
                )
                .to(
                    backdropRef.current,
                    {
                        opacity: 0,
                        duration: 0.8,
                        ease: "power3.inOut",
                    },
                    "-=0.15"
                )
                .to(
                    wireframeRef.current,
                    {
                        opacity: 0,
                        duration: 0.65,
                        ease: "power2.inOut",
                    },
                    "<"
                )
                .to(
                    canvasWrapRef.current,
                    {
                        opacity: 1,
                        scale: 1,
                        duration: 0.9,
                        ease: "power3.out",
                    },
                    "<0.1"
                );
        },
        { scope: containerRef, dependencies: [playIntro, reducedMotion] }
    );

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        const inter = interactionRef.current;
        inter.isDragging = true;
        inter.downX = e.clientX;
        inter.downY = e.clientY;
        inter.lastX = e.clientX;
        inter.lastY = e.clientY;
        inter.velX = 0;
        inter.velY = 0;
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const inter = interactionRef.current;
        const rect = e.currentTarget.getBoundingClientRect();
        inter.pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        inter.pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

        if (!inter.isDragging) return;
        const dx = (e.clientX - inter.lastX) * 0.0075;
        const dy = (e.clientY - inter.lastY) * 0.0075;
        inter.rotY += dx;
        inter.rotX += dy;
        inter.velX = dx;
        inter.velY = dy;
        inter.lastX = e.clientX;
        inter.lastY = e.clientY;
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        const inter = interactionRef.current;
        if (inter.isDragging) {
            const moved = Math.hypot(e.clientX - inter.downX, e.clientY - inter.downY);
            // A quick click/tap sends a mesmerizing harmonic ripple & nudges the morph/color transition
            if (moved < 6 && !reducedMotion) {
                inter.pulse = 1.0;
                inter.morphBoost += 0.95;
            }
        }
        inter.isDragging = false;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }
    };

    return (
        <div
            ref={containerRef}
            className="relative h-full w-full overflow-hidden bg-black select-none cursor-grab active:cursor-grabbing"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            aria-hidden="true"
        >
            {/* Live R3F Morphing Iridescent Sculpture Canvas */}
            <div ref={canvasWrapRef} className="absolute inset-0">
                <Canvas
                    dpr={[1, 2]}
                    camera={{ position: [0, 0, 5.4], fov: 38 }}
                    gl={{
                        antialias: true,
                        alpha: true,
                        powerPreference: "high-performance",
                        toneMapping: THREE.ACESFilmicToneMapping,
                        toneMappingExposure: 1.08,
                    }}
                    style={{ width: "100%", height: "100%", background: "transparent" }}
                >
                    <LivingSculpture
                        interactionRef={interactionRef}
                        reducedMotion={reducedMotion}
                    />
                </Canvas>
            </div>

            {/* Entry loading white backdrop */}
            <div
                ref={backdropRef}
                className="pointer-events-none absolute inset-0 bg-white"
            />

            {/* Entry loading black harmonic wireframe */}
            <svg
                ref={wireframeRef}
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 1440 900"
                preserveAspectRatio="xMidYMid slice"
            >
                <path
                    ref={wirePathRef}
                    fill="none"
                    stroke="#000000"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d={wireframePath}
                />
                <circle
                    ref={wireDotRef}
                    cx="720"
                    cy="450"
                    r="1.2"
                    fill="#000000"
                />
            </svg>
        </div>
    );
}
