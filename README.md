# Sapphire Residences

Arabic RTL single-page property experience for Sapphire Residences in Abha — scroll-driven story, building-plan journey, OpenFreeMap map, and lead form.

**Live:** https://app.jawadk.me/sapphire/

## Run locally

Uses Bun.

```bash
bun install
bun run dev
```

Also available: `bun run check`, `bun run build`, `bun run preview`.

## Stack

Vite + vanilla JS, GSAP, Lenis, MapLibre (OpenFreeMap Liberty style), scoped CSS modules. `index.html` holds the content, `src/js/` the interactions, `src/styles/` the styling, and `assets/` the supplied artwork.

## Lead form

Runs in demo mode by default. Set `VITE_LEAD_ENDPOINT=https://example.com/api/leads` to post leads as JSON `{ name, phone }`. Saudi mobile validation accepts Western, Arabic-Indic, and Persian digits.
