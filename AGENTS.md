# AGENTS.md

## Stack

- Vite 6 + React 19 + TypeScript (strict)
- Styling: Tailwind CSS v4 (`@tailwindcss/vite`)
- Routing: `react-router-dom` v7
- 3D / WebGL: `three`, `@react-three/fiber` v9, `@react-three/drei` v10
- Animation: `gsap` + `@gsap/react` (`useGSAP`) + `lenis` (if scrolling pages are used)

## Rules

- Use GSAP (`useGSAP` from `@gsap/react`) for all UI, typography, and page/state transitions. Do NOT use `framer-motion` or `motion`.
- Keep the 3D scene performant: memoize geometries/materials, dispose resources cleanly, cap `dpr` (e.g., `[1, 2]`), and respect `prefers-reduced-motion`.
- Do not introduce Next.js APIs (`next/image`, `next/link`, App Router conventions).
- Keep the visual direction minimal: dark canvas, single focal 3D prism, clean typographic framing, and uncluttered layouts.
- Verify changes with `npm run build` (`tsc -b && vite build`) and `npm run lint`.
