# Sacred Vine: project handoff

This file carries over context from a claude.ai chat so work can continue in Claude Code.

## Project
A website for a Peru ayahuasca plant dieta healing retreat ("Sacred Vine").
Goal: a high-end, calm, premium site with excellent UI/UX that builds trust with prospective guests.

## Setup status (as of 2026-12-09)
- GitHub repo: DattatreyaPrabhu/Sacred-Vine (public).
- Netlify: the owner has connected this repo to a Netlify site. Every push to the main branch should auto-deploy.
- Claude GitHub App was installed on the owner's account so Claude can push.

## Workflow (owner, 2026-12-16: batching is back ON to save Netlify build credits)
- **Last batch live (2026-12-18):** the batch below went live at a29e365 (Netlify deploy 6b2491a4ee243570d5e51852). Next changes start a new batch.
- **Batch live at a29e365** (started 2026-12-18; the previous batch went live at 17a6217): home globe without its words (`TravelGlobe bare`), Our Story header photo = the owner's group photo (`public/media/our-story-team.webp`), sharper What guides us sentence, team names and note removed, Accommodation lede removed; then: Everyday care removed from Accommodation; Preparation lost the medication note (Safety & Screening still covers it) and How we hold the space; "Important travel information" is plain text, not a link; Experiences folded into Expectations as the row "What your days hold" (`#experiences`, kept in `SECTION_SLUGS`; chapter file deleted, gone from the menu) with the "When you are ready" band now closing Preparation; The Amazon lost its chapter header and the Location section with its map; then (round 3) The Amazon chapter was removed entirely (file deleted, gone from the menu and rail): The living forest and Your stay / care for the land removed, Climate & seasons moved into Expectations as a field-guide block (`#the-amazon` anchor, `.clim*` in editorial.css: four figures + a 12-month rainy/drier bar); Safety & Screening fully redesigned (`src/styles/safety.css`, `.sf*`: italic vow, four-step track with Roman numerals, medications ledger on ruby, health conditions as large lines, "Care through the night" over the maloca photo, closing disclaimer), all safety wording kept. Discover order now: river journey, Our Story, Accommodation, Preparation & Expectations, Safety, Films, FAQ, Gallery, Contact. Rule: every change is committed and pushed to the working `claude/*` branch as soon as it is made and checked, so the branch always holds exactly what was built. Nothing goes to `main` until the owner says to merge and publish the batch; then the whole branch is merged into `main` in one go (one Netlify build), and the live deploy is checked against the merged commit.
- **Last batch live (2026-12-17):** Our Story/glance sentences, Accommodation showcase + tambo→room and the simplified Discover page went live at 17a6217 (Netlify deploy 6b2473703f7ad4ef67095456). A push to `main` starts the production build by itself; the earlier skipped build was only the account running out of build credits.
- **Fallback if a push does not build:** the Netlify MCP `deploy-site` operation returns an `npx -y @netlify/mcp@latest --site-id … --proxy-path …` command; run it from a clean checkout of `main` with `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt`. Cloud sessions need the "Sacred-Vine" environment (allows mcp.netlify.com and api.netlify.com).
- Pushes to `claude/*` branches cost no Netlify builds (branch deploys and previews are ignored in `netlify.toml`).
- (2026-12-11 to 2026-12-16 batching was off: each change was merged on its own.)
- Deploy previews and branch deploys stay switched off in `netlify.toml` (`ignore = "exit 0"`) to save build credits; only `main` is built. Check changes locally (build + Playwright).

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
- `/retreats` top (owner, 2026-12-16): the hero is the photo alone (slow drift, thin gold scroll line, no words); the eyebrow + h1 "Amazonian plant dietas & retreat experiences" moved into the second section, left-aligned with Book a retreat beneath; the lede and intro paragraphs were removed.
- Itinerary & Meet the shamans moved (owner, 2026-12-16): both now live once on `/retreats` (`#itinerary`, `#shamans`), between the package cards and Good to know; the itinerary is the shared plant dieta one (`ITINERARY.dieta`). Package pages keep the four tabs (unchanged look); Itinerary and Meet the shamans link to `/retreats?from=<slug>#…`; the package page's own itinerary section only holds the owner's note ("The exact programme depends…") and a See the itinerary button, and Meet the shamans was removed there. On `/retreats?from=<slug>` a floating medallion (package photo in a gold ring + frosted tag "Return to <package>", `.rx-return`) shows while those two sections are in view and opens the package again through the portal.
- **Booking journey** (owner, 2026-12-16, `/book`, `src/scripts/book.ts`): 01 dates: a tailored one-sentence blurb per package under the title (`BOOKING_BLURB`), choose 5 days / 1 week / 2 weeks, then click any start day on the calendar (2 months on desktop, 1 on phones); the stay highlights grey automatically. Closed days come from `CLOSED_DATES` (SAMPLE) and `BOOKING.leadDays`. Guests stepper + room tiles (shared only for 1 guest). → details → screening (no "who reviews" row) → review → **Book now** (Netlify Form `booking`) → `/book/payment` (card / Apple Pay / Google Pay or PayPal via Stripe, or pay on arrival, Netlify Form `booking-payment`; full refund if screening finds the guest unsuitable) → `/book/confirmed` (booking confirmation, add to calendar, travel route, preparation, packing checklist stored in `sv-packing`, policies, contacts) → `/testimonials` (Guest Stories: film, photo and quote slots in `src/data/testimonials.ts`, placeholders until real ones). The offer flow (`/book/offer`, `/book/admin`) still exists for the team.
- **Payments**: Stripe Checkout via Netlify Functions (`netlify/functions/book-checkout.mts` for direct bookings, `checkout.mts` for signed offers, `checkout-status.mts`): card details are only ever typed on Stripe's page. Amounts are computed on the server from `PRICES` (null prices = online payment shows "price not confirmed"). Netlify env vars needed: `STRIPE_SECRET_KEY`, `OFFER_SECRET` (32+ random characters), `OFFER_ADMIN_PASSPHRASE`. PayPal through Stripe works only for EEA/UK/CH Stripe accounts.
- **Travel globe** (`TravelGlobe.astro`, `src/scripts/globe.ts`, land dots in `public/data/land-dots.json` from Natural Earth via world-atlas): plane flying great-circle routes to Lima (LIM); drag to turn.
- Generic 3D tilt for any `[data-tilt]` element: `src/scripts/tilt.ts` (do not put `data-tilt` on the same element as `data-reveal`).
- Booking pages use `noindex` (Base prop) and are left out of the sitemap and site search.

