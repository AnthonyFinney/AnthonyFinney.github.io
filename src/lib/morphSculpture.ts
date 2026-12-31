import * as THREE from "three";

/**
 * Build a seamless, indexed geodesic icosphere with uniform triangle density
 * and zero polar pinching or UV seams.
 * - subdivisions = 5 -> 10,242 vertices, 20,480 triangles
 * - subdivisions = 6 -> 40,962 vertices, 81,920 triangles
 * - subdivisions = 7 -> 163,842 vertices, 327,680 triangles
 */
export function createGeodesicSphereGeometry(subdivisions = 7): THREE.BufferGeometry {
    const phi = (1 + Math.sqrt(5)) / 2;

    const scalePow4 = Math.pow(4, subdivisions);
    const totalVertices = 10 * scalePow4 + 2;
    const posArray = new Float32Array(totalVertices * 3);

    const baseCoords = [
        -1, phi, 0, 1, phi, 0, -1, -phi, 0, 1, -phi, 0,
        0, -1, phi, 0, 1, phi, 0, -1, -phi, 0, 1, -phi,
        phi, 0, -1, phi, 0, 1, -phi, 0, -1, -phi, 0, 1,
    ];

    // Normalize initial 12 vertices onto the unit sphere
    let vertexCount = 12;
    for (let i = 0; i < baseCoords.length; i += 3) {
        const x = baseCoords[i];
        const y = baseCoords[i + 1];
        const z = baseCoords[i + 2];
        const invLen = 1 / Math.hypot(x, y, z);
        posArray[i] = x * invLen;
        posArray[i + 1] = y * invLen;
        posArray[i + 2] = z * invLen;
    }

    let indices = new Uint32Array([
        0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11,
        1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8,
        3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9,
        4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1,
    ]);

    const midpointCache = new Map<number, number>();
    const KEY_STRIDE = 1048576; // 2^20: safe up to 1M vertices without collisions

    const getMidpoint = (i1: number, i2: number): number => {
        const low = i1 < i2 ? i1 : i2;
        const high = i1 < i2 ? i2 : i1;
        const key = low * KEY_STRIDE + high;
        const cached = midpointCache.get(key);
        if (cached !== undefined) return cached;

        const low3 = low * 3;
        const high3 = high * 3;
        const mx = (posArray[low3] + posArray[high3]) * 0.5;
        const my = (posArray[low3 + 1] + posArray[high3 + 1]) * 0.5;
        const mz = (posArray[low3 + 2] + posArray[high3 + 2]) * 0.5;
        const invLen = 1 / Math.hypot(mx, my, mz);

        const nextIndex = vertexCount++;
        const next3 = nextIndex * 3;
        posArray[next3] = mx * invLen;
        posArray[next3 + 1] = my * invLen;
        posArray[next3 + 2] = mz * invLen;
        midpointCache.set(key, nextIndex);
        return nextIndex;
    };

    for (let s = 0; s < subdivisions; s++) {
        midpointCache.clear();
        const nextIndices = new Uint32Array(indices.length * 4);
        let cursor = 0;
        for (let i = 0; i < indices.length; i += 3) {
            const a = indices[i];
            const b = indices[i + 1];
            const c = indices[i + 2];

            const ab = getMidpoint(a, b);
            const bc = getMidpoint(b, c);
            const ca = getMidpoint(c, a);

            nextIndices[cursor++] = a;
            nextIndices[cursor++] = ab;
            nextIndices[cursor++] = ca;

            nextIndices[cursor++] = b;
            nextIndices[cursor++] = bc;
            nextIndices[cursor++] = ab;

            nextIndices[cursor++] = c;
            nextIndices[cursor++] = ca;
            nextIndices[cursor++] = bc;

            nextIndices[cursor++] = ab;
            nextIndices[cursor++] = bc;
            nextIndices[cursor++] = ca;
        }
        indices = nextIndices;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(posArray, 3));
    geometry.setAttribute("normal", new THREE.BufferAttribute(posArray.slice(), 3));
    geometry.setIndex(
        vertexCount > 65535
            ? new THREE.Uint32BufferAttribute(indices, 1)
            : new THREE.Uint16BufferAttribute(indices, 1)
    );
    geometry.computeBoundingSphere();
    return geometry;
}

/**
 * Build delicate spherical meridian & latitude harmonic rings as LineSegments
 * that wrap around and morph in phase-lagged harmony with the core sculpture.
 */
