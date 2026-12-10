# Sacred Vine: project handoff

This file carries over context from a claude.ai chat so work can continue in Claude Code.

## Project
A website for a Peru ayahuasca plant dieta healing retreat ("Sacred Vine").
Goal: a high-end, calm, premium site with excellent UI/UX that builds trust with prospective guests.

## Setup status (as of 2026-12-09)
- GitHub repo: DattatreyaPrabhu/Sacred-Vine (public).
- Netlify: the owner has connected this repo to a Netlify site. Every push to the main branch should auto-deploy.
- Claude GitHub App was installed on the owner's account so Claude can push.
- A throwaway dummy index.html was shown in chat only. It was never committed. Ignore it.

## Tech (confirmed by the owner)
- Astro + Tailwind CSS (fast, SEO-friendly, deploys on Netlify with no extra config)
- GSAP + smooth scrolling for slow, contemplative motion
- Netlify Forms for enquiry/application forms (no backend needed)
- If using Astro on Netlify: build command `npm run build`, publish directory `dist`

## Design direction: "Golden Amazon Luxury" (owner brief, current)
- Richness of the rainforest with golden sunlight, warmth, natural beauty, elegant spiritual atmosphere
- Palette: sunlit gold, warm ivory, amber, forest green, earth brown, golden light (tokens in src/styles/global.css)
- Elements: golden sun rays (SunRays.astro), warm golden lighting, golden detailing, golden landscapes
- Motion: subtle animated sunlight rays, gentle golden particles (GoldDust.astro), soft-light transitions between sections and pages
- Photo theme (owner-supplied references): golden-hour rainforest clearings, thatched tambos, wooden cabins, warm haze. All future photos/video should match.
- Moving backdrop behind the whole site (Backdrop.astro: crossfading photos + Ken Burns + drifting mist) and drifting mist in every hero (Mist.astro)
- Real photos/film passed to Scene get an automatic golden-hour grade (.media-grade/.media-glow in global.css)
- Light ruby (bg-ruby-light, #eec3c6) for highlight sections: programmes, the "When you are ready" CTA band, and light sections on inner pages (owner request)
- Type: Bodoni Moda (editorial serif headings, gold italic accents) + Jost (clean sans body)
- Mobile-first, accessible, fast (target Lighthouse 90+)

## Pages (built)
Home (immersive 3D opening), Healing Journey (the former home page), Our Story, The Retreat, Our Ceremonies, The Amazon, The Journey, Safety & Screening,
Gallery, Films, FAQ, Contact, Apply. English at /slug, Spanish at /es/slug.
Also: floating WhatsApp button, Pagefind search, Netlify Forms (application, enquiry).
Style brief: world-class luxury eco retreat + award-winning creative agency; cinematic video,
refined typography, sophisticated motion, elegant page transitions, excellent mobile.
See README.md for structure and how to swap placeholder media.

## Immersive home opening (2026-12-10)
- Owner brief: a cinematic, immersive 3D opening modelled on a reference screen recording: 3D depth, floating glass cards, glassmorphism, glowing particles, parallax (scroll + cursor), cinematic transitions.
- Files: `src/pages/[...lang]/index.astro` (markup + EN/ES copy), `src/styles/immersive.css`, `src/scripts/immersive.ts`.
- Sequence (scroll-driven, pinned stage): golden vortex around a glass emblem → dive into a forest of light (headline) → particles twist into the vine (double helix) → 7 glass chapter cards orbit the vine → closing invitation. Canvas 2D with real 3D projection; no new libraries.
- Static fallback for no-JS and reduced motion. The old sunrise intro (`Base.astro`, `intro` prop) is off on the home page and plays at most once per session elsewhere.
- Cards are placeholders built from existing pages: the owner is sending the real card designs next, then the home page content/features.
- The previous home page now lives at `/healing-journey` (`/es/healing-journey`, "Camino de Sanación") and is in the nav.

## Content notes
- Include a clear medical screening and safety page. Ayahuasca interacts dangerously with some medications (e.g. SSRIs, MAOI-related drugs). Do not make medical or healing-outcome claims. Describe the experience and the retreat's approach honestly.
- Keep tone respectful toward the Amazonian traditions involved.

## Still needed from the owner
1. Retreat name and location in Peru
2. Dates, prices, what is included
3. Tradition, facilitators and bios
4. Photos and logo (use clearly marked placeholders until supplied)

## Next steps
1. Confirm Netlify deploys from main and enable Forms detection.
2. Replace placeholders (search the code for "[" brackets, "TODO" and "Placeholder").
3. Programme lengths and ceremony counts (8/12/21 days) are illustrative and need owner confirmation.