## Content update (owner, 2026-12-11)
- Our Story (revised 2026-12-17): the chapter header shows only "Our Story" (no headline or lede); "We are here to change lives" first, then 01 "What guides us" with the 6 themes written as one sentence (no boxes); Vision and the two photo slots removed; 02 "Who will hold your stay" with the owner's portraits (`public/media/team/`): Founder · Guest care & integration, Maestro, Maestra (names still to confirm).
- "Your journey at a glance" (river journey, `RiverJourney.astro`): the six steps written as sentences, no boxes (2026-12-17).
- The Retreat: hero title only; 5 photo cards (Main hall, Retreat room ×2, The maloca, The land: real photos to come); 02 Facilities heading only; 03 Gardens & surroundings heading only; Programmes removed; 04 Our location (Lima → Iquitos → boat on the Amazon River → Sinchicuy → walk) with "Your journey at a glance", anchor `#location`.
- Preparation is now "Preparation & Expectations" (owner copy). FAQ has the owner's questions and contacts (Augusto Guerra Macedo, Michelle Martin).
- Location: Sinchicuy on the Amazon River; nearest airport Iquitos (IQT). Augusto meets guests at the airport.
- Mist, sparkles, gold particles and sun rays (incl. sun/rays/stars inside placeholder art) show on the home page only: `body.is-home` in Base, rule at the end of `global.css`.