export function createHarmonicVeilGeometry(): THREE.BufferGeometry {
    const positions: number[] = [];
    const phases: number[] = [];

    const meridianCount = 14;
    const meridianSteps = 192;
    for (let m = 0; m < meridianCount; m++) {
        const az = (m / meridianCount) * Math.PI;
        const cosAz = Math.cos(az);
        const sinAz = Math.sin(az);
        const phase = m / meridianCount;

        for (let s = 0; s < meridianSteps; s++) {
            const t0 = (s / meridianSteps) * Math.PI * 2;
            const t1 = ((s + 1) / meridianSteps) * Math.PI * 2;

            const x0 = Math.sin(t0) * cosAz;
            const y0 = Math.cos(t0);
            const z0 = Math.sin(t0) * sinAz;

            const x1 = Math.sin(t1) * cosAz;
            const y1 = Math.cos(t1);
            const z1 = Math.sin(t1) * sinAz;

            positions.push(x0, y0, z0, x1, y1, z1);
            phases.push(phase, phase);
        }
    }

    const latCount = 9;
    const latSteps = 192;
    for (let l = 1; l <= latCount; l++) {
        const polar = (l / (latCount + 1)) * Math.PI;
        const r = Math.sin(polar);
        const y = Math.cos(polar);
        const phase = 0.5 + (l / (latCount + 1)) * 0.5;

        for (let s = 0; s < latSteps; s++) {
            const a0 = (s / latSteps) * Math.PI * 2;
            const a1 = ((s + 1) / latSteps) * Math.PI * 2;

            positions.push(
                r * Math.cos(a0),
                y,
                r * Math.sin(a0),
                r * Math.cos(a1),
                y,
                r * Math.sin(a1)
            );
            phases.push(phase, phase);
        }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(positions, 3)
    );
    geometry.setAttribute(
        "aPhase",
        new THREE.Float32BufferAttribute(phases, 1)
    );
    geometry.computeBoundingSphere();
    return geometry;
}

/**
 * Create a soft orbital stardust field surrounding the sculpture.
 */
export function createChromaticDustGeometry(count = 360): THREE.BufferGeometry {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);

    // Deterministic golden-angle / Halton-like distribution so SSR/renders stay consistent
    let s = 4219;
    const rand = () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
        const u = rand() * 2 - 1;
        const theta = rand() * Math.PI * 2;
        const radial = 1.65 + Math.pow(rand(), 0.72) * 2.35;
        const sqrtOneMinusU2 = Math.sqrt(Math.max(0, 1 - u * u));

        positions[i * 3] = radial * sqrtOneMinusU2 * Math.cos(theta);
        positions[i * 3 + 1] = radial * u * 0.85;
        positions[i * 3 + 2] = radial * sqrtOneMinusU2 * Math.sin(theta);

        seeds[i * 3] = rand(); // size / twinkle offset
        seeds[i * 3 + 1] = rand(); // color phase offset
        seeds[i * 3 + 2] = 0.4 + rand() * 0.9; // orbital speed
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 3));
    return geometry;
}

/**
 * Build a refined harmonic wireframe SVG path for the white-to-black entry choreography
 * that echoes the initial folded harmonic blossom sculpture.
 */
export function buildMorphIntroSvgPath(
    width: number,
    height: number,
    scalePx: number
): string {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const paths: string[] = [];

    const rings = 7;
    const segments = 96;
    for (let r = 0; r < rings; r++) {
        const tilt = (r / rings) * Math.PI;
        const cosT = Math.cos(tilt);
        const sinT = Math.sin(tilt);
        const tiltY = 0.42 + (r % 3) * 0.14;
        const cosY = Math.cos(tiltY);
        const sinY = Math.sin(tiltY);

        let cmd = "";
        for (let i = 0; i <= segments; i++) {
            const a = (i / segments) * Math.PI * 2;
            const harmonic =
                1.0 +
                0.24 * Math.cos(5.0 * a + tilt * 1.4) +
                0.1 * Math.sin(3.0 * a - tilt * 2.0);

            const lx = Math.cos(a) * harmonic;
            const ly = Math.sin(a) * harmonic;
            const lz = 0.22 * Math.sin(4.0 * a + tilt);

            // Rotate around X then Y for 3D sculptural perspective
            const y1 = ly * cosT - lz * sinT;
            const z1 = ly * sinT + lz * cosT;
            const x2 = lx * cosY + z1 * sinY;
            const z2 = -lx * sinY + z1 * cosY;

            const perspective = 1 / (3.1 - z2 * 0.55);
            const px = cx + x2 * scalePx * 2.15 * perspective;
            const py = cy - y1 * scalePx * 2.15 * perspective;

            cmd += `${i === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`;
        }
        paths.push(cmd);
    }

    return paths.join("");
}

