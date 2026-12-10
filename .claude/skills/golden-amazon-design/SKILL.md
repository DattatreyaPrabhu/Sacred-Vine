---
name: golden-amazon-design
description: The Sacred Vine "Golden Amazon Luxury" design system. Use for ANY visual, layout, copy or media change to the Sacred Vine site (new pages or sections, restyling, adding photos or video, animations, colours, typography, mobile fixes) so every change stays on-brand, bilingual, accessible and honest about ayahuasca.
---

# Golden Amazon Luxury: Sacred Vine design system

The feel: the richness of the Amazon rainforest in golden-hour sunlight. Warm, elegant, spiritual and calm, at the level of a world-class luxury eco retreat with the polish of an award-winning creative agency. Never loud, never "tech", never generic.

## Working with the other design skills
This repo also includes `frontend-design`, `impeccable` and `ui-ux-pro-max`. Use them for craft, critique, accessibility and polish, but this skill sets the brief: its palette, fonts, motion, photo style and content rules win whenever they disagree. Never let another skill swap the Golden Amazon look for a different style.

## Before you change anything
1. Read `CLAUDE.md` and `README.md` in the repo root.
2. Reuse what exists: tokens in `src/styles/global.css`, components in `src/components/`. Do not add new colours, fonts or animation libraries without the owner's approval.
3. Every page has English and Spanish copy in the same file (`copy = { en: {...}, es: {...} }[lang]`). Change both. English lives at `/slug`, Spanish at `/es/slug`; routes come from `src/pages/[...lang]/` and `nav` in `src/i18n/ui.ts`.

## Palette (Tailwind tokens, defined in `@theme`)
| Role | Token | Hex |
|---|---|---|
| Golden light / highlights | `sunlight`, `gold-soft` | #fff0c9, #f2d697 |
| Sunlit gold (buttons, accents, rules) | `gold` | #d4a24c |
| Amber (warm glows) | `amber` | #c9822b |
| Amber text on light backgrounds | `clay` | #9c5f1d |
| Warm ivory (text on dark) | `bone`, `sand`, `parchment` | #fbf4e6, #f4e6c6, #e9d3a3 |
| Forest green (main dark backgrounds) | `forest-950` to `forest-700`, `moss`, `sage` | #0f1e17 … |
| Earth brown (footer, night, menu) | `earth`, `earth-800`, `ink` | #5c3c22, #3d2816, #1e140c |
| Light ruby (highlight sections) | `ruby-light`, `ruby-blush`, `ruby`, `ruby-deep` | #eec3c6, #e3a9ae, #9b1c31, #6e1424 |

Rules:
- Dark sections are transparent over the moving backdrop, with `text-bone` and muted copy at `text-bone/65`–`/75`.
- Light "highlight" sections (programmes, the CTA band, key info blocks) use `bg-ruby-light text-ink`. Their italic `<em>` accents automatically shade ruby to amber. Do not use plain white.
- Gold is an accent, never a large flat fill. Keep text contrast at WCAG AA.

## Cosmic home (intro + hub): an owner-approved exception
The home page (`index.astro`) is a cosmic space: midnight/navy backgrounds, violet and gold light, stars, orbital lines. Its tokens are `midnight`, `navy`, `navy-700`, `violet`, `violet-deep`. Keep these to the intro and hub only; once a visitor passes through a portal, every inner page is Golden Amazon. Gold, Bodoni Moda and Jost are shared by both worlds. Read `CLAUDE.md` ("Home page: intro → hub → portal") before touching it.

## Typography
- Headings: Bodoni Moda (`font-display`), editorial and high-contrast. Sizes: `text-[length:var(--text-display)]` (home hero), `--text-headline` (page heroes, CTA), `--text-title`.
- One or two key words per heading in `<em>`. They render as shimmering gold italics. Keep any trailing punctuation inside the `<em>`.
- Body: Jost (`font-sans`), light and airy, `leading-relaxed`. Use `.eyebrow` for small spaced uppercase labels, and `.index-num` for chapter numbers.
- Headings that animate in use `data-split` (lines rise in with a mask). Hero headings add `data-split-hero`.

