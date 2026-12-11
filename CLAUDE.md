# Sacred Vine: project handoff

This file carries over context from a claude.ai chat so work can continue in Claude Code.

## Project
A website for a Peru ayahuasca plant dieta healing retreat ("Sacred Vine").
Goal: a high-end, calm, premium site with excellent UI/UX that builds trust with prospective guests.

## Setup status (as of 2026-12-09)
- GitHub repo: DattatreyaPrabhu/Sacred-Vine (public).
- Netlify: the owner has connected this repo to a Netlify site. Every push to the main branch should auto-deploy.
- Claude GitHub App was installed on the owner's account so Claude can push.

## Workflow: batched pull requests (owner request, 2026-12-11, to save Netlify credits)
- Every Netlify production build costs credits, so do NOT push to `main` per request.
- Put each round of work as its own commit(s) on the current batch branch (`claude/batch-N`), push it, and keep one open pull request for that batch, adding a line per change to the PR description.
- The owner merges the batch PR when they choose; that one merge is the one build. After it merges, start `claude/batch-N+1` from the new `main`.
- Deploy previews and branch deploys are switched off in `netlify.toml` (`ignore = "exit 0"`), so PR pushes cost nothing. Check changes locally (build + Playwright) instead.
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
Home (intro + navigation hub), Healing Journey (the former home page), Our Story, The Retreat, Experiences, Accommodation, Our Ceremonies, The Amazon, The Journey, Preparation, Safety & Screening,
Gallery, Films, FAQ, Contact, Apply. English at /slug, Spanish at /es/slug.
Also: floating WhatsApp button, Pagefind search, Netlify Forms (application, enquiry).
Style brief: world-class luxury eco retreat + award-winning creative agency; cinematic video,
refined typography, sophisticated motion, elegant page transitions, excellent mobile.
See README.md for structure and how to swap placeholder media.

## Home page: intro → hub → portal (owner brief, 2026-12-10)
The owner wants the site to feel like an immersive digital universe: cosmic space + futuristic tech + the Amazon. Three stages:
1. **Cinematic intro** (`#immersive`, `src/scripts/immersive.ts`, `src/styles/immersive.css`): scroll-driven pinned stage on a midnight starfield. Golden vortex around a glass emblem → forest of light with the headline → particles twist into the vine → the owner's 5 image cards (`public/media/intro-*.webp`, cropped from their screenshots) orbit it → "Choose where your journey begins" → hub.
2. **Navigation hub** (`#hub`, `src/scripts/hub.ts`, `src/styles/hub.css`): cosmic room (nebula, stars, violet/gold orbital lines with travelling lights, light beam, reflective floor with glowing rings, mist, sparkles) with 8 floating 3D photo panels: Our Story, The Retreat, Experiences, Accommodation, Safety & Screening, Preparation, FAQ, Contact & Bookings. Magnetic hover (scale ~1.055, forward, tilt to cursor, glow, description fades in, neighbours make room), cursor parallax by depth, gentle float. Panel positions/sizes live in the `panels` array in `index.astro`. On phones: a staggered two-column collage.
3. **Portal transition** (`src/scripts/portal.ts`, `src/styles/portal.css`): any `a[data-portal]` expands its image to full screen as the cosmos dissolves, with a golden bloom; the next page starts under the same image and dissolves into the rainforest. Every inner page has an "All destinations" button (`HubReturn.astro`) back to `/#hub`.
- Cosmic tokens added to `@theme`: `midnight`, `navy`, `navy-700`, `violet`, `violet-deep`. Use them only for the intro/hub; inner pages stay Golden Amazon.
- Inner pages: glassmorphism info cards via `.glass-card` (+ `.glass-card--link`) in `global.css`.
- New pages: Experiences, Accommodation, Preparation (EN/ES), built from existing content with [bracketed] unknowns.
- The previous home page lives at `/healing-journey` ("Camino de Sanación"). Static fallbacks exist for no-JS and reduced motion everywhere.
- Still to do from the brief: full-screen rainforest video backgrounds (need owner footage), interactive location map (needs the location), interactive 3D galleries, more per-page variety, real photos for Accommodation/Experiences/Preparation, higher-resolution originals of the intro images.