export const SCULPT_TRAIL_COUNT = 6;

/**
 * Shared GLSL math: Ashima 3D Simplex noise + 4 complex parametric sculpture forms
 * + smooth non-repeating morph blending + 3D surface sculpting & liquid wake.
 */
const GLSL_SHARED_MATH = /* glsl */ `
const float PI = 3.14159265359;
const float TAU = 6.28318530718;
const int TRAIL_COUNT = ${SCULPT_TRAIL_COUNT};

// Ashima 3D Simplex Noise
vec4 permute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);

    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);

    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;

    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(
                i.z + vec4(0.0, i1.z, i2.z, 1.0))
              + i.y + vec4(0.0, i1.y, i2.y, 1.0))
              + i.x + vec4(0.0, i1.x, i2.x, 1.0));

    float n_ = 1.0 / 7.0;
    vec3 ns = n_ * D.wyz - D.xzx;

    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);

    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);

    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);

    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));

    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);

    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;

    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

mat2 rot2(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, -s, s, c);
}

// Smooth Gielis superformula radius
float superformula(float angle, float m, float n1, float n2, float n3) {
    float k = m * angle * 0.25;
    float t1 = pow(abs(cos(k)) + 0.0001, n2);
    float t2 = pow(abs(sin(k)) + 0.0001, n3);
    return pow(t1 + t2 + 0.0001, -1.0 / n1);
}

// Gyroid minimal surface field
float gyroid(vec3 p) {
    return dot(sin(p), cos(p.yzx));
}

// Continuous quintic smoothstep for silk-like shape morphing
float smootherstep(float edge0, float edge1, float x) {
    float t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

// Form 0: Sculpted Spherical-Harmonic Calabi-Yau Blossom
vec3 shapeHarmonicBlossom(vec3 d, float t) {
    float theta = atan(d.z, d.x);
    float phi = acos(clamp(d.y, -1.0, 1.0));
    float sinPhi = sin(phi);

    float h1 = cos(5.0 * theta + t * 0.55) * pow(sinPhi, 2.2);
    float h2 = sin(3.0 * theta - 4.0 * phi - t * 0.42) * sinPhi;
    float h3 = cos(7.0 * phi + sin(3.0 * theta) * sinPhi * 1.4 + t * 0.35);
    float r = 1.0 + 0.30 * h1 + 0.20 * h2 + 0.11 * h3;

    vec3 p = d * r;
    // Graceful helical torsion around vertical axis
    float twist = p.y * (0.72 + 0.25 * sin(t * 0.38)) + t * 0.18;
    p.xz = rot2(twist) * p.xz;
    return p;
}

// Form 1: Twisted Gyroid Minimal-Surface Ribbon Knot
vec3 shapeGyroidRibbon(vec3 d, float t) {
    vec3 q = d * 3.15 + vec3(t * 0.22, -t * 0.17, t * 0.14);
    float g1 = gyroid(q);
    float g2 = gyroid(q * 1.85 - vec3(0.0, t * 0.26, 0.0));

    float ridge = abs(g1) * 0.34 - g2 * 0.13;
    float r = 0.88 + 0.36 * sin(g1 * 1.75) + ridge;

    vec3 p = d * r;
    // Double-axis sculptural swirl
    p.xz = rot2(p.y * 1.05 + sin(t * 0.32) * 0.45) * p.xz;
    p.xy = rot2(p.z * 0.48) * p.xy;
    return p;
}

// Form 2: True Dual-Axis 3D Gielis Supershape Star Polytope (100% smooth at poles)
vec3 shapeSupershapeStar(vec3 d, float t) {
    float theta = atan(d.z, d.x);
    float phi = asin(clamp(d.y, -1.0, 1.0));
    float cosPhi = cos(phi);
    float sinPhi = sin(phi);

    float sharpness = 0.5 + 0.5 * sin(t * 0.45);
    float r1 = clamp(superformula(theta + t * 0.24, 6.0, 1.45 + sharpness * 0.45, 2.35, 2.35), 0.55, 1.38);
    float r2 = clamp(superformula(phi, 4.0, 1.55 + (1.0 - sharpness) * 0.4, 2.1, 2.1), 0.55, 1.38);

    float flute = 0.085 * sin(6.0 * theta + 4.0 * phi - t * 0.6) * cosPhi;
    vec3 p = vec3(
        r1 * cos(theta) * r2 * cosPhi,
        r2 * sinPhi,
        r1 * sin(theta) * r2 * cosPhi
    ) * 1.06 + d * flute;

    p.xz = rot2(p.y * 0.55 - t * 0.14) * p.xz;
    return p;
}

// Form 3: Astral Ferrofluid / Domain-Warped Nautilus Vortex
vec3 shapeFerrofluidNautilus(vec3 d, float t) {
    vec3 w1 = vec3(
        snoise(d * 1.65 + vec3(0.0, t * 0.22, 0.0)),
        snoise(d * 1.65 + vec3(4.3, -t * 0.18, 1.7)),
        snoise(d * 1.65 + vec3(-2.1, 1.4, t * 0.20))
    );

    float n1 = snoise(d * 2.15 + w1 * 0.68 + vec3(t * 0.15));
    float n2 = snoise(d * 4.30 - w1 * 0.45 - vec3(0.0, t * 0.28, 0.0));

    float theta = atan(d.z, d.x);
    float eqWeight = pow(max(0.0, 1.0 - d.y * d.y), 0.75);
    float spiral = sin(4.0 * theta + d.y * 7.5 - t * 0.7) * 0.12 * eqWeight;
    // Spiky-smooth magnetic lobes
    float ferroLobe = pow(abs(n1), 1.35) * sign(n1) * 0.46;
    float r = 1.02 + ferroLobe + n2 * 0.14 + spiral;

    vec3 p = d * r + w1 * 0.14;
    return p;
}

// Master morph evaluator: smoothly transitions through all 4 distinct sculptural archetypes
// plus 3D raycast magnetic surface pull, fading liquid wake trail, and click indent/shockwave
vec3 evalMorphSculpture(
    vec3 dir,
    float time,
    float morphCycle,
    vec2 pointer,
    float pulse,
    vec3 touchPoint,
    float touchStrength,
    vec3 clickOrigin,
    float clickAge,
    vec4 trail[TRAIL_COUNT],
    out float outHeight,
    out float outTouchEnergy
) {
    // 4 phases over cycle [0, 4)
    float phase = mod(morphCycle, 4.0);
    float idx = floor(phase);
    float frac = fract(phase);
    // Hold briefly inside each form, then smoothly dissolve into the next
    float blend = smootherstep(0.18, 0.88, frac);

    vec3 pA;
    vec3 pB;

    if (idx < 0.5) {
        pA = shapeHarmonicBlossom(dir, time);
        pB = shapeGyroidRibbon(dir, time);
    } else if (idx < 1.5) {
        pA = shapeGyroidRibbon(dir, time);
        pB = shapeSupershapeStar(dir, time);
    } else if (idx < 2.5) {
        pA = shapeSupershapeStar(dir, time);
        pB = shapeFerrofluidNautilus(dir, time);
    } else {
        pA = shapeFerrofluidNautilus(dir, time);
        pB = shapeHarmonicBlossom(dir, time);
    }

    vec3 p = mix(pA, pB, blend);

    // Subtle organic liquid-breathing micro-ripple layered across all forms
    float micro = snoise(dir * 2.7 + vec3(time * 0.24, -time * 0.19, time * 0.16)) * 0.065;
    p += dir * micro;

    // Subtle ambient pointer wave when cursor moves near the sculpture
    vec3 pointerDir = normalize(vec3(pointer.x * 0.9, -pointer.y * 0.9, 1.0));
    float pAlign = dot(dir, pointerDir);
    float pointerWave = sin(pAlign * 6.0 - time * 2.2) * 0.024 * length(pointer);
    p += dir * pointerWave;

    float touchEnergy = 0.0;

    // 1. Live 3D magnetic surface pull + capillary liquid tension ring under the cursor
    if (touchStrength > 0.002) {
        float tAlign = dot(dir, touchPoint);
        float td = max(0.0, 1.0 - tAlign);
        float peak = exp(-td * 22.0);
        float ring = exp(-td * 9.5) * cos(sqrt(td) * 24.0 - time * 5.2);

        // Radial ferrofluid crest + subtle tangential lean toward the cursor
        vec3 tangentPull = touchPoint - dir * tAlign;
        p += dir * (touchStrength * (0.26 * peak + 0.032 * ring));
        p += tangentPull * (touchStrength * 0.095 * peak);

        touchEnergy += touchStrength * (peak * 0.95 + max(0.0, ring) * 0.25);
    }

    // 2. Fading mercury-like wake trail deposited as the cursor sweeps across the surface
    float wakeDisp = 0.0;
    for (int i = 0; i < TRAIL_COUNT; i++) {
        float tw = trail[i].w;
        if (tw > 0.004) {
            float wd = max(0.0, 1.0 - dot(dir, trail[i].xyz));
            float blob = exp(-wd * 26.0);
            float ripple = exp(-wd * 13.0) * sin(sqrt(wd) * 26.0 - time * 6.0) * 0.28;
            wakeDisp += tw * (blob * 0.13 + ripple * 0.08);
            touchEnergy += tw * blob * 0.55;
        }
    }
    p += dir * wakeDisp;

    // 3. Tactile click indent + expanding 3D spherical shockwave from exact hit point
    if (pulse > 0.002) {
        float cd = max(0.0, 1.0 - dot(dir, clickOrigin));
        float arc = sqrt(cd * 2.0);

        // Quick physical indent at the click point that rebounds into an outward wave
        float indent = -0.24 * exp(-cd * 26.0) * exp(-clickAge * 6.5) * pulse;

        float waveFront = clickAge * 2.65;
        float waveBand = exp(-pow((arc - waveFront) * 4.4, 2.0));
        float shockwave = sin((arc - waveFront) * 18.0) * waveBand * pulse * 0.115;

        p += dir * (indent + shockwave);
        touchEnergy += (abs(shockwave) * 5.0 + exp(-cd * 22.0) * exp(-clickAge * 5.0) * pulse * 0.75);
    }

    outHeight = length(p);
    outTouchEnergy = clamp(touchEnergy, 0.0, 1.4);
    return p;
}
`;