## Signature elements (use these, don't reinvent them)
- `PageHero.astro`: the top of every inner page (media, gradient, mist, rays, gold dust, split title).
- `SectionHead.astro`: eyebrow, gold line and title for a section.
- `Scene.astro`: every image or video slot (see Media below).
- `Mist.astro`: drifting mist. Already in every hero and in the site backdrop.
- `Sparkles.astro`: twinkling four-pointed gold stars. The owner prefers these to sun orbs in hero images.
- `SunRays.astro`: slow golden rays. Use sparingly and never as a bright orb over a photo.
- `GoldDust.astro`: gentle rising particles (canvas).
- `Ornament.astro`: small gold sun ornament with rules.
- `CtaBand.astro`: the "When you are ready…" apply/enquire band (light ruby).
- `NextChapter.astro`: link to the next page at the bottom of inner pages.
- `Backdrop.astro`: site-wide moving photo background. Photos are listed in `BACKDROP_PHOTOS` in `src/lib/media.ts`.
- Buttons: `.btn .btn-gold` (main action), `.btn .btn-ghost` (secondary), `.btn .btn-dark` (on light sections). Add `data-magnetic` for the hover pull.
- Fine detail: `.gold-rule`, `.link-line` underlines, the gold diamond bullet `h-1.5 w-1.5 rotate-45 bg-gold`, and `data-mask` for the gold inner frame plus the reveal on images.

## Motion
- Slow and contemplative. Use the easings `--ease-silk` and `--ease-cinema`, durations of 0.8–1.8s, and ambient loops of 20s or longer.
- Use `data-reveal` (with `style="--d:.1s"` to stagger), `data-parallax="0.2"` and `data-hscroll` for horizontal pinning. The logic lives in `src/scripts/app.ts`. Scripts must set up on `astro:page-load` and tear down on `astro:before-swap`.
- Respect `prefers-reduced-motion`: every new animation needs a static fallback in the reduced-motion blocks in `global.css`.
- Keep it smooth on phones: animate only transform and opacity, and pause canvases when off screen.

## Media (photos and video)
- **Photo theme:** golden-hour rainforest, warm haze, thatched tambos and malocas, wooden cabins, real people of the retreat, natural textures. No stock-looking studio shots and no cold or blue grading.
- **Adding a photo:** export WebP files to `public/media/` and use `<Scene photo="name" alt="…" />` (expects `name-800/1280/2000.webp`). For one-off sizes use `src` and `srcset`, plus `position="50% 30%"` to keep faces in frame. Add `animate` for a slow Ken Burns drift in heroes.
- **Video:** use `<Scene video="/media/x.mp4" poster="/media/x.webp" />`. It plays muted, looped and inline.
- **Colour grade:** every real photo and video passed to `Scene` gets the golden-hour grade automatically (`.media-grade`, `.media-glow`). Don't add extra filters.
- **Placeholders:** procedural scenes stay labelled "Placeholder" until real media replaces them.
- **Alt text:** write descriptive, neutral alt text in both languages. Never name or identify people, and don't claim what a space is used for, unless the owner has said so.

## Content and tone (non-negotiable)
- Respectful toward Amazonian (e.g. Shipibo-Konibo) traditions. No cultural clichés or exoticising language.
- No medical, healing or outcome claims ("cures", "guaranteed", "heals trauma"). Describe the experience and the care honestly.
- Safety matters: keep the screening and contraindications content (SSRIs, MAOIs and other medications, heart conditions, psychiatric history) clear and easy to reach.
- Anything you don't know goes in `[square brackets]` or a TODO. Never invent prices, names, dates, testimonials or credentials.

## Layout and responsiveness
- Use `container-x` for page gutters, and a 12-column grid with generous whitespace (`py-28 md:py-44`).
- Design mobile-first: no horizontal overflow, tap targets of at least 44px, and readable line lengths (`max-w-md` to `max-w-xl` for body copy).
- Forms are Netlify Forms (`application`, `enquiry`) submitted with AJAX. Keep the honeypot `bot-field` and the hidden `form-name` fields.
- Search is Pagefind. Put `data-pagefind-ignore` on decorative numbers and labels.

## Before you finish
1. Run `npm run build`. It must pass, and Pagefind must index every page.
2. Preview with `npx astro preview --port 4321` and take Playwright screenshots at desktop 1440×900 and iPhone 14 of every page you changed, then look at them.
3. Check: both languages, no console errors, no horizontal overflow, reduced-motion still looks right, and contrast is readable on ruby and over photos.
4. Commit with a clear message and push to `main`. Netlify deploys from `main`.