## Retreats & Experiences + booking (owner brief, 2026-12-10)
- **Hub featured card** (top of `#hub` in `index.astro`, styles `.hfeat*` in `hub.css`, motion `startFeature()` in `hub.ts`): "Retreat & Experiences", a big card with its own 3D canvas (a turning double helix of light inside a slow star tunnel), cursor tilt, depth layers, floating package thumbnails and an animated gold/violet rim. It opens `/retreats` with the **warp portal** (`data-portal="warp"`). The 8 destination panels now sit below it in `.hub-field`.
- **Portal** now works from any page: `[data-portal-frame]` marks the image that grows, `[data-portal-slot]` the element marked chosen; a dark veil dissolves the page behind.
- **Data**: everything for packages lives in `src/data/retreats.ts`: 7 packages (owner copy, EN/ES), 2 info cards, lengths (5 days / 1 week / 2 weeks), `PRICES` (null = "[Price to be confirmed]"), `PRIVATE_ROOM_SUPPLEMENT`, `ROOMS` (2 rooms × 2 people), SAMPLE `RETREAT_DATES` with all five statuses, illustrative itineraries, the shamans copy, What's included / not included, Fun stuff to bring, `POLICIES` and `BANK` placeholders.
- **Pages**: `/retreats` (intro, floating 3D package cards with tilt + portal, info cards, travel globe, closing pitch), `/retreats/[pkg]` (Description → Itinerary → Meet the shamans (photo slot TODO) → Book a retreat (3 lengths with prices) → closing pitch → next package), `/retreats/whats-included`, `/retreats/what-to-bring`.
- **Booking journey** (`/book`, `src/scripts/book.ts`): dates & availability → details → suitability screening (with "why we ask", medical review, informed consent) → review → Netlify Form `booking-enquiry`. Each step blocks until complete. Then `/book/offer` (agreement) → `/book/payment` → `/book/confirmed` (`src/scripts/booking-pages.ts`). `?preview=1` shows an example from the guest's own enquiry, never payable.
- **Payments**: Stripe Checkout via Netlify Functions (`netlify/functions/checkout.mts`, `checkout-status.mts`): card details are only ever typed on Stripe's page. Only **signed offers** can be paid: the team creates the offer link at `/book/admin` (`offer-sign.mts`). Netlify env vars needed: `STRIPE_SECRET_KEY`, `OFFER_SECRET` (32+ random characters), `OFFER_ADMIN_PASSPHRASE`. Amounts are computed on the server from `PRICES`.
- **Travel globe** (`TravelGlobe.astro`, `src/scripts/globe.ts`, land dots in `public/data/land-dots.json` from Natural Earth via world-atlas): plane flying great-circle routes to Lima (LIM); drag to turn.
- Generic 3D tilt for any `[data-tilt]` element: `src/scripts/tilt.ts` (do not put `data-tilt` on the same element as `data-reveal`).
- Booking pages use `noindex` (Base prop) and are left out of the sitemap and site search.

## Content update (owner, 2026-12-11)
- Our Story: "What guides us" (6 themes) + "We are here to change lives" (owner text), Vision title only, photo slots moved below, team.
- The Retreat: hero title only; 5 photo cards (Main hall, Retreat room ×2, The maloca, The land: real photos to come); 02 Facilities heading only; 03 Gardens & surroundings heading only; Programmes removed; 04 Our location (Lima → Iquitos → boat on the Amazon River → Sinchicuy → walk) with "Your journey at a glance", anchor `#location`.
- Preparation is now "Preparation & Expectations" (owner copy). FAQ has the owner's questions and contacts (Augusto Guerra Macedo, Michelle Martin).
- Location: Sinchicuy on the Amazon River; nearest airport Iquitos (IQT). Augusto meets guests at the airport.
- Mist, sparkles, gold particles and sun rays (incl. sun/rays/stars inside placeholder art) show on the home page only: `body.is-home` in Base, rule at the end of `global.css`.

