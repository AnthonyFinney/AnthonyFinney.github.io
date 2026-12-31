import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
    TESSERACT_EDGES,
    TESSERACT_FACES,
    TESSERACT_VERTICES,
    buildWireframeSvgPath,
    getVertexGlassColor,
    projectVertex4Dto3D,
    type RotationAngles4D,
} from "@/lib/tesseract4d";

gsap.registerPlugin(useGSAP);

interface SharedDragState {
    isDragging: boolean;
    lastX: number;
    lastY: number;
    velX: number;
    velY: number;
    offsetX: number;
    offsetY: number;
    pointerX: number;
    pointerY: number;
}

const INITIAL_ANGLES: RotationAngles4D = {
    xy: 0.42,
    xz: -0.55,
    xw: 0.72,
    yz: 0.36,
    yw: 0.48,
    zw: -0.25,
};

const FACE_VERTEX_SHADER = /* glsl */ `
    attribute vec3 aColor;
    varying vec3 vColor;
    varying vec3 vNormalView;
    varying vec3 vViewDir;

    void main() {
        vColor = aColor;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
    }
`;

const FACE_FRAGMENT_SHADER = /* glsl */ `
    varying vec3 vColor;
    varying vec3 vNormalView;
    varying vec3 vViewDir;

    void main() {
        float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
        float fresnel = pow(1.0 - ndotv, 1.8);
        vec3 col = vColor * (0.82 + fresnel * 0.55);
        float alpha = 0.27 + fresnel * 0.16;
        gl_FragColor = vec4(col, alpha);
    }
`;

function HypercubeMesh({
    dragRef,
    reducedMotion,
}: {
    dragRef: React.RefObject<SharedDragState>;
    reducedMotion: boolean;
}) {
    const { viewport } = useThree();
    const anglesRef = useRef<RotationAngles4D>({ ...INITIAL_ANGLES });
    const projectedRef = useRef<[number, number, number][]>(
        Array.from({ length: 16 }, () => [0, 0, 0])
    );

    const { faceGeometry, faceMaterial, edgeGeometry, edgeMaterial } = useMemo(() => {
        // 24 faces * 2 triangles * 3 vertices = 144 vertices
        const facePositions = new Float32Array(TESSERACT_FACES.length * 6 * 3);
        const faceColors = new Float32Array(TESSERACT_FACES.length * 6 * 3);

        let colorCursor = 0;
        for (const [v0, v1, v2, v3] of TESSERACT_FACES) {
            const c0 = getVertexGlassColor(TESSERACT_VERTICES[v0]);
            const c1 = getVertexGlassColor(TESSERACT_VERTICES[v1]);
            const c2 = getVertexGlassColor(TESSERACT_VERTICES[v2]);
            const c3 = getVertexGlassColor(TESSERACT_VERTICES[v3]);

            const triColors = [c0, c1, c2, c0, c2, c3];
            for (const c of triColors) {
                faceColors[colorCursor++] = c[0];
                faceColors[colorCursor++] = c[1];
                faceColors[colorCursor++] = c[2];
            }
        }

        const fGeo = new THREE.BufferGeometry();
        fGeo.setAttribute("position", new THREE.BufferAttribute(facePositions, 3));
        fGeo.setAttribute("aColor", new THREE.BufferAttribute(faceColors, 3));

        const fMat = new THREE.ShaderMaterial({
            vertexShader: FACE_VERTEX_SHADER,
            fragmentShader: FACE_FRAGMENT_SHADER,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
        });

        // 32 edges * 2 vertices = 64 vertices
        const edgePositions = new Float32Array(TESSERACT_EDGES.length * 2 * 3);
        const eGeo = new THREE.BufferGeometry();
        eGeo.setAttribute("position", new THREE.BufferAttribute(edgePositions, 3));

        const eMat = new THREE.LineBasicMaterial({
            color: new THREE.Color("#cbc3d3"),
            transparent: true,
            opacity: 0.54,
            depthWrite: false,
        });

        return {
            faceGeometry: fGeo,
            faceMaterial: fMat,
            edgeGeometry: eGeo,
            edgeMaterial: eMat,
        };
    }, []);

    useEffect(() => {
        return () => {
            faceGeometry.dispose();
            faceMaterial.dispose();
            edgeGeometry.dispose();
            edgeMaterial.dispose();
        };
    }, [faceGeometry, faceMaterial, edgeGeometry, edgeMaterial]);

    // Responsive scale so the hypercube proportions match shanzhy.io on both desktop and mobile
    const responsiveScale = useMemo(() => {
        const minDim = Math.min(viewport.width, viewport.height);
        return Math.min(1.18, Math.max(0.72, minDim * 0.215));
    }, [viewport.width, viewport.height]);

    useFrame((_, rawDelta) => {
        const delta = Math.min(rawDelta, 0.05);
        const drag = dragRef.current;
        const a = anglesRef.current;

        if (!reducedMotion) {
            a.xw += delta * 0.26;
            a.yw += delta * 0.19;
            a.zw += delta * 0.13;
            a.xy += delta * 0.09;
            a.xz += delta * 0.12;
        }

        if (drag) {
            if (!drag.isDragging) {
                drag.offsetX += drag.velX;
                drag.offsetY += drag.velY;
                drag.velX *= 0.93;
                drag.velY *= 0.93;
            }
        }

        const effectiveAngles: RotationAngles4D = {
            xy: a.xy + (drag?.pointerX ?? 0) * 0.22,
            xz: a.xz + (drag?.offsetX ?? 0) + (drag?.pointerX ?? 0) * 0.35,
            xw: a.xw + (drag?.offsetX ?? 0) * 0.35,
            yz: a.yz + (drag?.offsetY ?? 0) + (drag?.pointerY ?? 0) * 0.28,
            yw: a.yw + (drag?.offsetY ?? 0) * 0.25,
            zw: a.zw,
        };

        const proj = projectedRef.current;
        for (let i = 0; i < 16; i++) {
            const p = projectVertex4Dto3D(TESSERACT_VERTICES[i], effectiveAngles, 3.15, 1.85);
            proj[i][0] = p[0];
            proj[i][1] = p[1];
            proj[i][2] = p[2];
        }

        const fPos = faceGeometry.getAttribute("position") as THREE.BufferAttribute;
        const fArr = fPos.array as Float32Array;
        let fi = 0;
        for (const [v0, v1, v2, v3] of TESSERACT_FACES) {
            const p0 = proj[v0];
            const p1 = proj[v1];
            const p2 = proj[v2];
            const p3 = proj[v3];

            // Triangle 1: v0, v1, v2
            fArr[fi++] = p0[0];
            fArr[fi++] = p0[1];
            fArr[fi++] = p0[2];
            fArr[fi++] = p1[0];
            fArr[fi++] = p1[1];
            fArr[fi++] = p1[2];
            fArr[fi++] = p2[0];
            fArr[fi++] = p2[1];
            fArr[fi++] = p2[2];

            // Triangle 2: v0, v2, v3
            fArr[fi++] = p0[0];
            fArr[fi++] = p0[1];
            fArr[fi++] = p0[2];
            fArr[fi++] = p2[0];
            fArr[fi++] = p2[1];
            fArr[fi++] = p2[2];
            fArr[fi++] = p3[0];
            fArr[fi++] = p3[1];
            fArr[fi++] = p3[2];
        }
        fPos.needsUpdate = true;
        faceGeometry.computeVertexNormals();

        const ePos = edgeGeometry.getAttribute("position") as THREE.BufferAttribute;
        const eArr = ePos.array as Float32Array;
        let ei = 0;
        for (const [u, v] of TESSERACT_EDGES) {
            const pu = proj[u];
            const pv = proj[v];
            eArr[ei++] = pu[0];
            eArr[ei++] = pu[1];
            eArr[ei++] = pu[2];
            eArr[ei++] = pv[0];
            eArr[ei++] = pv[1];
            eArr[ei++] = pv[2];
        }
        ePos.needsUpdate = true;
    });

    return (
        <group scale={responsiveScale}>
            <mesh geometry={faceGeometry} material={faceMaterial} />
            <lineSegments geometry={edgeGeometry} material={edgeMaterial} />
        </group>
    );
}