const GLSL_SPECTRAL_PALETTES = /* glsl */ `
// Cosine spectral palette helper (returns sRGB-like vivid hues, converted gently to linear)
vec3 cosinePalette(float t, vec3 a, vec3 b, vec3 c, vec3 d) {
    vec3 col = clamp(a + b * cos(6.2831853 * (c * t + d)), 0.0, 1.0);
    // Approximate sRGB -> linear so colors stay deep, rich, and jewel-like under ACES tone mapping
    return pow(col, vec3(2.15));
}

// 4 curated luxury iridescent palettes continuously blending over uColorTime
vec3 sampleShiftingSpectrum(float t, float colorTime) {
    // Palette 0: Dichroic Nebula (obsidian violet -> electric magenta -> bioluminescent cyan)
    vec3 pal0 = cosinePalette(
        t,
        vec3(0.46, 0.26, 0.56),
        vec3(0.46, 0.34, 0.44),
        vec3(1.00, 0.95, 1.00),
        vec3(0.08, 0.36, 0.62)
    );

    // Palette 1: Molten Rose & Prism Gold (crimson plum -> hot rose -> amber gold -> ultraviolet)
    vec3 pal1 = cosinePalette(
        t,
        vec3(0.55, 0.26, 0.38),
        vec3(0.44, 0.36, 0.40),
        vec3(1.00, 0.85, 0.90),
        vec3(0.00, 0.18, 0.48)
    );

    // Palette 2: Bioluminescent Aurora (abyssal sapphire -> aurora emerald -> cyan -> orchid)
    vec3 pal2 = cosinePalette(
        t,
        vec3(0.22, 0.48, 0.58),
        vec3(0.36, 0.42, 0.42),
        vec3(0.95, 1.00, 0.92),
        vec3(0.46, 0.16, 0.72)
    );

    // Palette 3: Liquid Opal & Electric Coral (cosmic indigo -> periwinkle -> opal mint -> coral)
    vec3 pal3 = cosinePalette(
        t,
        vec3(0.48, 0.38, 0.56),
        vec3(0.46, 0.40, 0.42),
        vec3(1.05, 0.90, 1.00),
        vec3(0.76, 0.42, 0.18)
    );

    float cycle = mod(colorTime, 4.0);
    float idx = floor(cycle);
    float f = fract(cycle);
    // Smooth cubic blend between palettes
    float w = f * f * (3.0 - 2.0 * f);

    if (idx < 0.5) return mix(pal0, pal1, w);
    if (idx < 1.5) return mix(pal1, pal2, w);
    if (idx < 2.5) return mix(pal2, pal3, w);
    return mix(pal3, pal0, w);
}
`;