## One long page: Discover (owner brief, 2026-12-11)
- `/discover` (`src/pages/[...lang]/discover.astro`) holds the whole journey on one page. It opens with **the river journey** (`RiverJourney.astro`, beats in `BEATS` in `src/data/chapters.ts`, motion in `src/scripts/discover.ts`): Iquitos → boat on the Amazon → stepping onto the land → Sinchicuy village → the long dirt track → the retreat centre → the land, main hall, maloca and rooms, with a route map and "Your journey at a glance". Anchor `#location`.
- Then the chapters in the owner's order (`CHAPTERS`): Our Story, The Retreat, Preparation & Expectations, Experiences, Ceremonies, Accommodation, The Amazon, Safety & Screening, Films, FAQ, Gallery, Contact & Bookings. Each chapter is a component in `src/sections/` with a `ChapterHead` (the hub card photo opens from card size to full width, card title as the main header, then the chapter's headline and lede). Anchors = the old page slugs.
- `href(lang, slug)` sends chapter slugs to `/discover#slug` automatically; the old URLs redirect there (netlify.toml). A chapter rail on the right marks where you are.
- **Owner videos**: set `BEATS[].video` to the edited clip (e.g. `/media/journey/02-river.mp4`); it is scrubbed by the scroll. Until then each beat shows a placeholder scene or photo with "film coming soon".
- **Transitions** (`src/scripts/earthdive.ts`, `src/styles/earthdive.css`): hub cards (`a[data-dive]`) dive from space to the Earth, turn to Peru, fall into the clouds and open on their chapter; "All destinations" (`a[data-rise]`) rises back through the clouds to space. The featured Retreats card keeps the warp portal.
- Placeholder scene image files (`/scenes/*.svg`) are rendered `calm` (no sun, rays, stars or mist).

## Multiverse hub + voyage (owner brief, 2026-12-11)
- The intro is the owner's favourite: never change it.
- Top of `#hub`: the **multiverse** (`src/components/Multiverse.astro`, `src/styles/verse.css`, `src/scripts/verse.ts`) replaces the featured Retreats card. The 7 package cards orbit a galaxy core on a tilted ring (drag to spin, hover slows it), with hologram square sparkles on a canvas. Each card opens `/retreats/[pkg]`; the core links to `/retreats`. On phones the core sits above the ring; reduced motion shows a static grid. The 8 destination panels below are unchanged.
- **Voyage** (`src/scripts/voyage.ts`, `src/styles/voyage.css`), on any `a[data-voyage]` (package cards, the destination panels). Revised 2026-12-11: one continuous ~32 s scene on a layer attached to `<html>` (outside `<body>`), so it keeps playing while the page changes beneath it (navigation at ~2.2 s, with the golden view-transition bloom bypassed). Portal opens at the click with the card in its heart (WebGL shader: swirl, gold veins, streaks) → card drawn in → light slows into a starfield → photoreal Earth (NASA Blue Marble texture, `public/media/voyage/earth-*.webp`, public domain) turns to Iquitos → clouds (`cloud-*.webp`) → the owner's aerial river film (`amazon-aerial-1080/720.mp4`, first 16 s, warm grade) for ~15 s → Welcome to the Amazon (every voyage) → page. Skip button / Esc jumps to the welcome. Timeline constants `T` at the top of voyage.ts. "All destinations" still rises (earthdive.ts).
- **Welcome to the Amazon** (lotus, title, "Your journey continues…", dissolves into sparkles): after every voyage; for ordinary links only on the first page change of a visit (sessionStorage `sv-welcomed`); never on the home page. Reduced motion: a still welcome after card clicks.
- Hub wording: "Choose your journey" / "Elige tu viaje" (was "world").

## Content notes
- Include a clear medical screening and safety page. Ayahuasca interacts dangerously with some medications (e.g. SSRIs, MAOI-related drugs). Do not make medical or healing-outcome claims. Describe the experience and the retreat's approach honestly.
- Keep tone respectful toward the Amazonian traditions involved.

## Still needed from the owner
1. Retreat name and location in Peru
2. Dates, prices, what is included
3. Tradition, facilitators and bios
4. Photos and logo (use clearly marked placeholders until supplied)
5. Prices, real retreat dates, detailed itineraries, healer photos/bios, terms, cancellation policy, bank details, the medical reviewer's name and qualifications, the destination airport (all marked in `src/data/retreats.ts` and the booking pages).

## Next steps
1. Confirm Netlify deploys from main and enable Forms detection.
2. Replace placeholders (search the code for "[" brackets, "TODO" and "Placeholder").
3. Programme lengths and ceremony counts (8/12/21 days) are illustrative and need owner confirmation.
