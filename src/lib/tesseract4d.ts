export type Vec4 = [number, number, number, number];
export type Vec3 = [number, number, number];

/** 16 vertices of a unit 4D hypercube (tesseract) in {-1, +1}^4 */
export const TESSERACT_VERTICES: Vec4[] = Array.from({ length: 16 }, (_, i) => [
    i & 1 ? 1 : -1,
    i & 2 ? 1 : -1,
    i & 4 ? 1 : -1,
    i & 8 ? 1 : -1,
]);

/** 32 edges connecting vertices that differ in exactly one 4D coordinate */
export const TESSERACT_EDGES: [number, number][] = (() => {
    const edges: [number, number][] = [];
    for (let i = 0; i < 16; i++) {
        for (let bit = 0; bit < 4; bit++) {
            const j = i ^ (1 << bit);
            if (i < j) edges.push([i, j]);
        }
    }
    return edges;
})();

/** 24 square faces (4 vertex indices in cyclic order) */
export const TESSERACT_FACES: [number, number, number, number][] = (() => {
    const faces: [number, number, number, number][] = [];
    const axes = [0, 1, 2, 3];

    for (let a = 0; a < 4; a++) {
        for (let b = a + 1; b < 4; b++) {
            const free = axes.filter((axis) => axis !== a && axis !== b);
            const c = free[0];
            const d = free[1];

            for (const sa of [0, 1]) {
                for (const sb of [0, 1]) {
                    const base = (sa << a) | (sb << b);
                    const v0 = base;
                    const v1 = base | (1 << c);
                    const v2 = base | (1 << c) | (1 << d);
                    const v3 = base | (1 << d);
                    faces.push([v0, v1, v2, v3]);
                }
            }
        }
    }
    return faces;
})();

export interface RotationAngles4D {
    xy: number;
    xz: number;
    xw: number;
    yz: number;
    yw: number;
    zw: number;
}

/** Rotate a 4D vertex across all 6 orthogonal rotation planes and stereographically project to 3D */
export function projectVertex4Dto3D(
    v: Vec4,
    angles: RotationAngles4D,
    distance4D = 3.15,
    scale = 1.85
): Vec3 {
    let [x, y, z, w] = v;

    // XW plane
    if (angles.xw !== 0) {
        const c = Math.cos(angles.xw);
        const s = Math.sin(angles.xw);
        const nx = x * c - w * s;
        const nw = x * s + w * c;
        x = nx;
        w = nw;
    }

    // YW plane
    if (angles.yw !== 0) {
        const c = Math.cos(angles.yw);
        const s = Math.sin(angles.yw);
        const ny = y * c - w * s;
        const nw = y * s + w * c;
        y = ny;
        w = nw;
    }

    // ZW plane
    if (angles.zw !== 0) {
        const c = Math.cos(angles.zw);
        const s = Math.sin(angles.zw);
        const nz = z * c - w * s;
        const nw = z * s + w * c;
        z = nz;
        w = nw;
    }

    // XY plane
    if (angles.xy !== 0) {
        const c = Math.cos(angles.xy);
        const s = Math.sin(angles.xy);
        const nx = x * c - y * s;
        const ny = x * s + y * c;
        x = nx;
        y = ny;
    }

    // XZ plane
    if (angles.xz !== 0) {
        const c = Math.cos(angles.xz);
        const s = Math.sin(angles.xz);
        const nx = x * c - z * s;
        const nz = x * s + z * c;
        x = nx;
        z = nz;
    }

    // YZ plane
    if (angles.yz !== 0) {
        const c = Math.cos(angles.yz);
        const s = Math.sin(angles.yz);
        const ny = y * c - z * s;
        const nz = y * s + z * c;
        y = ny;
        z = nz;
    }

    const factor = scale / (distance4D - w);
    return [x * factor, y * factor, z * factor];
}

/**
 * Assign each 4D vertex a stained-glass RGB color matching shanzhy.io's crimson → magenta → violet-indigo palette.
 */
export function getVertexGlassColor(v: Vec4): [number, number, number] {
    const [x, y, z, w] = v;
    // Normalize [-1, 1] -> [0, 1]
    const tx = (x + 1) * 0.5;
    const ty = (y + 1) * 0.5;
    const tz = (z + 1) * 0.5;
    const tw = (w + 1) * 0.5;

    // Crimson (#7d1828) on left/top -> Magenta-plum (#882468) bottom -> Indigo-violet (#3f3585) right/inner
    const r = 0.54 - tx * 0.24 + (1 - ty) * 0.14 + tw * 0.06;
    const g = 0.09 + tx * 0.08 + tz * 0.06 + tw * 0.05;
    const b = 0.16 + tx * 0.36 + (1 - ty) * 0.16 + tw * 0.1;

    return [
        Math.min(1, Math.max(0, r)),
        Math.min(1, Math.max(0, g)),
        Math.min(1, Math.max(0, b)),
    ];
}

/** Build an SVG wireframe path string for the initial 2D entry choreography */
export function buildWireframeSvgPath(
    angles: RotationAngles4D,
    width: number,
    height: number,
    scalePx: number
): string {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const cameraZ = 6.2;
    const fovFactor = scalePx * 2.15;

    const projected2D = TESSERACT_VERTICES.map((v) => {
        const [x, y, z] = projectVertex4Dto3D(v, angles, 3.15, 1.85);
        const perspective = fovFactor / (cameraZ - z);
        return [cx + x * perspective, cy - y * perspective] as [number, number];
    });

    return TESSERACT_EDGES.map(([a, b]) => {
        const [x1, y1] = projected2D[a];
        const [x2, y2] = projected2D[b];
        return `M${x1.toFixed(2)},${y1.toFixed(2)}L${x2.toFixed(2)},${y2.toFixed(2)}`;
    }).join("");
}