## One long page: Discover (owner brief, 2026-12-11)
- `/discover` (`src/pages/[...lang]/discover.astro`) holds the whole journey on one page. It opens with **the river journey** (`RiverJourney.astro`, beats in `BEATS` in `src/data/chapters.ts`, motion in `src/scripts/discover.ts`): Iquitos → boat on the Amazon → stepping onto the land → Sinchicuy village → the long dirt track → the retreat centre → the land, main hall, maloca and rooms, with a route map and "Your journey at a glance". Anchor `#location`.
- Then the chapters in the owner's order (`CHAPTERS`): Our Story, The Retreat, Preparation & Expectations, Experiences, Ceremonies, Accommodation, The Amazon, Safety & Screening, Films, FAQ, Gallery, Contact & Bookings. Each chapter is a component in `src/sections/` with a `ChapterHead` (the hub card photo opens from card size to full width, card title as the main header, then the chapter's headline and lede). Anchors = the old page slugs.
- `href(lang, slug)` sends chapter slugs to `/discover#slug` automatically; the old URLs redirect there (netlify.toml). A chapter rail on the right marks where you are.
- **Owner videos** (owner, 2026-12-17): the opening title "Into the Amazon" sits on the owner's photo of a plane over the river (`public/media/journey/00-into-amazon*.webp`). Beats 1–5 play the owner's clips in the background (`BEATS[].video = clip('<name>')`): 01-iquitos (airport, trimmed to start after a child close to the camera leaves the frame), 02-river (aerial), 03-landing, 04-village, 05-track, 06-arrive (the thatched retreat house, added 2026-12-17). Each clip has `<name>-wide.mp4` (a square crop of the upright phone clip, centred on the people/boat/path, for landscape screens), `<name>-tall.mp4` (full upright clip, phones/portrait), and `.webp` posters. Files are HLG HDR iPhone clips converted to normal colour, given a gentle golden grade, and made into seamless loops (the end crossfades into the start, baked into the file); they play muted at 0.7× speed, only the clip in view plays, and only the current and next clips load (none with Save-Data or reduced motion: posters only). The encode script is described in the commit (ffmpeg: zscale HLG→bt709 + mobius tonemap, curves/colorbalance grade, xfade loop, x264 crf 23, wide ≤3.6 Mb/s, tall ≤2.4 Mb/s). Beat 7 (the land) keeps its photo. Beats without a clip show a photo or placeholder scene with "film coming soon".
- **Accommodation showcase** (owner, 2026-12-17, `src/sections/Accommodation.astro`, `src/styles/showcase.css`, `src/scripts/showcase.ts`, media in `public/media/stay/`): The Retreat's photo cards were merged in here (The Retreat now has 01 Facilities, 02 Gardens, 03 Our location). Order: the owner's main hall film (full 17 s, filmic grade, 1080p on screens ≥1000 px wide, 720p below, muted loop with a soft dip to dark at the loop, opens from a 2.39:1 letterbox to full width as you scroll, timecode + progress line, subtle haze and grain) → 01 The room (owner text; features: Private room, Private bathroom, Shower, Mosquito-screened) → editorial spreads: Room one (2 photos), Room two (2, mirrored), The maloca (3-photo mosaic) with slow clip-reveal, parallax drift and a light sweep → 02 Everyday care. Subtle mist here is an owner request (own `.sx-haze`, not `.mist`). Reduced motion / Save-Data: poster + Play button. "The land" was removed.
- **Simplified Discover page** (owner, 2026-12-17): chapter order is now Our Story → Accommodation (showcase) → Preparation & Expectations → Experiences → The Amazon → … The Retreat and Our Ceremonies chapters were removed (files deleted, also from the menu `nav`); their anchors still work: `#the-retreat` sits at the top of Accommodation and `#ceremonies` on the Ceremony row in Expectations (both kept in `SECTION_SLUGS`). Preparation & Expectations, Experiences' six threads and Accommodation's Everyday care are written as sentences, no boxes (`src/styles/editorial.css`: `.ed`, `.ed-part`, `.ed-row`, `.ed-note`). Expectations now also holds: Ceremony ("held with icaros, mapacho and flower baths"), What actually happens, The plant dieta and How we hold the space, all as sentences; Preparation absorbed Ceremonies' "Preparing body and mind" extra points (2-week diet, abstinence, preparation call). "Curandero" became "the maestro and maestra" on /discover (the owner has no curanderos); the itinerary and package/booking pages still say curandero. Experiences lost its lede and "Always your choice".
- "tambo" was replaced by "room" (ES "habitación") in all visible text sitewide (owner, 2026-12-17); code ids such as scene `tambo` are unchanged.
- **Transitions** (`src/scripts/earthdive.ts`, `src/styles/earthdive.css`): hub cards (`a[data-dive]`) dive from space to the Earth, turn to Peru, fall into the clouds and open on their chapter; "All destinations" (`a[data-rise]`) rises back through the clouds to space. The featured Retreats card keeps the warp portal.
- Placeholder scene image files (`/scenes/*.svg`) are rendered `calm` (no sun, rays, stars or mist).