interface TesseractSceneProps {
    playIntro: boolean;
    onIntroComplete: () => void;
}

export default function TesseractScene({
    playIntro,
    onIntroComplete,
}: TesseractSceneProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const backdropRef = useRef<HTMLDivElement>(null);
    const wireframeRef = useRef<SVGSVGElement>(null);
    const wirePathRef = useRef<SVGPathElement>(null);
    const wireDotRef = useRef<SVGCircleElement>(null);
    const canvasWrapRef = useRef<HTMLDivElement>(null);

    const dragRef = useRef<SharedDragState>({
        isDragging: false,
        lastX: 0,
        lastY: 0,
        velX: 0,
        velY: 0,
        offsetX: 0,
        offsetY: 0,
        pointerX: 0,
        pointerY: 0,
    });

    const reducedMotion = useMemo(
        () =>
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        []
    );

    const wireframePath = useMemo(
        () => buildWireframeSvgPath(INITIAL_ANGLES, 1440, 900, 310),
        []
    );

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
            const totalLen = pathEl ? pathEl.getTotalLength() : 2800;

            gsap.set(backdropRef.current, { opacity: 1 });
            gsap.set(canvasWrapRef.current, { opacity: 0, scale: 0.94 });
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
                        duration: 0.95,
                        ease: "power2.inOut",
                    },
                    "<0.05"
                )
                .to(
                    wireframeRef.current,
                    {
                        scale: 1,
                        duration: 0.95,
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
                        duration: 0.85,
                        ease: "power3.out",
                    },
                    "<0.1"
                );
        },
        { scope: containerRef, dependencies: [playIntro, reducedMotion] }
    );

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current;
        drag.isDragging = true;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        drag.velX = 0;
        drag.velY = 0;
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current;
        const rect = e.currentTarget.getBoundingClientRect();
        drag.pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        drag.pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

        if (!drag.isDragging) return;
        const dx = (e.clientX - drag.lastX) * 0.0065;
        const dy = (e.clientY - drag.lastY) * 0.0065;
        drag.offsetX += dx;
        drag.offsetY += dy;
        drag.velX = dx;
        drag.velY = dy;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        dragRef.current.isDragging = false;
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
            {/* Subtle atmospheric central glow on pure black */}
            <div
                className="pointer-events-none absolute inset-0"
                style={{
                    background:
                        "radial-gradient(circle at 50% 50%, rgba(36, 22, 42, 0.24) 0%, rgba(0, 0, 0, 0) 60%)",
                }}
            />

            {/* Live R3F 4D Stained-Glass Tesseract Canvas */}
            <div ref={canvasWrapRef} className="absolute inset-0">
                <Canvas
                    flat
                    dpr={[1, 2]}
                    camera={{ position: [0, 0, 6.2], fov: 38 }}
                    gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
                    style={{ width: "100%", height: "100%", background: "transparent" }}
                >
                    <HypercubeMesh dragRef={dragRef} reducedMotion={reducedMotion} />
                </Canvas>
            </div>

            {/* Entry loading white backdrop */}
            <div
                ref={backdropRef}
                className="pointer-events-none absolute inset-0 bg-white"
            />

            {/* Entry loading black wireframe tesseract */}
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
                    strokeWidth="1.5"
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