export const CORE_VERTEX_SHADER = /* glsl */ `
uniform float uTime;
uniform float uMorphTime;
uniform vec2 uPointer;
uniform float uPulse;
uniform vec3 uTouchPoint;
uniform float uTouchStrength;
uniform vec3 uClickOrigin;
uniform float uClickAge;
uniform vec4 uTrail[${SCULPT_TRAIL_COUNT}];

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vLocalDir;
varying float vHeight;
varying float vCurvature;
varying float vTouchEnergy;

${GLSL_SHARED_MATH}

void main() {
    vec3 dir = normalize(position);
    float h0 = 1.0;
    float touchE = 0.0;
    vec3 displaced = evalMorphSculpture(
        dir, uTime, uMorphTime, uPointer, uPulse,
        uTouchPoint, uTouchStrength, uClickOrigin, uClickAge, uTrail,
        h0, touchE
    );

    // Orthonormal tangent basis on the unit sphere for exact finite-difference normals
    vec3 upRef = abs(dir.y) < 0.985 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tangent = normalize(cross(upRef, dir));
    vec3 bitangent = normalize(cross(dir, tangent));

    float eps = 0.0065;
    float hT = 1.0;
    float hB = 1.0;
    float unusedE = 0.0;
    vec3 pT = evalMorphSculpture(
        normalize(dir + tangent * eps), uTime, uMorphTime, uPointer, uPulse,
        uTouchPoint, uTouchStrength, uClickOrigin, uClickAge, uTrail,
        hT, unusedE
    );
    vec3 pB = evalMorphSculpture(
        normalize(dir + bitangent * eps), uTime, uMorphTime, uPointer, uPulse,
        uTouchPoint, uTouchStrength, uClickOrigin, uClickAge, uTrail,
        hB, unusedE
    );

    vec3 dT = pT - displaced;
    vec3 dB = pB - displaced;
    vec3 crossN = cross(dT, dB);
    vec3 computedNormal = length(crossN) > 1e-6 ? normalize(crossN) : dir;

    // Estimate local surface curvature / fold energy for richer color blending & ridge highlights
    float curvature = clamp(((h0 - 0.5 * (hT + hB)) / (eps * eps)) * 0.032, -1.0, 1.0);

    vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * computedNormal);
    vLocalDir = dir;
    vHeight = h0;
    vCurvature = curvature;
    vTouchEnergy = touchE;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

export const CORE_FRAGMENT_SHADER = /* glsl */ `
uniform float uTime;
uniform float uColorTime;
uniform float uPulse;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vLocalDir;
varying float vHeight;
varying float vCurvature;
varying float vTouchEnergy;