## Multiverse hub + voyage (owner brief, 2026-12-11)
- The intro is the owner's favourite: never change it.
- Top of `#hub`: the **multiverse** (`src/components/Multiverse.astro`, `src/styles/verse.css`, `src/scripts/verse.ts`) replaces the featured Retreats card. The 7 package cards orbit a galaxy core on a tilted ring (drag to spin, hover slows it), with hologram square sparkles on a canvas. Each card opens `/retreats/[pkg]`; the core links to `/retreats`. On phones the core sits above the ring; reduced motion shows a static grid. The 8 destination panels below are unchanged.
- **Voyage** (superseded on 2026-12-15 by the Passage below), on any `a[data-voyage]` (package cards, the destination panels). Revised 2026-12-11: one continuous ~32 s scene on a layer attached to `<html>` (outside `<body>`), so it keeps playing while the page changes beneath it (navigation at ~2.2 s, with the golden view-transition bloom bypassed). Portal opens at the click with the card in its heart (WebGL shader: swirl, gold veins, streaks) → card drawn in → light slows into a starfield → photoreal Earth (NASA Blue Marble texture, `public/media/voyage/earth-*.webp`, public domain) turns to Iquitos → clouds (`cloud-*.webp`) → the owner's aerial river film (`amazon-aerial-1080/720.mp4`, first 16 s, warm grade) for ~15 s → Welcome to the Amazon (every voyage) → page. Skip button / Esc jumps to the welcome. Timeline constants `T` at the top of voyage.ts. "All destinations" still rises (earthdive.ts).
- **Welcome to the Amazon** (lotus, title, "Your journey continues…", dissolves into sparkles): after every voyage; for ordinary links only on the first page change of a visit (sessionStorage `sv-welcomed`); never on the home page. Reduced motion: a still welcome after card clicks.
- Hub wording: "Choose your journey" / "Elige tu viaje" (was "world").

## Hub redesign: galaxy + sunrise (owner brief, 2026-12-16, owner images 1 and 2)
- **Galaxy** behind the orbiting package cards (`.gx-stage` in `index.astro`, `src/scripts/galaxy-scene.ts`): living 3D stardust disc seen near edge-on, running diagonally (owner image 1), rust-orange dust rim, blue sparkles, a blue→red lattice cube with streams of light at the ring's centre; leans with the cursor. The multiverse cards (`Multiverse.astro`, `verse.ts`) are unchanged; verse.ts no longer draws its own 2D galaxy.
- **Sunrise** (`.horizon`, `src/scripts/horizon-scene.ts`, one full-screen shader): violet nebulae, stars, the Earth's limb with thin blue air, the sun rising with a golden flare, a crescent moon (owner image 2). Title link "A journey beyond the ordinary" / "Ayahuasca retreats in the Amazon" (no Explore arrow) sits where it is in the image (~34% down) on every screen; hover/focus brightens the sunrise (rays reach up) and makes the words glow.
- Longer sunrise (owner, 2026-12-16): `.horizon-run` (165svh, 145svh on phones) with the scene pinned (`position: sticky`; `.hub` uses `overflow: clip` so sticky works); as you scroll through, the sun climbs a little (`rise` in horizon.ts / `render(..., rise)`) and the title drifts up (`--rise`).
- Beneath the sunrise: the **travel globe** (`TravelGlobe.astro`, same as /retreats) in `.hub-globe`; its styles moved from retreats.css to `src/styles/globe.css` (imported by the component).
- The **8 destination panels are gone from the home page** (owner request): the title link replaces them and opens `/discover` (all chapters, unchanged).
- **Sunrise dive** (click the title, ~4.5 s, `horizon.ts`, styles `src/styles/horizon.css`): section settles into view → words fade → fall towards the sunrise into golden clouds → light fills the screen → `/discover` opens beneath → golden dust dissolve. Skip/Esc/tap. Back from /discover still plays the passage reverse (voyage.ts).
- Three.js loads as the hub comes near; each scene draws only while visible (sunrise at ~30 fps unless hovered). Reduced motion: still frames, ordinary link. No WebGL: CSS backdrops. `hub.ts` now only handles the `/#hub` jump.

