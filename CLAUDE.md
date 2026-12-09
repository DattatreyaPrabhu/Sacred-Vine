# Sacred Vine: project handoff

This file carries over context from a claude.ai chat so work can continue in Claude Code.

## Project
A website for a Peru ayahuasca plant dieta healing retreat ("Sacred Vine").
Goal: a high-end, calm, premium site with excellent UI/UX that builds trust with prospective guests.

## Setup status (as of 2026-12-09)
- GitHub repo: DattatreyaPrabhu/Sacred-Vine (public, currently empty apart from this file).
- Netlify: the owner has connected this repo to a Netlify site. Every push to the main branch should auto-deploy.
- Claude GitHub App was installed on the owner's account so Claude can push.
- A throwaway dummy index.html was shown in chat only. It was never committed. Ignore it.

## Proposed tech (not yet confirmed by the owner)
- Astro + Tailwind CSS (fast, SEO-friendly, deploys on Netlify with no extra config)
- GSAP + smooth scrolling for slow, contemplative motion
- Netlify Forms for enquiry/application forms (no backend needed)
- If using Astro on Netlify: build command `npm run build`, publish directory `dist`

## Design direction
- Deep forest greens, warm earth tones, generous whitespace
- Large Peruvian jungle photography, elegant serif headings with a clean sans body
- Mobile-first, accessible, fast (target Lighthouse 90+)

## Planned pages
Home, The Dieta, Retreat Dates and Pricing, Your Journey, Safety and Screening, FAQ, Apply

## Content notes
- Include a clear medical screening and safety page. Ayahuasca interacts dangerously with some medications (e.g. SSRIs, MAOI-related drugs). Do not make medical or healing-outcome claims. Describe the experience and the retreat's approach honestly.
- Keep tone respectful toward the Amazonian traditions involved.

## Still needed from the owner
1. Retreat name and location in Peru
2. Dates, prices, what is included
3. Tradition, facilitators and bios
4. Photos and logo (use clearly marked placeholders until supplied)

## Next steps
1. Confirm the tech stack with the owner.
2. Scaffold the project, commit to main, and confirm Netlify deploys it.
3. Build pages with placeholder content, then replace with real content.