${GLSL_SPECTRAL_PALETTES}

// Smooth 3D flow pattern in fragment space for silk-like liquid chromatic veins
float flowWave(vec3 p, float t) {
    float a = sin(p.x * 3.1 + t * 0.45) * cos(p.y * 2.7 - t * 0.35);
    float b = sin(p.z * 3.4 - t * 0.38 + a * 1.4);
    float c = cos((p.x - p.z) * 2.4 + p.y * 2.1 + t * 0.28);
    return (a + b + c) * 0.3333;
}

void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.75);
    float softFresnel = pow(1.0 - ndotv, 1.45);

    // Multi-layered color phase so colors blend organically across ridges, folds, viewing angle & time
    float liquidFlow = flowWave(vLocalDir * 1.55 + N * 0.35, uTime);
    float colorPhase =
        (vHeight - 0.72) * 0.68 +
        liquidFlow * 0.26 +
        vLocalDir.y * 0.18 +
        uTime * 0.048;

    // Primary blended surface pigment + thin-film interference shift at grazing angles & touch hotspots
    vec3 baseCol = sampleShiftingSpectrum(colorPhase, uColorTime);
    vec3 thinFilmCol = sampleShiftingSpectrum(
        colorPhase + 0.32 + (1.0 - ndotv) * 0.58 + vCurvature * 0.14 + vTouchEnergy * 0.34,
        uColorTime + 0.65
    );
    vec3 coreGlowCol = sampleShiftingSpectrum(
        colorPhase + 0.56 - uTime * 0.025,
        uColorTime + 1.45
    );

    // Blend surface body with viewing-angle dichroic iridescence
    vec3 albedo = mix(baseCol, thinFilmCol, 0.28 + softFresnel * 0.68);

    // Sculptural ambient occlusion: deepen recessed troughs into velvety jewel shadows
    float cavity = smoothstep(0.62, 1.32, vHeight);
    float ridgeMask = smoothstep(-0.15, 0.55, vCurvature);

    // Three orbiting studio lights with complementary shifting tints
    float lt = uTime * 0.32;
    vec3 L1 = normalize(vec3(cos(lt) * 3.0, 2.3, sin(lt) * 3.0 + 2.2));
    vec3 L2 = normalize(vec3(-sin(lt * 0.75) * 3.2, -1.6, cos(lt * 0.75) * 2.5 + 1.2));
    vec3 L3 = normalize(vec3(0.4, 2.8, -2.6));

    vec3 lightCol1 = mix(vec3(1.0, 0.96, 1.0), sampleShiftingSpectrum(0.15, uColorTime + 0.2), 0.35);
    vec3 lightCol2 = mix(vec3(0.85, 0.94, 1.0), sampleShiftingSpectrum(0.62, uColorTime + 1.1), 0.55);
    vec3 lightCol3 = sampleShiftingSpectrum(0.85, uColorTime + 2.0);

    // Wrapped diffuse for lush translucent subsurface-like falloff
    float diff1 = max(dot(N, L1) * 0.65 + 0.35, 0.0);
    float diff2 = max(dot(N, L2) * 0.60 + 0.40, 0.0);
    float diff3 = max(dot(N, L3) * 0.50 + 0.50, 0.0);

    // Glossy liquid-glass specular + sharp clearcoat reflection
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    vec3 H3 = normalize(L3 + V);

    float spec1 = pow(max(dot(N, H1), 0.0), 42.0);
    float coat1 = pow(max(dot(N, H1), 0.0), 140.0);
    float spec2 = pow(max(dot(N, H2), 0.0), 28.0);
    float spec3 = pow(max(dot(N, H3), 0.0), 54.0);

    // Iridescent specular reflection of virtual dark-studio environment
    vec3 R = reflect(-V, N);
    float envBand = smoothstep(-0.15, 0.85, sin(R.y * 5.0 + R.x * 3.0 + uTime * 0.4));
    vec3 envIridescence = sampleShiftingSpectrum(
        R.y * 0.45 + R.x * 0.25 + uTime * 0.06,
        uColorTime + 0.9
    ) * (0.22 + envBand * 0.38);

    // Compose lighting: deep obsidian contrast in core valleys + luminous chromatic ridges
    vec3 lit = albedo * (0.14 + 0.62 * cavity) * (
        diff1 * lightCol1 * 1.18 +
        diff2 * lightCol2 * 0.72 +
        diff3 * lightCol3 * 0.42
    );

    // Subsurface inner bioluminescence glowing softly from the deeper folds
    float innerGlowMask = (1.0 - cavity) * (0.45 + 0.55 * abs(liquidFlow));
    lit += coreGlowCol * innerGlowMask * 0.44;

    // Glossy chromatic speculars & pearlescent clearcoat highlights
    vec3 specTint = mix(vec3(1.0), thinFilmCol * 1.65, 0.45);
    lit += spec1 * specTint * lightCol1 * 0.95;
    lit += coat1 * vec3(1.18, 1.16, 1.24) * 1.05;
    lit += spec2 * lightCol2 * 0.58;
    lit += spec3 * lightCol3 * 0.52;

    // Virtual studio reflection + ridge micro-sheen
    lit += envIridescence * (0.25 + 0.75 * softFresnel);
    lit += thinFilmCol * ridgeMask * (0.14 + 0.24 * softFresnel);

    // Mesmerizing dichroic Fresnel rim aura + localized tactile touch energy luminescence
    lit += thinFilmCol * fresnel * (1.55 + uPulse * 0.65);
    lit += mix(thinFilmCol, vec3(1.0, 0.96, 1.05), 0.25) * vTouchEnergy * (0.32 + 0.62 * softFresnel);

    gl_FragColor = vec4(lit, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
`;

export const VEIL_VERTEX_SHADER = /* glsl */ `
attribute float aPhase;

uniform float uTime;
uniform float uMorphTime;
uniform vec2 uPointer;
uniform float uPulse;
uniform vec3 uTouchPoint;
uniform float uTouchStrength;
uniform vec3 uClickOrigin;
uniform float uClickAge;
uniform vec4 uTrail[${SCULPT_TRAIL_COUNT}];

varying float vPhase;
varying float vFresnel;
varying float vHeight;
varying float vTouchEnergy;

${GLSL_SHARED_MATH}

void main() {
    vec3 dir = normalize(position);
    float h = 1.0;
    float touchE = 0.0;
    // Slight phase lag behind core sculpture creates ethereal trailing energy contours
    vec3 displaced = evalMorphSculpture(
        dir,
        uTime - 0.32,
        uMorphTime - 0.055,
        uPointer,
        uPulse,
        uTouchPoint,
        uTouchStrength * 0.85,
        uClickOrigin,
        uClickAge,
        uTrail,
        h,
        touchE
    );

    // Float gently outside the sculpted core
    vec3 expanded = displaced * 1.065 + dir * 0.055;

    vec4 worldPosition = modelMatrix * vec4(expanded, 1.0);
    vec3 worldNormal = normalize(mat3(modelMatrix) * dir);
    vec3 viewDir = normalize(cameraPosition - worldPosition.xyz);

    vPhase = aPhase;
    vFresnel = pow(1.0 - abs(dot(worldNormal, viewDir)), 1.55);
    vHeight = h;
    vTouchEnergy = touchE;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

export const VEIL_FRAGMENT_SHADER = /* glsl */ `
uniform float uTime;
uniform float uColorTime;
uniform float uPulse;

varying float vPhase;
varying float vFresnel;
varying float vHeight;
varying float vTouchEnergy;

${GLSL_SPECTRAL_PALETTES}

void main() {
    float wave = 0.5 + 0.5 * sin(vPhase * 12.56637 + vHeight * 4.5 - uTime * 1.15);
    vec3 col = sampleShiftingSpectrum(
        vPhase * 0.75 + vHeight * 0.35 + uTime * 0.07 + vTouchEnergy * 0.25,
        uColorTime + 0.55
    );

    // Shimmering translucent fiber-optic filaments strongest along silhouette curves & touch points
    float alpha = (0.06 + vFresnel * 0.24) * (0.45 + 0.55 * wave) + uPulse * 0.08 + vTouchEnergy * 0.16;
    gl_FragColor = vec4(col * 1.45, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
`;

export const DUST_VERTEX_SHADER = /* glsl */ `
attribute vec3 aSeed;

uniform float uTime;
uniform float uPixelRatio;

varying vec3 vSeed;
varying float vDepthFade;

void main() {
    float speed = aSeed.z * 0.14;
    float angle = uTime * speed + aSeed.x * 6.2831853;
    float c = cos(angle);
    float s = sin(angle);

    vec3 p = position;
    // Slow 3D orbital drift with gentle vertical float
    vec3 orbited = vec3(
        p.x * c - p.z * s,
        p.y + sin(uTime * 0.45 + aSeed.y * 12.0) * 0.16,
        p.x * s + p.z * c
    );

    vec4 mvPosition = modelViewMatrix * vec4(orbited, 1.0);
    float twinkle = 0.65 + 0.35 * sin(uTime * (1.2 + aSeed.x * 1.6) + aSeed.y * 18.0);
    float baseSize = mix(1.4, 3.6, aSeed.x * aSeed.x);

    gl_PointSize = baseSize * twinkle * uPixelRatio * (5.2 / max(-mvPosition.z, 1.0));
    vSeed = aSeed;
    vDepthFade = smoothstep(-9.0, -2.5, mvPosition.z);

    gl_Position = projectionMatrix * mvPosition;
}
`;

export const DUST_FRAGMENT_SHADER = /* glsl */ `
uniform float uTime;
uniform float uColorTime;

varying vec3 vSeed;
varying float vDepthFade;

${GLSL_SPECTRAL_PALETTES}

void main() {
    vec2 centered = gl_PointCoord - 0.5;
    float dist = length(centered);
    if (dist > 0.5) discard;

    float softDot = pow(1.0 - dist * 2.0, 2.2);
    vec3 col = sampleShiftingSpectrum(vSeed.y + uTime * 0.04, uColorTime + 0.3);
    float twinkle = 0.45 + 0.55 * sin(uTime * 1.4 + vSeed.x * 20.0);
    float alpha = softDot * twinkle * vDepthFade * 0.48;

    gl_FragColor = vec4(col * 1.5, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
`;

export const AURA_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const AURA_FRAGMENT_SHADER = /* glsl */ `
uniform float uTime;
uniform float uColorTime;
uniform float uPulse;

varying vec2 vUv;

${GLSL_SPECTRAL_PALETTES}

void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float glow = exp(-r * r * 3.8);

    float angle = atan(p.y, p.x) / 6.2831853 + 0.5;
    vec3 colA = sampleShiftingSpectrum(angle * 0.35 + uTime * 0.04, uColorTime);
    vec3 colB = sampleShiftingSpectrum(angle * 0.35 + 0.48 + uTime * 0.04, uColorTime + 0.8);
    vec3 col = mix(colA, colB, smoothstep(0.0, 0.85, r));

    float breathe = 0.14 + 0.04 * sin(uTime * 0.65) + uPulse * 0.05;
    float alpha = glow * breathe;

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
`;