## Passage: hub → package/destination page (owner brief, 2026-12-15, revised with the owner's reference images)
- Replaces the 32 s voyage for every `a[data-voyage]` (7 package cards, galaxy core, info chips; the 8 destination panels until they were removed on 2026-12-16). 3D in Three.js: `src/scripts/passage-scene.ts` (portal, stars, Earth, clouds; timeline `P`; every frame a pure function of t), controller + swirl + welcome in `src/scripts/voyage.ts`, styles at the end of `src/styles/voyage.css`.
- Story (~12 s, owner order): a swirl of stars and particles circles the visitor over the page (2D canvas), then fades as the portal opens → portal of violet/blue rings, gold sparks and white streaks (like owner image 1, no card) → out into space, the vivid blue Earth with a cyan glow (owner image 3, NASA Blue Marble texture) turns from the Americas to the Amazon as we fall → down through the clouds → the owner's aerial river film (`public/media/voyage/river-aerial-1080/720.mp4`, first 9 s, warm grade baked in, sunset glow added in CSS) → "Welcome to the Amazon", radiant like owner image 2 (glowing lotus with rays, gold title, "Your journey continues…", Explore Retreat / Explore button, filigree) → the words break into golden dust as a golden wash reveals the page.
- Leaving: browser Back from a page the passage opened, and "All destinations" (`HubReturn.astro`, now `a[data-voyage-back]`, no longer the earthdive rise), play it in reverse: the same swirl over the page → up out of the clouds → the Earth falls away → back through the portal → the hub (`sv-passage-trail`, `astro:before-preparation`). Since 2026-12-16 Back plays it from **any** inner page to the hub (not only pages the passage opened), and also when the browser reloads the home page on Back (`back_forward`/router `reload`, sessionStorage `sv-inner-at`/`sv-left-at`, starts on a dark cover).
- Skip button, Esc or a tap: straight to the page. Phones: fewer particles, no bloom. Frame steps are capped so slow devices never skip a stage. Reduced motion: normal page change + still welcome over the film poster. No WebGL: the swirl, then straight to the film and welcome.
- Three.js loads on demand (prefetched on idle where passage links exist).

## Content notes
- Include a clear medical screening and safety page. Ayahuasca interacts dangerously with some medications (e.g. SSRIs, MAOI-related drugs). Do not make medical or healing-outcome claims. Describe the experience and the retreat's approach honestly.
- Keep tone respectful toward the Amazonian traditions involved.

## Owner preferences (carry into every session)
- The intro is the owner's favourite: never change it. Keep the package/booking pages as they are unless asked. (The 8 destination cards were removed from the home page on 2026-12-16 at the owner's request; the sunrise title link leads to /discover instead.)
- Mist, stars, sparkles and glowing suns belong on the home page only.
- New work goes on a `claude/*` branch; merge to `main` and publish on Netlify only when the owner says so ("merge it into main and publish it with netlify"). Batching is ON (2026-12-16): changes collect on the branch and go live together.
- Report each round with a short walkthrough video or screenshots, and test desktop, iPhone, Spanish and reduced motion.
- Netlify site: `sacred-vine` (id `83e46951-8163-49fd-ba23-12035da86793`), https://sacred-vine.netlify.app.
- Public contacts the owner supplied for the site: Augusto Guerra Macedo +51 918 064 067 (meets guests at Iquitos airport); Michelle Martin 0437491182, mishmockovic@gmail.com.
- Founders' story: Solomon Martin and Michelle Martin went to the Peruvian Amazon in 2025 (owner text on Our Story).

## Open questions for the owner
- Still off in Netlify: Forms (enquiries/applications are not received until enabled) and team login required for all versions (may block the public).
- Stripe: account + the three env vars above, to switch on card payments; PayPal needs an EEA/UK/CH Stripe account (or a separate PayPal setup).
- Booking calendar: real closed/blocked dates, lead time, pay-on-arrival details (`PAY_ON_ARRIVAL`), preparation timings, and real guest testimonies/films/photos.
- What's included lists "Power outlets" but not-included says "No PowerPoints": which is right?
- Michelle's number has no country code (+61 437 491 182 if Australian).
- Our Story's "transmuting the bodies cellular atomic structure" is used as written; flagged as a health claim, gentler wording offered.
- Footage wanted: clips for the land, main hall, maloca and rooms, the 5 building photos for The Retreat, a healer photo, higher-resolution originals of the 5 intro images.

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
